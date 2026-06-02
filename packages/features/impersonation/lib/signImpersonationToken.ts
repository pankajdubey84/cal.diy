import { SignJWT, jwtVerify } from "jose";
import { z } from "zod";

import { WEBAPP_URL } from "@calcom/lib/constants";

const IMPERSONATION_AUDIENCE = `${WEBAPP_URL}/auth/impersonation`;
const IMPERSONATION_ISSUER = WEBAPP_URL;

const impersonationTokenPayloadSchema = z.object({
  type: z.enum(["start", "stop"]),
  targetUserId: z.number().int().positive(),
  impersonatedById: z.number().int().positive().optional(),
});

export type ImpersonationTokenPayload = z.infer<typeof impersonationTokenPayloadSchema>;

function getSigningSecret() {
  const key = process.env.CALENDSO_ENCRYPTION_KEY;
  if (!key) {
    throw new Error("CALENDSO_ENCRYPTION_KEY is not configured");
  }
  return new TextEncoder().encode(key);
}

export async function signImpersonationToken(payload: ImpersonationTokenPayload): Promise<string> {
  const parsed = impersonationTokenPayloadSchema.parse(payload);

  return new SignJWT(parsed)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer(IMPERSONATION_ISSUER)
    .setAudience(IMPERSONATION_AUDIENCE)
    .setExpirationTime("2m")
    .sign(getSigningSecret());
}

export async function verifyImpersonationToken(token: string): Promise<ImpersonationTokenPayload> {
  const { payload } = await jwtVerify(token, getSigningSecret(), {
    issuer: IMPERSONATION_ISSUER,
    audience: IMPERSONATION_AUDIENCE,
    algorithms: ["HS256"],
  });

  return impersonationTokenPayloadSchema.parse(payload);
}
