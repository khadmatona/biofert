import { createHmac, timingSafeEqual } from "node:crypto";
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  HttpCode,
  Logger,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { RawBodyRequest } from "@nestjs/common";
import type { Request } from "express";
import { LandingVerificationService } from "./landing-verification.service";

const GRAPH_VERSION = "v21.0";

interface WaMessage {
  from?: string;
  type?: string;
  text?: { body?: string };
}

/**
 * WhatsApp Cloud API webhook (Meta app → WhatsApp → Configuration).
 * Callback URL: <API>/api/whatsapp/webhook, verify token = WHATSAPP_VERIFY_TOKEN,
 * subscribed field: messages.
 */
@SkipThrottle()
@Controller("api/whatsapp/webhook")
export class WhatsappWebhookController {
  private readonly logger = new Logger(WhatsappWebhookController.name);

  constructor(private readonly verification: LandingVerificationService) {}

  // Meta's one-time handshake when the webhook URL is saved.
  @Get()
  handshake(
    @Query("hub.mode") mode: string,
    @Query("hub.verify_token") token: string,
    @Query("hub.challenge") challenge: string
  ): string {
    const expected = process.env.WHATSAPP_VERIFY_TOKEN;
    if (mode === "subscribe" && expected && token === expected) return challenge;
    throw new ForbiddenException();
  }

  @Post()
  @HttpCode(200)
  async receive(@Req() req: RawBodyRequest<Request>, @Body() body: unknown): Promise<string> {
    if (!this.signatureOk(req)) {
      this.logger.warn("WhatsApp webhook: bad signature — ignored");
      return "ignored";
    }

    const messages: { msg: WaMessage; phoneNumberId?: string }[] = [];
    const entries = (body as { entry?: { changes?: { value?: unknown }[] }[] })?.entry ?? [];
    for (const entry of entries) {
      for (const change of entry.changes ?? []) {
        const value = change.value as {
          messages?: WaMessage[];
          metadata?: { phone_number_id?: string };
        };
        for (const msg of value?.messages ?? []) {
          messages.push({ msg, phoneNumberId: value.metadata?.phone_number_id });
        }
      }
    }

    for (const { msg, phoneNumberId } of messages) {
      if (msg.type !== "text" || !msg.from || !msg.text?.body) continue;
      try {
        const reply = await this.verification.confirm(msg.text.body, msg.from);
        if (reply) await this.sendText(phoneNumberId, msg.from, reply);
      } catch (err) {
        this.logger.error(`WhatsApp message handling failed: ${err instanceof Error ? err.message : err}`);
      }
    }
    return "ok";
  }

  /**
   * X-Hub-Signature-256 check with the Meta app secret. Required: without
   * it anyone could post a fake "message from <victim's number>" and
   * confirm an order they placed with a stranger's phone.
   */
  private signatureOk(req: RawBodyRequest<Request>): boolean {
    const secret = process.env.WHATSAPP_APP_SECRET;
    if (!secret) return false;
    const header = req.headers["x-hub-signature-256"];
    const sig = Array.isArray(header) ? header[0] : header;
    if (!sig || !req.rawBody) return false;
    const expected = `sha256=${createHmac("sha256", secret).update(req.rawBody).digest("hex")}`;
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }

  /** Free-form reply — free inside the 24h window the customer just opened. */
  private async sendText(phoneNumberId: string | undefined, to: string, text: string): Promise<void> {
    const token = process.env.WHATSAPP_ACCESS_TOKEN;
    const fromId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? phoneNumberId;
    if (!token || !fromId) return;
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${fromId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body: text } }),
    });
    if (!res.ok) this.logger.warn(`WhatsApp reply failed: ${res.status} ${await res.text()}`);
  }
}
