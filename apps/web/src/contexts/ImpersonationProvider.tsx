"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, ShieldAlert } from "lucide-react";
import { FAST_TRANSITION } from "@/components/motion/presets";

export interface ImpersonationSession {
  tenantId: string;
  tenantSlug: string;
  tenantName: string;
  operatorName: string;
  startedAt: string;
}

export interface ImpersonationContextValue {
  session: ImpersonationSession | null;
  startImpersonation: (target: {
    tenantId: string;
    tenantSlug: string;
    tenantName: string;
  }) => void;
  exitImpersonation: () => void;
}

const STORAGE_KEY = "scholarflow_impersonation_session";

const ImpersonationContext = createContext<ImpersonationContextValue | null>(
  null
);

export function ImpersonationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [session, setSession] = useState<ImpersonationSession | null>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ImpersonationSession;
        if (parsed?.tenantSlug && parsed?.tenantName) {
          setSession(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const startImpersonation = useCallback(
    (target: { tenantId: string; tenantSlug: string; tenantName: string }) => {
      const next: ImpersonationSession = {
        ...target,
        operatorName: "Dr. Julian Vance",
        startedAt: new Date().toLocaleTimeString("en-US", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setSession(next);
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      router.push(`/${target.tenantSlug}`);
    },
    [router]
  );

  const exitImpersonation = useCallback(() => {
    setSession(null);
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    router.push("/super-admin");
  }, [router]);

  const value = useMemo<ImpersonationContextValue>(
    () => ({
      session,
      startImpersonation,
      exitImpersonation,
    }),
    [session, startImpersonation, exitImpersonation]
  );

  const showBanner = session !== null && !pathname.startsWith("/super-admin");

  return (
    <ImpersonationContext.Provider value={value}>
      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={FAST_TRANSITION}
            role="status"
            aria-live="polite"
            className="sticky top-0 z-50 bg-on-primary-fixed text-on-primary shadow-floating border-b border-white/10"
          >
            <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Support Mode
                </span>
                <span className="font-semibold truncate">
                  Viewing as{" "}
                  <strong className="font-extrabold text-primary-fixed">
                    {session.tenantName}
                  </strong>
                </span>
                <span className="hidden md:inline text-xs text-primary-fixed/70">
                  • Audit logged ({session.operatorName} at {session.startedAt})
                </span>
              </div>

              <button
                type="button"
                onClick={exitImpersonation}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-surface-container-lowest hover:bg-primary-fixed text-primary text-xs font-extrabold shadow-sm active:scale-95 transition-all shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Exit Impersonation</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {children}
    </ImpersonationContext.Provider>
  );
}

export function useImpersonation(): ImpersonationContextValue {
  const ctx = useContext(ImpersonationContext);
  if (!ctx) {
    throw new Error(
      "useImpersonation must be used inside an ImpersonationProvider."
    );
  }
  return ctx;
}
