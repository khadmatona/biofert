import { plainToInstance } from "class-transformer";
import { IsNotEmpty, IsNumberString, IsOptional, IsString, validateSync } from "class-validator";

/**
 * Fails fast at boot if a required env var is missing, instead of surfacing
 * as an obscure runtime error the first time an order comes in.
 */
class EnvironmentVariables {
  @IsString()
  @IsNotEmpty()
  SHOPIFY_STORE_DOMAIN!: string;

  @IsString()
  @IsNotEmpty()
  SHOPIFY_CLIENT_ID!: string;

  @IsString()
  @IsNotEmpty()
  SHOPIFY_CLIENT_SECRET!: string;

  @IsString()
  @IsNotEmpty()
  SHOPIFY_ADMIN_API_VERSION!: string;

  @IsString()
  @IsNotEmpty()
  DATABASE_URL!: string;

  @IsString()
  @IsNotEmpty()
  CORS_ORIGIN!: string;

  @IsString()
  @IsNotEmpty()
  ADMIN_API_KEY!: string;

  @IsOptional()
  @IsNumberString()
  PORT?: string;

  // Optional — Meta Conversions API for landing-page Purchase events.
  // Unset = no server-side events are sent.
  @IsOptional()
  @IsNumberString()
  META_PIXEL_ID?: string;

  @IsOptional()
  @IsString()
  META_CAPI_ACCESS_TOKEN?: string;

  // Only for testing in Events Manager → Test events. Leave EMPTY in prod.
  @IsOptional()
  @IsString()
  META_TEST_EVENT_CODE?: string;

  // Optional — WhatsApp number verification for landing-page orders.
  // LANDING_WHATSAPP_VERIFY=true turns it on (needs WHATSAPP_BUSINESS_NUMBER).
  @IsOptional()
  @IsString()
  LANDING_WHATSAPP_VERIFY?: string;

  @IsOptional()
  @IsString()
  WHATSAPP_BUSINESS_NUMBER?: string;

  @IsOptional()
  @IsString()
  WHATSAPP_VERIFY_TOKEN?: string;

  @IsOptional()
  @IsString()
  WHATSAPP_ACCESS_TOKEN?: string;

  @IsOptional()
  @IsString()
  WHATSAPP_PHONE_NUMBER_ID?: string;

  @IsOptional()
  @IsString()
  WHATSAPP_APP_SECRET?: string;
}

export function validateEnv(config: Record<string, unknown>) {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(validated, { skipMissingProperties: false });
  if (errors.length > 0) {
    throw new Error(
      `Invalid/missing environment variables:\n${errors
        .map((e) => `  ${e.property}: ${Object.values(e.constraints ?? {}).join(", ")}`)
        .join("\n")}`
    );
  }
  return validated;
}
