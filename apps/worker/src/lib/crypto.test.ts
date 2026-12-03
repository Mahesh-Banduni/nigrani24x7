import { describe, it, expect } from "vitest";
import {
  generateSecureToken,
  hashPassword,
  verifyPassword,
  encryptSecret,
  decryptSecret,
} from "./crypto.js";

describe("crypto utilities", () => {
  it("generates high-entropy URL-safe tokens", () => {
    const t1 = generateSecureToken(32);
    const t2 = generateSecureToken(32);
    expect(t1).not.toBe(t2);
    expect(t1.length).toBeGreaterThanOrEqual(40);
    expect(t1).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("hashes and verifies passwords with PBKDF2", async () => {
    const hash = await hashPassword("correct-horse-battery-staple");
    expect(hash.startsWith("pbkdf2$")).toBe(true);
    expect(await verifyPassword("correct-horse-battery-staple", hash)).toBe(true);
    expect(await verifyPassword("wrong-password", hash)).toBe(false);
  });

  it("encrypts and decrypts secrets with AES-256-GCM", async () => {
    const keyBytes = crypto.getRandomValues(new Uint8Array(32));
    const base64Key = btoa(String.fromCharCode(...keyBytes));
    const payload = JSON.stringify({ authType: "bearer", token: "sk_live_123" });

    const { encryptedPayload, iv } = await encryptSecret(payload, base64Key);
    expect(encryptedPayload).not.toContain("sk_live_123");

    const decrypted = await decryptSecret(encryptedPayload, iv, base64Key);
    expect(decrypted).toBe(payload);
  });
});
