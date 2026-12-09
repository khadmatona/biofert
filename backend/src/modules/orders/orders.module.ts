import { Module } from "@nestjs/common";
import { ShopifyModule } from "../shopify/shopify.module";
import { OrdersController } from "./orders.controller";
import { OrdersService } from "./orders.service";
import { MetaCapiService } from "./meta-capi.service";
import { LandingVerificationService } from "./landing-verification.service";
import { WhatsappWebhookController } from "./whatsapp-webhook.controller";

@Module({
  imports: [ShopifyModule],
  controllers: [OrdersController, WhatsappWebhookController],
  providers: [OrdersService, MetaCapiService, LandingVerificationService],
})
export class OrdersModule {}
