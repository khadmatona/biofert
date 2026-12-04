import { Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import type { Request } from "express";
import { getClientIp } from "../client-ip";

/**
 * Rate-limit per real visitor IP. The default guard keys on req.ip, which
 * behind the reverse proxy is the proxy's address — so every visitor
 * shared one bucket.
 */
@Injectable()
export class ClientIpThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    return getClientIp(req as unknown as Request) ?? "unknown";
  }
}
