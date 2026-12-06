// Save as client/src/pages/AdminDashboard.tsx
// Route: /admin   (admins only)
//
// Admins review and approve the theatres owners submit, and can see owners
// and bookings. Admins do not add theatres, movies or shows.

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import Loading from "../components/Loading";
import { useRole } from "../hooks/useRole";

// ---------------------------------------------
// types and small helpers
// ---------------------------------------------

interface Stats {
  users: number;
  owners: number;
  theatres: { total: number; pending: number; approved: number; rejected: number };
  movies: number;
  shows: number;
  bookings: number;
  revenue: number;
}

interface TheatreRow {
  _id: string;
  name: string;
  location: string;
  address: string;
  screens: { name: string; totalSeats: number }[];
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string;
  owner: { name: string; email: string; phone: string } | null;
  showCount: number;
}

interface OwnerRow {
  _id: string;
  name: string;
  email: string;
  phone: string;
  joined?: string;
  theatres: number;
  pending: number;
  rejected: number;
}

interface BookingRow {
  _id: string;
  bookingNumber: string;
  user: { name: string; email: string } | null;
  movie: string;
  theatre: string;
  seats: string[];
  totalAmount: number;
  bookingStatus: string;
  paymentStatus: string;
  createdAt?: string;
}

type Notice = { type: "success" | "error"; text: string } | null;

const errorText = (err: any, fallback: string): string =>
  err?.response?.data?.message || fallback;

const formatDay = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "";

const NoticeBox = ({ notice }: { notice: Notice }) =>
  notice ? (
    <p
      className={`mb-4 rounded-lg p-3 text-sm ${
        notice.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
      }`}
    >
      {notice.text}
    </p>
  ) : null;

// ---------------------------------------------
// OVERVIEW
// ---------------------------------------------

const OverviewTab = ({ onReview }: { onReview: () => void }) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    api
      .get("/admin/stats")
      .then((response) => setStats(response.data))
      .catch((err) => setNotice({ type: "error", text: errorText(err, "Could not load the overview") }));
  }, []);

  if (!stats) {
    return notice ? <NoticeBox notice={notice} /> : <Loading />;
  }

  const cards: { label: string; value: string | number }[] = [
    { label: "Approved theatres", value: stats.theatres.approved },
    { label: "Theatre owners", value: stats.owners },
    { label: "Movie-goers", value: stats.users },
    { label: "Movies", value: stats.movies },
    { label: "Shows", value: stats.shows },
    { label: "Bookings", value: stats.bookings },
    { label: "Booking value", value: `₹${stats.revenue}` },
    { label: "Rejected theatres", value: stats.theatres.rejected },
  ];

  return (
    <div>
      <button
        onClick={onReview}
        className={`w-full rounded-xl p-5 text-left shadow-sm ${
          stats.theatres.pending > 0
            ? "bg-amber-50 ring-1 ring-amber-200"
            : "bg-white"
        }`}
      >
        <p className="text-sm text-slate-500">Waiting for your approval</p>

        <p className="mt-1 text-3xl font-extrabold text-[#1f2533]">{stats.theatres.pending}</p>

        <p className="mt-1 text-sm font-semibold text-[#f84464]">
          {stats.theatres.pending > 0 ? "Review pending theatres →" : "Nothing to review right now"}
        </p>
      </button>

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="rounded-xl bg-white p-4 shadow-sm">
            <p className="text-xs text-slate-500">{card.label}</p>

            <p className="mt-1 text-xl font-extrabold text-[#1f2533]">{card.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------
// THEATRE APPROVAL
// ---------------------------------------------

const statusFilters: { key: string; label: string }[] = [
  { key: "PENDING", label: "Pending" },
  { key: "APPROVED", label: "Approved" },
  { key: "REJECTED", label: "Rejected" },
  { key: "", label: "All" },
];

const statusBadge: Record<TheatreRow["status"], string> = {
  PENDING: "bg-amber-100 text-amber-700",
  APPROVED: "bg-green-100 text-green-700",
  REJECTED: "bg-red-100 text-red-600",
};

const TheatresTab = () => {
  const [filter, setFilter] = useState("PENDING");
  const [theatres, setTheatres] = useState<TheatreRow[] | null>(null);
  const [rejectingId, setRejectingId] = useState("");
  const [reason, setReason] = useState("");
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    try {
      const response = await api.get("/admin/theatres", {
        params: filter ? { status: filter } : {},
      });

      setTheatres(response.data.theatres || []);
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not load theatres") });

      setTheatres([]);
    }
  }, [filter]);

  useEffect(() => {
    setTheatres(null);

    load();
  }, [load]);

  const approve = async (id: string) => {
    setNotice(null);

    try {
      setBusyId(id);

      const response = await api.patch(`/admin/theatres/${id}/approve`);

      setNotice({ type: "success", text: response.data.message });

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not approve the theatre") });
    } finally {
      setBusyId("");
    }
  };

  const reject = async (id: string) => {
    setNotice(null);

    try {
      setBusyId(id);

      const response = await api.patch(`/admin/theatres/${id}/reject`, { reason });

      setNotice({ type: "success", text: response.data.message });

      setRejectingId("");

      setReason("");

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not reject the theatre") });
    } finally {
      setBusyId("");
    }
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        {statusFilters.map((item) => (
          <button
            key={item.label}
            onClick={() => setFilter(item.key)}
            className={`rounded-full border px-4 py-1.5 text-sm ${
              filter === item.key
                ? "border-[#f84464] bg-[#f84464] text-white"
                : "border-slate-300 bg-white text-slate-700 hover:border-[#f84464]"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <NoticeBox notice={notice} />

      {theatres === null ? (
        <Loading />
      ) : theatres.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
          No theatres in this list.
        </p>
      ) : (
        <div className="space-y-3">
          {theatres.map((theatre) => (
            <div key={theatre._id} className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-[#1f2533]">{theatre.name}</p>

                  <p className="text-sm text-slate-500">
                    {theatre.address}, {theatre.location}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {theatre.screens.length} screen{theatre.screens.length !== 1 ? "s" : ""}
                    {" · "}
                    {theatre.screens.reduce((sum, screen) => sum + screen.totalSeats, 0)} seats
                    {" · "}
                    {theatre.showCount} show{theatre.showCount !== 1 ? "s" : ""}
                  </p>

                  <p className="mt-1 text-xs text-slate-600">
                    {theatre.owner
                      ? `Owner: ${theatre.owner.name} (${theatre.owner.email}${
                          theatre.owner.phone ? `, ${theatre.owner.phone}` : ""
                        })`
                      : "No owner: listed before owner accounts existed"}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${statusBadge[theatre.status]}`}
                >
                  {theatre.status}
                </span>
              </div>

              {theatre.status === "REJECTED" && theatre.rejectionReason && (
                <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  Reason given: {theatre.rejectionReason}
                </p>
              )}

              {rejectingId === theatre._id ? (
                <div className="mt-3">
                  <textarea
                    rows={2}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Tell the owner why (they will see this)"
                    className="w-full rounded-lg border border-slate-300 p-2.5 text-sm outline-none focus:border-[#f84464]"
                  />

                  <div className="mt-2 flex gap-2">
                    <button
                      onClick={() => reject(theatre._id)}
                      disabled={busyId === theatre._id}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:bg-slate-300"
                    >
                      Confirm rejection
                    </button>

                    <button
                      onClick={() => {
                        setRejectingId("");

                        setReason("");
                      }}
                      className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-3 flex gap-2">
                  {theatre.status !== "APPROVED" && (
                    <button
                      onClick={() => approve(theatre._id)}
                      disabled={busyId === theatre._id}
                      className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:bg-slate-300"
                    >
                      Approve
                    </button>
                  )}

                  {theatre.status !== "REJECTED" && (
                    <button
                      onClick={() => {
                        setRejectingId(theatre._id);

                        setReason("");
                      }}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      {theatre.status === "APPROVED" ? "Reject / take down" : "Reject"}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------
// OWNERS
// ---------------------------------------------

const OwnersTab = () => {
  const [owners, setOwners] = useState<OwnerRow[] | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    api
      .get("/admin/owners")
      .then((response) => setOwners(response.data.owners || []))
      .catch((err) => {
        setNotice({ type: "error", text: errorText(err, "Could not load owners") });

        setOwners([]);
      });
  }, []);

  if (owners === null) return <Loading />;

  return (
    <div>
      <NoticeBox notice={notice} />

      {owners.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
          No theatre owners have registered yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">Owner</th>
                <th className="p-3">Contact</th>
                <th className="p-3">Joined</th>
                <th className="p-3">Theatres</th>
                <th className="p-3">Pending</th>
                <th className="p-3">Rejected</th>
              </tr>
            </thead>

            <tbody>
              {owners.map((owner) => (
                <tr key={owner._id} className="border-b border-slate-100 last:border-0">
                  <td className="p-3 font-semibold text-[#1f2533]">{owner.name}</td>
                  <td className="p-3 text-slate-600">
                    {owner.email}
                    {owner.phone && <span className="block text-xs">{owner.phone}</span>}
                  </td>
                  <td className="p-3 text-slate-600">{formatDay(owner.joined)}</td>
                  <td className="p-3">{owner.theatres}</td>
                  <td className="p-3">{owner.pending}</td>
                  <td className="p-3">{owner.rejected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------
// BOOKINGS
// ---------------------------------------------

const BookingsTab = () => {
  const [bookings, setBookings] = useState<BookingRow[] | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    api
      .get("/admin/bookings")
      .then((response) => setBookings(response.data.bookings || []))
      .catch((err) => {
        setNotice({ type: "error", text: errorText(err, "Could not load bookings") });

        setBookings([]);
      });
  }, []);

  if (bookings === null) return <Loading />;

  return (
    <div>
      <NoticeBox notice={notice} />

      {bookings.length === 0 ? (
        <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
          No bookings yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">Booking</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Movie / theatre</th>
                <th className="p-3">Seats</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>

            <tbody>
              {bookings.map((booking) => (
                <tr key={booking._id} className="border-b border-slate-100 last:border-0">
                  <td className="p-3 text-xs text-slate-600">
                    {booking.bookingNumber}
                    <span className="block">{formatDay(booking.createdAt)}</span>
                  </td>
                  <td className="p-3 text-slate-600">
                    {booking.user?.name ?? "-"}
                    {booking.user && <span className="block text-xs">{booking.user.email}</span>}
                  </td>
                  <td className="p-3">
                    <span className="font-semibold text-[#1f2533]">{booking.movie}</span>
                    <span className="block text-xs text-slate-500">{booking.theatre}</span>
                  </td>
                  <td className="p-3">{booking.seats.join(", ")}</td>
                  <td className="p-3 font-semibold">₹{booking.totalAmount}</td>
                  <td className="p-3 text-xs">
                    {booking.bookingStatus}
                    <span className="block text-slate-500">pay: {booking.paymentStatus}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------
// PAGE
// ---------------------------------------------

type Tab = "overview" | "theatres" | "owners" | "bookings";

const tabs: { key: Tab; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "theatres", label: "Theatres" },
  { key: "owners", label: "Owners" },
  { key: "bookings", label: "Bookings" },
];

const AdminDashboard = () => {
  const { isAdmin, loading } = useRole();

  const [tab, setTab] = useState<Tab>("overview");

  if (loading) {
    return <Loading />;
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#1f2533]">Admin access required</h1>

        <p className="mt-2 text-slate-500">Log in with an admin account to open this page.</p>

        <Link
          to="/login"
          className="mt-6 inline-block rounded-lg bg-[#f84464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e63a58]"
        >
          Login
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-2xl font-bold text-[#1f2533]">Admin</h1>

      <p className="mt-1 text-sm text-slate-500">
        Approve theatres submitted by their owners and keep an eye on the platform.
      </p>

      <div className="mt-6 flex gap-2 border-b border-slate-200">
        {tabs.map((item) => (
          <button
            key={item.key}
            onClick={() => setTab(item.key)}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-semibold ${
              tab === item.key
                ? "border-[#f84464] text-[#f84464]"
                : "border-transparent text-slate-500 hover:text-slate-700"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "overview" && <OverviewTab onReview={() => setTab("theatres")} />}

        {tab === "theatres" && <TheatresTab />}

        {tab === "owners" && <OwnersTab />}

        {tab === "bookings" && <BookingsTab />}
      </div>
    </div>
  );
};

export default AdminDashboard;
