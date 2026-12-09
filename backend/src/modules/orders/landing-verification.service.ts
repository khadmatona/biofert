import { randomInt } from "node:crypto";
import { BadRequestException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../../database/prisma.service";
import { CreateLandingOrderDto } from "./dto/create-landing-order.dto";
import { LANDING_OFFERS } from "./landing-offers";
import { OrdersService } from "./orders.service";
import { isValidPhone, normalizeMoroccanPhone } from "./phone.util";

/** How long a code stays valid. */
const CODE_TTL_MS = 2 * 60 * 60 * 1000;

const digits = (s: string) => s.replace(/\D/g, "");

export interface StartVerificationResult {
  id: string;
  code: string;
  whatsappUrl: string;
}

/**
 * WhatsApp ownership check for landing-page orders.
 *
 * 1. The form creates a PendingLandingOrder with a 6-digit code — no Order,
 *    no Shopify order, no Meta Purchase yet.
 * 2. The customer taps a wa.me link that pre-types the code and sends it
 *    to the business WhatsApp number.
 * 3. The WhatsApp webhook calls confirm(): only if the message comes FROM
 *    the same phone number typed in the form is the real order created.
 *
 * Someone typing a stranger's number can't send that message, so fake
 * orders never reach Shopify or the call center.
 */
@Injectable()
export class LandingVerificationService {
  private readonly logger = new Logger(LandingVerificationService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService
  ) {}

  static isEnabled(): boolean {
    return (
      process.env.LANDING_WHATSAPP_VERIFY === "true" &&
      !!process.env.WHATSAPP_BUSINESS_NUMBER &&
      !!process.env.WHATSAPP_APP_SECRET
    );
  }

  async start(
    dto: CreateLandingOrderDto,
    meta: { clientIp?: string; userAgent?: string }
  ): Promise<StartVerificationResult> {
    const existing = await this.prisma.pendingLandingOrder.findUnique({
      where: { idempotencyKey: dto.idempotencyKey },
    });
    if (existing) return this.toResult(existing.id, existing.code);

    if (!LANDING_OFFERS[dto.offerId]) throw new BadRequestException("Unknown offer.");
    const phone = normalizeMoroccanPhone(dto.phone);
    if (!isValidPhone(phone)) {
      throw new BadRequestException("المرجو إدخال رقم هاتف صحيح.");
    }

    // Cap unconfirmed attempts too, so the form can't be used to spam codes.
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [byPhone, byIp] = await Promise.all([
      this.prisma.pendingLandingOrder.count({ where: { phone, createdAt: { gte: since } } }),
      meta.clientIp
        ? this.prisma.pendingLandingOrder.count({
            where: { clientIp: meta.clientIp, createdAt: { gte: since } },
          })
        : Promise.resolve(0),
    ]);
    if (byPhone >= 5 || byIp >= 10) {
      this.logger.warn(`Verification start blocked: phone=${phone} (${byPhone}) ip=${meta.clientIp} (${byIp})`);
      throw new BadRequestException("تم تسجيل طلبك مسبقاً. سيتصل بك فريقنا قريباً لتأكيده.");
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const code = String(randomInt(100000, 1000000));
      try {
        const row = await this.prisma.pendingLandingOrder.create({
          data: {
            idempotencyKey: dto.idempotencyKey,
            code,
            phone,
            payload: { ...dto } as unknown as Prisma.InputJsonValue,
            clientIp: meta.clientIp,
            userAgent: meta.userAgent?.slice(0, 500),
          },
        });
        return this.toResult(row.id, row.code);
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
          const again = await this.prisma.pendingLandingOrder.findUnique({
            where: { idempotencyKey: dto.idempotencyKey },
          });
          if (again) return this.toResult(again.id, again.code);
          continue; // code collision — try another code
        }
        throw err;
      }
    }
    throw new BadRequestException("المرجو المحاولة مرة أخرى.");
  }

  async status(id: string): Promise<{ status: string; orderNumber: string | null }> {
    const row = await this.prisma.pendingLandingOrder.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Not found.");
    return { status: row.status, orderNumber: row.shopifyOrderName };
  }

  /**
   * Called by the WhatsApp webhook. Returns a short Arabic reply to send
   * back to the customer, or null when the message has no code.
   */
  async confirm(text: string, fromWaId: string): Promise<string | null> {
    const match = text.match(/\b(\d{6})\b/);
    if (!match) return null;

    const row = await this.prisma.pendingLandingOrder.findUnique({ where: { code: match[1] } });
    if (!row || Date.now() - row.createdAt.getTime() > CODE_TTL_MS) {
      return "هذا الرمز غير صالح أو انتهت صلاحيته. المرجو إعادة الطلب من الموقع.";
    }
    if (row.status === "verified") {
      return `طلبك مؤكد ✅${row.shopifyOrderName ? ` (رقم الطلب ${row.shopifyOrderName})` : ""}. سنتصل بك قريباً.`;
    }
    if (digits(fromWaId) !== digits(row.phone)) {
      this.logger.warn(
        `WhatsApp code ${row.code} sent from ${fromWaId} but order phone is ${row.phone} — not confirmed`
      );
      return "هذا الرمز يجب أن يُرسل من نفس رقم الهاتف المكتوب في الطلب.";
    }

    // Claim the row first so two webhook retries can't create two orders.
    const claimed = await this.prisma.pendingLandingOrder.updateMany({
      where: { id: row.id, status: "pending" },
      data: { status: "confirming", verifiedFrom: fromWaId },
    });
    if (claimed.count === 0) return null;

    try {
      const dto = row.payload as unknown as CreateLandingOrderDto;
      const order = await this.orders.createLanding(dto, {
        clientIp: row.clientIp ?? undefined,
        userAgent: row.userAgent ?? undefined,
        whatsappVerified: true,
      });
      await this.prisma.pendingLandingOrder.update({
        where: { id: row.id },
        data: {
          status: "verified",
          verifiedAt: new Date(),
          orderId: order.id,
          shopifyOrderName: order.orderNumber,
        },
      });
      this.logger.log(`Landing order verified via WhatsApp: ${order.orderNumber} (${row.phone})`);
      return `شكراً! تم تأكيد طلبك ✅${order.orderNumber ? ` (رقم الطلب ${order.orderNumber})` : ""}. سيتصل بك فريقنا قريباً.`;
    } catch (err) {
      await this.prisma.pendingLandingOrder.update({
        where: { id: row.id },
        data: { status: "pending" },
      });
      this.logger.error(`Order creation after WhatsApp verification failed: ${err instanceof Error ? err.message : err}`);
      return "وقع مشكل أثناء تأكيد طلبك، المرجو إعادة إرسال الرمز بعد قليل.";
    }
  }

  private toResult(id: string, code: string): StartVerificationResult {
    const number = digits(process.env.WHATSAPP_BUSINESS_NUMBER ?? "");
    const text = `رمز تأكيد طلبي: ${code}`;
    return { id, code, whatsappUrl: `https://wa.me/${number}?text=${encodeURIComponent(text)}` };
  }
}
