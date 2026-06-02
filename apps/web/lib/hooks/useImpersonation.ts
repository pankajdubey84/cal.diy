"use client";

import { addRecentImpersonation } from "@calcom/lib/recentImpersonations";
import { useImpersonation } from "@calcom/web/lib/hooks/useImpersonation";
import { trpc } from "@calcom/trpc/react";
import { signIn } from "next-auth/react";
import { useCallback, useState } from "react";

type StartImpersonationInput = {
  userId?: number;
  username?: string;
  organizationId?: number;
  teamId?: number;
};

export function useImpersonation() {
  const [isStarting, setIsStarting] = useState(false);
  const [isStopping, setIsStopping] = useState(false);

  const startMutation = trpc.viewer.impersonation.start.useMutation();
  const stopMutation = trpc.viewer.impersonation.stop.useMutation();

  const signInWithToken = useCallback(async (token: string) => {
    const result = await signIn("impersonation-auth", {
      token,
      redirect: false,
    });

    if (result?.error) {
      throw new Error(result.error);
    }

    window.location.href = "/bookings";
  }, []);

  const startImpersonating = useCallback(
    async (input: StartImpersonationInput) => {
      setIsStarting(true);
      try {
        const { token } = await startMutation.mutateAsync({
          userId: input.userId,
          username: input.username,
          organizationId: input.organizationId,
          teamId: input.teamId,
        });

        if (input.username) {
          addRecentImpersonation(input.username);
        }

        await signInWithToken(token);
      } finally {
        setIsStarting(false);
      }
    },
    [startMutation, signInWithToken]
  );

  const stopImpersonating = useCallback(async () => {
    setIsStopping(true);
    try {
      const { token } = await stopMutation.mutateAsync();
      await signInWithToken(token);
    } finally {
      setIsStopping(false);
    }
  }, [stopMutation, signInWithToken]);

  return {
    startImpersonating,
    stopImpersonating,
    isStarting,
    isStopping,
  };
}
