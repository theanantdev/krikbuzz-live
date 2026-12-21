import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";

import { env } from "../../config/env.config";

const secret = Buffer.from(env.JWT_SECRET, "hex");

const issuer = "krikbuzz-api";
const audience = "krikbuzz-web";

export function generateToken(userId: string) {
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId)
    .setIssuer(issuer)
    .setAudience(audience)
    .setIssuedAt()
    .setExpirationTime("15m")
    .sign(secret);
}

export async function verifyToken(token: string) {
  const { payload } = await jwtVerify(token, secret, {
    algorithms: ["HS256"],
    issuer,
    audience,
    requiredClaims: ["sub", "iat", "exp"],
    clockTolerance: 15,
    maxTokenAge: "15m",
  });

  return z.string().uuid().parse(payload.sub);
}
