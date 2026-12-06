// Save as client/src/pages/OwnerDashboard.tsx
// Route: /owner   (theatre owners only)

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import api from "../api/api";
import Loading from "../components/Loading";
import PosterImage from "../components/PosterImage";
import { useRole } from "../hooks/useRole";
import { formatClock, formatShowDate, getDateKey } from "../utils/showtime";

// ---------------------------------------------
// types and small helpers
// ---------------------------------------------

interface Screen {
  name: string;
  totalSeats: number;
}

interface Theatre {
  _id: string;
  name: string;
  location: string;
  address: string;
  screens: Screen[];
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason?: string;
  showCount: number;
}

interface MovieRow {
  _id: string;
  title: string;
  language: string;
  duration: number;
  releaseDate?: string;
  genre: string[];
  description: string;
  poster?: string;
  mine: boolean;
}

interface ShowRow {
  _id: string;
  screen: string;
  showDate: string;
  startTime: string;
  endTime: string;
  price: number;
  totalSeats: number;
  availableSeats: number;
  movie?: { title: string };
  theater?: { name: string; location: string };
}

type Notice = { type: "success" | "error"; text: string } | null;

const inputClass =
  "w-full rounded-lg border border-slate-300 p-2.5 text-sm outline-none focus:border-[#f84464]";

const primaryButton =
  "rounded-lg bg-[#f84464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e63a58] disabled:bg-slate-300";

const errorText = (err: any, fallback: string): string =>
  err?.response?.data?.message || fallback;

const todayKey = () =>
  new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const NoticeBox = ({ notice }: { notice: Notice }) =>
  notice ? (
    <p
      className={`mt-4 rounded-lg p-3 text-sm ${
        notice.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-600"
      }`}
    >
      {notice.text}
    </p>
  ) : null;

// ---------------------------------------------
// THEATRES
// ---------------------------------------------

const emptyTheatreForm = {
  name: "",
  location: "",
  address: "",
  screenCount: 1,
  seatsPerScreen: 144,
};

const statusBadge: Record<Theatre["status"], { label: string; className: string }> = {
  PENDING: { label: "Waiting for admin approval", className: "bg-amber-100 text-amber-700" },
  APPROVED: { label: "Approved", className: "bg-green-100 text-green-700" },
  REJECTED: { label: "Rejected", className: "bg-red-100 text-red-600" },
};

const TheatresTab = () => {
  const [theatres, setTheatres] = useState<Theatre[]>([]);
  const [form, setForm] = useState(emptyTheatreForm);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    try {
      const response = await api.get("/owner/theatres");

      setTheatres(response.data.theatres || []);
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not load your theatres") });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const reset = () => {
    setForm(emptyTheatreForm);

    setEditingId("");
  };

  const startEdit = (theatre: Theatre) => {
    setEditingId(theatre._id);

    setForm({
      name: theatre.name,
      location: theatre.location,
      address: theatre.address,
      screenCount: theatre.screens.length || 1,
      seatsPerScreen: theatre.screens[0]?.totalSeats ?? 144,
    });

    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setNotice(null);

    const screens = Array.from({ length: form.screenCount }).map((_, i) => ({
      name: `Screen ${i + 1}`,
      totalSeats: form.seatsPerScreen,
    }));

    try {
      setSaving(true);

      if (editingId) {
        const current = theatres.find((theatre) => theatre._id === editingId);

        const body: Record<string, unknown> = {
          name: form.name,
          location: form.location,
          address: form.address,
        };

        // Screens can only change while the theatre has no shows
        if (current && current.showCount === 0) body.screens = screens;

        const response = await api.put(`/owner/theatres/${editingId}`, body);

        setNotice({ type: "success", text: response.data.message });
      } else {
        const response = await api.post("/owner/theatres", { ...form, screens });

        setNotice({ type: "success", text: response.data.message });
      }

      reset();

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not save the theatre") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this theatre?")) return;

    setNotice(null);

    try {
      await api.delete(`/owner/theatres/${id}`);

      setNotice({ type: "success", text: "Theatre deleted." });

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not delete the theatre") });
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-bold text-[#1f2533]">
          {editingId ? "Edit theatre" : "Add your theatre"}
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          A new theatre is reviewed by an admin before it appears on the site. You
          can add shows once it is approved.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            className={inputClass}
            placeholder="Theatre name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />

          <input
            className={inputClass}
            placeholder="City / location (e.g. Chennai)"
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            required
          />

          <input
            className={`${inputClass} sm:col-span-2`}
            placeholder="Full address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            required
          />

          <label className="text-sm text-slate-600">
            Number of screens (1-10)
            <input
              type="number"
              min={1}
              max={10}
              className={`${inputClass} mt-1`}
              value={form.screenCount}
              onChange={(e) =>
                setForm({
                  ...form,
                  screenCount: Math.min(10, Math.max(1, Number(e.target.value) || 1)),
                })
              }
            />
          </label>

          <label className="text-sm text-slate-600">
            Seats per screen (1-144)
            <input
              type="number"
              min={1}
              max={144}
              className={`${inputClass} mt-1`}
              value={form.seatsPerScreen}
              onChange={(e) =>
                setForm({
                  ...form,
                  seatsPerScreen: Math.min(144, Math.max(1, Number(e.target.value) || 1)),
                })
              }
            />
          </label>
        </div>

        <div className="mt-4 flex gap-3">
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? "Saving..." : editingId ? "Save changes" : "Submit for approval"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>

        <NoticeBox notice={notice} />
      </form>

      <div className="mt-6 space-y-3">
        {theatres.length === 0 && (
          <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
            You haven't added a theatre yet.
          </p>
        )}

        {theatres.map((theatre) => {
          const badge = statusBadge[theatre.status];

          return (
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
                    {theatre.showCount} show{theatre.showCount !== 1 ? "s" : ""}
                  </p>
                </div>

                <span className={`rounded-full px-3 py-1 text-xs font-bold ${badge.className}`}>
                  {badge.label}
                </span>
              </div>

              {theatre.status === "REJECTED" && theatre.rejectionReason && (
                <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                  Reason: {theatre.rejectionReason}. Edit the theatre to resubmit it.
                </p>
              )}

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => startEdit(theatre)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {theatre.status === "REJECTED" ? "Edit & resubmit" : "Edit"}
                </button>

                <button
                  onClick={() => handleDelete(theatre._id)}
                  className="rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------
// MOVIES
// ---------------------------------------------

const emptyMovieForm = {
  title: "",
  language: "",
  duration: 150,
  releaseDate: "",
  genre: "",
  description: "",
  poster: "",
};

const MoviesTab = () => {
  const [movies, setMovies] = useState<MovieRow[]>([]);
  const [form, setForm] = useState(emptyMovieForm);
  const [editingId, setEditingId] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const load = useCallback(async () => {
    try {
      const response = await api.get("/owner/movies");

      setMovies(response.data.movies || []);
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not load movies") });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const reset = () => {
    setForm(emptyMovieForm);

    setEditingId("");
  };

  const startEdit = (movie: MovieRow) => {
    setEditingId(movie._id);

    setForm({
      title: movie.title,
      language: movie.language,
      duration: movie.duration,
      releaseDate: (movie.releaseDate ?? "").slice(0, 10),
      genre: movie.genre.join(", "),
      description: movie.description,
      poster: movie.poster && movie.poster !== "/no-poster.jpg" ? movie.poster : "",
    });

    setNotice(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setNotice(null);

    try {
      setSaving(true);

      const response = editingId
        ? await api.put(`/owner/movies/${editingId}`, form)
        : await api.post("/owner/movies", form);

      setNotice({ type: "success", text: response.data.message });

      reset();

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not save the movie") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this movie?")) return;

    setNotice(null);

    try {
      await api.delete(`/owner/movies/${id}`);

      setNotice({ type: "success", text: "Movie deleted." });

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not delete the movie") });
    }
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-bold text-[#1f2533]">{editingId ? "Edit movie" : "Add a movie"}</h2>

        <p className="mt-1 text-sm text-slate-500">
          If a movie is already in the list below, you don't need to add it again:
          just pick it when you add a show.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            className={inputClass}
            placeholder="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            required
          />

          <input
            className={inputClass}
            placeholder="Language (e.g. Tamil)"
            value={form.language}
            onChange={(e) => setForm({ ...form, language: e.target.value })}
            required
          />

          <input
            className={inputClass}
            placeholder="Genres, separated by commas (e.g. Action, Drama)"
            value={form.genre}
            onChange={(e) => setForm({ ...form, genre: e.target.value })}
            required
          />

          <label className="text-sm text-slate-600">
            Duration (minutes)
            <input
              type="number"
              min={1}
              max={600}
              className={`${inputClass} mt-1`}
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: Number(e.target.value) || 0 })}
              required
            />
          </label>

          <label className="text-sm text-slate-600">
            Release date
            <input
              type="date"
              className={`${inputClass} mt-1`}
              value={form.releaseDate}
              onChange={(e) => setForm({ ...form, releaseDate: e.target.value })}
              required
            />
          </label>

          <input
            className={inputClass}
            placeholder="Poster image URL (optional)"
            value={form.poster}
            onChange={(e) => setForm({ ...form, poster: e.target.value })}
          />

          <textarea
            className={`${inputClass} sm:col-span-2`}
            rows={3}
            placeholder="Short description (optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>

        <div className="mt-4 flex gap-3">
          <button type="submit" disabled={saving} className={primaryButton}>
            {saving ? "Saving..." : editingId ? "Save changes" : "Add movie"}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={reset}
              className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
        </div>

        <NoticeBox notice={notice} />
      </form>

      <div className="mt-6 space-y-3">
        {movies.map((movie) => (
          <div key={movie._id} className="flex gap-4 rounded-xl bg-white p-4 shadow-sm">
            <PosterImage
              movie={movie}
              className="h-24 w-16 shrink-0 rounded-lg object-cover"
            />

            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#1f2533]">{movie.title}</p>

              <p className="text-sm text-slate-500">
                {movie.language} · {movie.duration} min · {movie.genre.join(", ")}
              </p>

              {movie.mine ? (
                <div className="mt-2 flex gap-2">
                  <button
                    onClick={() => startEdit(movie)}
                    className="rounded-lg border border-slate-300 px-3 py-1 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(movie._id)}
                    className="rounded-lg border border-red-200 px-3 py-1 text-sm font-semibold text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-400">Added by someone else</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------
// SHOWS
// ---------------------------------------------

const ShowsTab = () => {
  const [theatres, setTheatres] = useState<Theatre[]>([]);
  const [movies, setMovies] = useState<MovieRow[]>([]);
  const [shows, setShows] = useState<ShowRow[]>([]);

  const [form, setForm] = useState({
    theatreId: "",
    screen: "",
    movieId: "",
    date: "",
    startTime: "",
    price: 150,
  });

  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const approved = theatres.filter((theatre) => theatre.status === "APPROVED");

  const selectedTheatre = approved.find((theatre) => theatre._id === form.theatreId);

  const load = useCallback(async () => {
    try {
      const [theatreResponse, movieResponse, showResponse] = await Promise.all([
        api.get("/owner/theatres"),
        api.get("/owner/movies"),
        api.get("/owner/shows"),
      ]);

      setTheatres(theatreResponse.data.theatres || []);

      setMovies(movieResponse.data.movies || []);

      setShows(showResponse.data.shows || []);
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not load your shows") });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const chooseTheatre = (theatreId: string) => {
    const theatre = approved.find((item) => item._id === theatreId);

    setForm({ ...form, theatreId, screen: theatre?.screens[0]?.name ?? "" });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    setNotice(null);

    try {
      setSaving(true);

      await api.post("/owner/shows", {
        theatreId: form.theatreId,
        movieId: form.movieId,
        screen: form.screen,
        date: form.date,
        startTime: form.startTime,
        price: form.price,
      });

      setNotice({ type: "success", text: "Show added. It is now visible on the site." });

      // Keep theatre, movie and date so the next show is quick to add
      setForm({ ...form, startTime: "" });

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not add the show") });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this show?")) return;

    setNotice(null);

    try {
      await api.delete(`/owner/shows/${id}`);

      setNotice({ type: "success", text: "Show deleted." });

      load();
    } catch (err: any) {
      setNotice({ type: "error", text: errorText(err, "Could not delete the show") });
    }
  };

  // Group the upcoming shows by date
  const dates = Array.from(new Set(shows.map((show) => getDateKey(show.showDate)))).sort();

  if (theatres.length > 0 && approved.length === 0) {
    return (
      <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
        You can add shows once an admin has approved one of your theatres. Check the{" "}
        <span className="font-semibold">Theatres</span> tab for its status.
      </p>
    );
  }

  if (theatres.length === 0) {
    return (
      <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
        Add your theatre first (Theatres tab), then wait for admin approval.
      </p>
    );
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="font-bold text-[#1f2533]">Add a show</h2>

        <p className="mt-1 text-sm text-slate-500">
          Shows are added one at a time. The end time is worked out from the movie's
          length.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <select
            className={inputClass}
            value={form.theatreId}
            onChange={(e) => chooseTheatre(e.target.value)}
            required
          >
            <option value="">Choose theatre</option>

            {approved.map((theatre) => (
              <option key={theatre._id} value={theatre._id}>
                {theatre.name}, {theatre.location}
              </option>
            ))}
          </select>

          <select
            className={inputClass}
            value={form.screen}
            onChange={(e) => setForm({ ...form, screen: e.target.value })}
            required
          >
            <option value="">Choose screen</option>

            {selectedTheatre?.screens.map((screen) => (
              <option key={screen.name} value={screen.name}>
                {screen.name} ({screen.totalSeats} seats)
              </option>
            ))}
          </select>

          <select
            className={`${inputClass} sm:col-span-2`}
            value={form.movieId}
            onChange={(e) => setForm({ ...form, movieId: e.target.value })}
            required
          >
            <option value="">Choose movie</option>

            {movies.map((movie) => (
              <option key={movie._id} value={movie._id}>
                {movie.title} ({movie.language}, {movie.duration} min)
              </option>
            ))}
          </select>

          <label className="text-sm text-slate-600">
            Date
            <input
              type="date"
              min={todayKey()}
              className={`${inputClass} mt-1`}
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
              required
            />
          </label>

          <label className="text-sm text-slate-600">
            Start time
            <input
              type="time"
              className={`${inputClass} mt-1`}
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
              required
            />
          </label>

          <label className="text-sm text-slate-600">
            Ticket price (₹)
            <input
              type="number"
              min={1}
              max={5000}
              className={`${inputClass} mt-1`}
              value={form.price}
              onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })}
              required
            />
          </label>
        </div>

        <button type="submit" disabled={saving} className={`${primaryButton} mt-4`}>
          {saving ? "Adding..." : "Add show"}
        </button>

        <NoticeBox notice={notice} />
      </form>

      <div className="mt-6 space-y-5">
        {dates.length === 0 && (
          <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500 shadow-sm">
            No upcoming shows yet.
          </p>
        )}

        {dates.map((date) => (
          <div key={date}>
            <h3 className="mb-2 text-sm font-bold text-slate-600">
              {formatShowDate(`${date}T00:00:00+05:30`)}
            </h3>

            <div className="space-y-2">
              {shows
                .filter((show) => getDateKey(show.showDate) === date)
                .map((show) => (
                  <div
                    key={show._id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1f2533]">
                        {show.movie?.title ?? "Movie"}
                      </p>

                      <p className="text-sm text-slate-500">
                        {formatClock(show.startTime)} - {formatClock(show.endTime)} ·{" "}
                        {show.theater?.name}, {show.screen} · ₹{show.price}
                      </p>

                      <p className="text-xs text-slate-400">
                        {show.availableSeats} of {show.totalSeats} seats free
                      </p>
                    </div>

                    <button
                      onClick={() => handleDelete(show._id)}
                      className="shrink-0 rounded-lg border border-red-200 px-3 py-1.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ---------------------------------------------
// PAGE
// ---------------------------------------------

type Tab = "theatres" | "movies" | "shows";

const tabs: { key: Tab; label: string }[] = [
  { key: "theatres", label: "Theatres" },
  { key: "movies", label: "Movies" },
  { key: "shows", label: "Shows" },
];

const OwnerDashboard = () => {
  const { role, loading } = useRole();

  const [tab, setTab] = useState<Tab>("theatres");

  if (loading) {
    return <Loading />;
  }

  if (role !== "owner") {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#1f2533]">Theatre owner access required</h1>

        <p className="mt-2 text-slate-500">
          Log in with a theatre owner account, or register one to list your theatre.
        </p>

        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/register/owner"
            className="rounded-lg bg-[#f84464] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#e63a58]"
          >
            Register as an owner
          </Link>

          <Link
            to="/login"
            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl font-bold text-[#1f2533]">My Theatre</h1>

      <p className="mt-1 text-sm text-slate-500">
        Manage your theatres, the movies you add, and your shows.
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
        {tab === "theatres" && <TheatresTab />}

        {tab === "movies" && <MoviesTab />}

        {tab === "shows" && <ShowsTab />}
      </div>
    </div>
  );
};

export default OwnerDashboard;
