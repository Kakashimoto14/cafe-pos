import { type PropsWithChildren, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { prefetchPostLoginData } from "@/lib/app-queries";
import { isDemoMode } from "@/lib/demo-mode";
import { apiClient } from "@/services/api-client";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/stores/auth-store";

export function AuthBootstrap({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const prefetchedUserIdRef = useRef<string | null>(null);
  const setSession = useAuthStore((state) => state.setSession);
  const clearSession = useAuthStore((state) => state.clearSession);
  const setInitialized = useAuthStore((state) => state.setInitialized);

  useEffect(() => {
    let isMounted = true;

    // The visitor can open or leave the demo while a request is in flight. A
    // result that belongs to the other mode must not replace the session.
    const startedInDemo = isDemoMode();
    const isStale = () => !isMounted || isDemoMode() !== startedInDemo;

    const syncSession = async () => {
      try {
        const result = await apiClient.getSessionProfile();

        if (isStale()) {
          return;
        }

        if (result.session && result.user) {
          setSession(result.session, result.user);
          if (prefetchedUserIdRef.current !== result.user.id) {
            prefetchedUserIdRef.current = result.user.id;
            prefetchPostLoginData(queryClient);
          }
        } else {
          prefetchedUserIdRef.current = null;
          clearSession();
        }
      } catch (error) {
        if (!isStale()) {
          clearSession();
          toast.error(error instanceof Error ? error.message : "Unable to restore your session.");
        }
      } finally {
        if (isMounted) {
          setInitialized(true);
        }
      }
    };

    void syncSession();

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isDemoMode()) {
        return;
      }

      void (async () => {
        try {
          if (session) {
            const user = await apiClient.getProfileForSession(session);

            if (!isMounted || isDemoMode()) {
              return;
            }

            setSession(session, user);
            if (prefetchedUserIdRef.current !== user.id) {
              prefetchedUserIdRef.current = user.id;
              prefetchPostLoginData(queryClient);
            }
          } else if (isMounted && !isDemoMode()) {
            prefetchedUserIdRef.current = null;
            clearSession();
          }
        } catch (error) {
          if (isMounted && !isDemoMode()) {
            clearSession();
            toast.error(error instanceof Error ? error.message : "Unable to sync the active session.");
          }
        } finally {
          if (isMounted) {
            setInitialized(true);
          }
        }
      })();
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [clearSession, queryClient, setInitialized, setSession]);

  return children;
}
