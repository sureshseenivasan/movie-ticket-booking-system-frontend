// Save as client/src/hooks/useRole.ts   (replaces useIsAdmin.ts: delete that file)
//
// Tells a component the logged-in user's role. The server answers
// (GET /api/account/role), so it can't be faked in the browser. One request
// is made per logged-in user and shared by every component using the hook.

import { useEffect, useState } from "react";
import api from "../api/api";
import { useAuth } from "../context/AuthContext";

export type Role = "user" | "owner" | "admin";

const cache = new Map<string, Promise<Role | null>>();

const fetchRole = (userKey: string): Promise<Role | null> => {
  let promise = cache.get(userKey);

  if (!promise) {
    promise = api
      .get("/account/role")
      .then((response) => {
        const role = response.data?.role;

        return role === "admin" || role === "owner" ? (role as Role) : ("user" as Role);
      })
      .catch(() => {
        // Don't remember a failed lookup (network problem, route missing)
        cache.delete(userKey);

        return null;
      });

    cache.set(userKey, promise);
  }

  return promise;
};

export const useRole = () => {
  const { user } = useAuth();

  const userKey = user
    ? String((user as any)._id ?? (user as any).id ?? (user as any).email ?? "user")
    : "";

  const [state, setState] = useState<{ role: Role | null; loading: boolean }>({
    role: null,
    loading: Boolean(userKey),
  });

  useEffect(() => {
    if (!userKey) {
      setState({ role: null, loading: false });

      return;
    }

    let cancelled = false;

    setState((current) => ({ ...current, loading: true }));

    fetchRole(userKey).then((role) => {
      if (!cancelled) setState({ role, loading: false });
    });

    return () => {
      cancelled = true;
    };
  }, [userKey]);

  return {
    role: state.role,
    loading: state.loading,
    isAdmin: state.role === "admin",
    isOwner: state.role === "owner",
  };
};
