import type { Request } from "express";

function firstHeader(req: Request, name: string): string | undefined {
  const value = req.headers[name];
  const raw = Array.isArray(value) ? value[0] : value;
  return raw?.split(",")[0]?.trim() || undefined;
}

/**
 * Real visitor IP behind Cloudflare / Coolify's Traefik proxy.
 * Prefers headers set by the proxy itself (cf-connecting-ip, x-real-ip)
 * over x-forwarded-for, whose first entry the client can fake.
 */
export function getClientIp(req: Request): string | undefined {
  return (
    firstHeader(req, "cf-connecting-ip") ??
    firstHeader(req, "x-real-ip") ??
    firstHeader(req, "x-forwarded-for") ??
    req.ip ??
    undefined
  );
}
