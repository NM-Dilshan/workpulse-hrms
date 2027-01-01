import jwt from "jsonwebtoken";
import { z } from "zod";
import { auth as env } from "../config/auth";
const issuer = "workpulse-api";
const audience = "workpulse-web";
const algorithm = "HS256";
const payload = z
  .strictObject({
    sub: z.string().regex(/^[a-f0-9]{24}$/),
    tokenVersion: z.int().nonnegative(),
    iat: z.int().positive(),
    exp: z.int().positive(),
    iss: z.literal(issuer),
    aud: z.literal(audience),
  })
  .refine((v) => v.exp > v.iat && v.iat <= Math.floor(Date.now() / 1000));
export function generateAccessToken(id: string, tokenVersion: number) {
  return jwt.sign({ tokenVersion }, env.JWT_SECRET, {
    subject: id,
    algorithm,
    issuer,
    audience,
    expiresIn: env.JWT_EXPIRES_IN,
  });
}
export function verifyAccessToken(token: unknown) {
  if (typeof token !== "string" || !token || token.length > 2048) return null;
  try {
    return payload.parse(
      jwt.verify(token, env.JWT_SECRET, {
        algorithms: [algorithm],
        issuer,
        audience,
      }),
    );
  } catch {
    return null;
  }
}
