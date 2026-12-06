// Save as client/src/pages/OwnerRegister.tsx
// Route: /register/owner

import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/api";
import AuthLayout from "../components/AuthLayout";

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-[#f84464] focus:ring-2 focus:ring-[#f84464]/20";

const OwnerRegister = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setError("Passwords do not match");

      return;
    }

    try {
      setLoading(true);

      setError("");

      await api.post("/owner/register", {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
      });

      navigate("/login", { state: { registered: true } });
    } catch (err: any) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const clear = () => setError("");

  return (
    <AuthLayout
      title="Register your theatre"
      subtitle="Create a theatre owner account to list your theatre, movies and shows"
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#f84464]">
            Login
          </Link>
          {" · "}
          <Link to="/register" className="font-semibold text-[#f84464]">
            Register as a movie-goer
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit}>
        {error && (
          <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <label className="text-sm font-semibold text-slate-700">
          Your name
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); clear(); }}
            placeholder="Owner name"
            autoComplete="name"
            className={inputClass}
            required
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clear(); }}
            placeholder="you@example.com"
            autoComplete="email"
            className={inputClass}
            required
          />
        </label>

        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Phone (optional)
          <input
            type="tel"
            value={phone}
            onChange={(e) => { setPhone(e.target.value); clear(); }}
            placeholder="9876543210"
            autoComplete="tel"
            className={inputClass}
          />
        </label>

        <div className="mt-4">
          <label htmlFor="owner-password" className="text-sm font-semibold text-slate-700">
            Password
          </label>

          <div className="relative">
            <input
              id="owner-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => { setPassword(e.target.value); clear(); }}
              placeholder="At least 6 characters"
              autoComplete="new-password"
              className={`${inputClass} pr-16`}
              required
            />

            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 hover:text-[#f84464]"
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
        </div>

        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Confirm password
          <input
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => { setConfirmPassword(e.target.value); clear(); }}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            className={inputClass}
            required
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="mt-6 w-full rounded-lg bg-[#f84464] py-3 font-semibold text-white transition hover:bg-[#e63a58] disabled:bg-slate-300"
        >
          {loading ? "Creating account..." : "Create owner account"}
        </button>

        <p className="mt-4 text-center text-xs text-slate-500">
          Your theatre will be reviewed by an admin before it appears on the site.
        </p>
      </form>
    </AuthLayout>
  );
};

export default OwnerRegister;
