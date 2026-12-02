import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

/**
 * Anonymous device identity until accounts exist: a random token in an
 * httpOnly cookie. Only its sha256 is stored, on each dream the device creates,
 * which is what lets a "private" dream be opened by its creator alone.
 */
const COOKIE = "alu_owner";
const ONE_YEAR = 60 * 60 * 24 * 365;

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Hash of the current device token, or null if this device has none yet. */
export async function currentOwnerHash(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? hash(token) : null;
}

/** Hash of the device token, creating the cookie first if needed (route handlers / actions only). */
export async function ensureOwnerHash(): Promise<string> {
  const jar = await cookies();
  let token = jar.get(COOKIE)?.value;
  if (!token) {
    token = randomBytes(24).toString("base64url");
    jar.set(COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ONE_YEAR,
    });
  }
  return hash(token);
}
