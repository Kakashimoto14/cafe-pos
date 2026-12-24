import { useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { AppRole } from "@cafe/shared-types";
import { setDemoRole } from "@/lib/demo-mode";
import { apiClient } from "@/services/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { usePosStore } from "@/stores/pos-store";

export function useDemo() {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((state) => state.setSession);

  /** Opens the demo, or switches role inside it. */
  const enterDemo = useCallback(
    async (role: AppRole) => {
      setDemoRole(role);
      queryClient.clear();
      usePosStore.getState().setDiscount(null);

      const { session, user } = await apiClient.getSessionProfile();
      if (session && user) {
        setSession(session, user);
      }
    },
    [queryClient, setSession]
  );

  const resetDemo = useCallback(async () => {
    const { resetDemoState } = await import("@/services/demo/demo-store");
    resetDemoState();
    usePosStore.getState().clearCart();
    await queryClient.resetQueries();
  }, [queryClient]);

  /** Reloads so no sample data survives in memory next to a real session. */
  const leaveDemo = useCallback(() => {
    setDemoRole(null);
    window.location.assign("/login");
  }, []);

  return { enterDemo, resetDemo, leaveDemo };
}
