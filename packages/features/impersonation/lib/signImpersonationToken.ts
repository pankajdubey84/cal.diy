import { SignJWT, jwtVerify } from "jose";

import { WEBSITE_URL } from "@calcom/lib/constants";

export type ImpersonationTokenPayload =
  | { type: "start"; impersonatorId: number; targetUserId: number }
  | { type: "stop"; impersonatorId: number };

const getSecret = () => {
  const key = process.env.CALENDSO_ENCRYPTION_KEY;
  if (!key) {
    throw new Error("Missing CALENDSO_ENCRYPTION_KEY");
  }
  return new TextEncoder().encode(key);
};

export async function signImpersonationToken(payload: ImpersonationTokenPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(payload.impersonatorId))
    .setIssuedAt()
    .setIssuer(WEBSITE_URL)
    .setAudience(`${WEBSITE_URL}/auth/impersonation`)
    .setExpirationTime("2m")
    .sign(getSecret());
}

export async function verifyImpersonationToken(token: string): Promise<ImpersonationTokenPayload> {
  const { payload } = await jwtVerify(token, getSecret(), {
    issuer: WEBSITE_URL,
    audience: `${WEBSITE_URL}/auth/impersonation`,
  });

  if (payload.type !== "start" && payload.type !== "stop") {
    throw new Error("Invalid impersonation token type");
  }

  const impersonatorId = Number(payload.impersonatorId);
  if (!impersonatorId || Number.isNaN(impersonatorId)) {
    throw new Error("Invalid impersonator id in token");
  }

  if (payload.type === "start") {
    const targetUserId = Number(payload.targetUserId);
    if (!targetUserId || Number.isNaN(targetUserId)) {
      throw new Error("Invalid target user id in token");
    }
    return { type: "start", impersonatorId, targetUserId };
  }

  return { type: "stop", impersonatorId };
}
