"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

export interface AuthUser {
  _id?: string;
  email: string;
  fullName: string;
  mobile: string;
  gender?: string;
  maritalStatus?: string;
  monthlyIncome?: string;
  employmentType?: string;
  taxPayer?: string;
  dob?: string;
  address?: string;
  aadhaar?: string;
  pan?: string;
  bankName?: string;
  accountNumber?: string;
  ifsc?: string;
  createdAt?: string;
  role?: string;
  status?: "pending" | "active" | "rejected" | "suspended";
  bulktrade?: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

/** How long the app can be closed or in the background before the user is
 *  signed out. Must match SESSION_TTL_SECONDS in lib/auth.ts. */
const SESSION_TTL_MS = 15 * 60 * 1000;
/** While the app is on screen, renew the session this often. */
const HEARTBEAT_MS = 60 * 1000;
const LAST_SEEN_KEY = "globlefx-last-seen";

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", {
        credentials: "same-origin",
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user ?? null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      setUser(null);
    }
  }, []);

  // Stay signed in while the app is on screen, even if the user is only
  // watching. Once it has been closed or in the background for longer than
  // the session window, the user is signed out. The last time any tab was on
  // screen is shared through localStorage, so one open tab keeps them all
  // signed in.
  const signedIn = Boolean(user);
  useEffect(() => {
    if (!signedIn) return;

    let lastSeen = Date.now();
    let ended = false;

    const sharedLastSeen = () => {
      try {
        return Number(localStorage.getItem(LAST_SEEN_KEY)) || 0;
      } catch {
        return 0;
      }
    };

    const markSeen = () => {
      lastSeen = Date.now();
      try {
        localStorage.setItem(LAST_SEEN_KEY, String(lastSeen));
      } catch {}
    };

    const endSession = () => {
      if (ended) return;
      ended = true;
      void logout();
    };

    const renew = async () => {
      try {
        const res = await fetch("/api/auth/refresh", {
          method: "POST",
          credentials: "same-origin",
        });
        if (res.status === 401 && !ended) {
          ended = true;
          setUser(null);
        }
      } catch {
        // Network blip: the next heartbeat tries again.
      }
    };

    const tick = () => {
      if (ended || document.visibilityState !== "visible") return;
      // Covers returning to the tab and waking a laptop that slept with
      // the app open.
      const away = Date.now() - Math.max(lastSeen, sharedLastSeen());
      if (away > SESSION_TTL_MS) {
        endSession();
        return;
      }
      markSeen();
      void renew();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") tick();
      else markSeen();
    };

    tick();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", markSeen);
    const timer = window.setInterval(tick, HEARTBEAT_MS);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", markSeen);
      window.clearInterval(timer);
    };
  }, [signedIn, logout]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch("/api/auth/me", {
          credentials: "same-origin",
        });
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          setUser(data.user ?? null);
        } else {
          setUser(null);
        }
      } catch {
        if (!cancelled) setUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, refresh, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
