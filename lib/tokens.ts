import "server-only";
import { createHash, randomBytes } from "node:crypto";

/** 256-bit URL-safe token for magic links. Only its hash is stored. */
export function newToken() {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** Cheap sanity check before touching the database. */
export function looksLikeToken(token: string) {
  return /^[A-Za-z0-9_-]{43}$/.test(token);
}
