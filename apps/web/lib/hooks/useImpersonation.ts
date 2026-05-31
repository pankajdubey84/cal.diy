"use client";

import { addRecentImpersonation } from "@calcom/lib/recentImpersonations";
import { trpc } from "@calcom/trpc/react";
import { showToast } from "@calcom/ui/components/toast";
import { getSession, signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

export function useImpersonation() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const startMutation = trpc.viewer.impersonation.start.useMutation();
  const stopMutation = trpc.viewer.impersonation.stop.useMutation();

  const startImpersonation = useCallback(
    async ({
      userId,
      usernameOrEmail,
      redirectTo = "/bookings/upcoming",
    }: {
      userId?: number;
      usernameOrEmail?: string;
      redirectTo?: string;
    }) => {
      setIsLoading(true);
      try {
        const { token, username } = await startMutation.mutateAsync({
          userId,
          usernameOrEmail,
        });

        const result = await signIn("impersonation-auth", {
          token,
          redirect: false,
        });

        if (result?.error) {
          showToast(result.error, "error");
          return false;
        }

        if (username) {
          addRecentImpersonation(username);
        }

        await getSession();
        router.push(redirectTo);
        router.refresh();
        return true;
      } catch (error) {
        showToast(error instanceof Error ? error.message : "Failed to impersonate user", "error");
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [router, startMutation]
  );

  const stopImpersonation = useCallback(async () => {
    setIsLoading(true);
    try {
      const { token } = await stopMutation.mutateAsync();
      const result = await signIn("impersonation-auth", {
        token,
        redirect: false,
      });

      if (result?.error) {
        showToast(result.error, "error");
        return false;
      }

      await getSession();
      router.push("/bookings/upcoming");
      router.refresh();
      return true;
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to stop impersonation", "error");
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [router, stopMutation]);

  return {
    startImpersonation,
    stopImpersonation,
    isLoading: isLoading || startMutation.isPending || stopMutation.isPending,
  };
}
