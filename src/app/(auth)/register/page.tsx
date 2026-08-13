"use client";

import { useState } from "react";
import Link from "next/link";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      setError(
        "Password must contain at least one uppercase letter, one lowercase letter, and one number."
      );
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, companyName: companyName || undefined }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.detail || data.error || "Registration failed.");
        return;
      }

      setSent(true);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
      <div className="w-full max-w-sm">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight text-[#1B2A4A]">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            Get started with BidBuilder AI for free.
          </p>

          {sent ? (
            <div className="mt-6 rounded-lg border border-[#D1FAE5] bg-[#ECFDF5] p-4">
              <p className="text-sm font-medium text-[#065F46]">
                Check your email
              </p>
              <p className="mt-1 text-sm text-[#047857]">
                We sent a verification link to{" "}
                <span className="font-medium">{email}</span>. Click it
                to verify your account and get started.
              </p>
              <p className="mt-3 text-sm text-[#047857]">
                <Link
                  href="/login"
                  className="font-medium underline underline-offset-2 hover:text-[#065F46]"
                >
                  Back to login
                </Link>
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-medium text-[#374151]"
                >
                  Email address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#1B2A4A] placeholder-[#9CA3AF] focus:border-[#1B2A4A] focus:outline-none focus:ring-1 focus:ring-[#1B2A4A]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-company"
                  className="block text-sm font-medium text-[#374151]"
                >
                  Company name{" "}
                  <span className="text-[#9CA3AF] font-normal">
                    (optional)
                  </span>
                </label>
                <input
                  id="reg-company"
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Acme Inc."
                  className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#1B2A4A] placeholder-[#9CA3AF] focus:border-[#1B2A4A] focus:outline-none focus:ring-1 focus:ring-[#1B2A4A]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-sm font-medium text-[#374151]"
                >
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#1B2A4A] placeholder-[#9CA3AF] focus:border-[#1B2A4A] focus:outline-none focus:ring-1 focus:ring-[#1B2A4A]"
                />
              </div>

              <div>
                <label
                  htmlFor="reg-confirm"
                  className="block text-sm font-medium text-[#374151]"
                >
                  Confirm password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#1B2A4A] placeholder-[#9CA3AF] focus:border-[#1B2A4A] focus:outline-none focus:ring-1 focus:ring-[#1B2A4A]"
                />
              </div>

              {error && (
                <p className="text-sm text-[#DC2626]">{error}</p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[#1B2A4A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#14203A] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? "Creating account..." : "Create account"}
              </button>
            </form>
          )}

          {!sent && (
            <p className="mt-6 text-center text-sm text-[#6B7280]">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-medium text-[#1B2A4A] hover:underline"
              >
                Log in
              </Link>
            </p>
          )}
        </div>
      </div>
    </main>
  );
}