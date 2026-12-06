// Save as client/src/components/UserOnly.tsx (replaces the earlier version)
//
// Wrap a page in <UserOnly> so admin and theatre-owner accounts see a
// message instead of it. (The server refuses those accounts on these
// features as well.)

import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useRole } from "../hooks/useRole";
import Loading from "./Loading";

const UserOnly = ({ children }: { children: ReactNode }) => {
  const { role, loading } = useRole();

  if (loading) {
    return <Loading />;
  }

  if (role === "admin" || role === "owner") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#1f2533]">
          Not available for {role === "admin" ? "admin" : "theatre owner"} accounts
        </h1>

        <p className="mt-2 text-slate-500">
          Booking tickets, payments and booking history are for regular users. Log
          in with a user account to use them.
        </p>

        <div className="mt-6 flex justify-center gap-3">
          <Link
            to={role === "admin" ? "/admin" : "/owner"}
            className="rounded-lg bg-[#f84464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e63a58]"
          >
            {role === "admin" ? "Admin dashboard" : "My theatre dashboard"}
          </Link>

          <Link
            to="/"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to movies
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};

export default UserOnly;
