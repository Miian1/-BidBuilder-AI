"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendEmail, setResendEmail] = useState("");
  const [resendLoading, setResendLoading] = useState(false);

  // Handle query params (unverified, verified, error from verify redirect)
  useEffect(() => {
    const err = searchParams.get("error");
    const verified = searchParams.get("verified");
    const unverified = searchParams.get("unverified");

    if (err === "invalid_token") setError("This verification link is invalid.");
    else if (err === "token_expired") setError("This verification link has expired. Please request a new one.");
    else if (err === "missing_token") setError("Invalid verification link.");
    else if (err === "verification_failed") setError("Verification failed. Please try again.");
    else if (verified === "true") setInfo("Your email has been verified. Please log in.");
    else if (unverified === "true") {
      setError("Please verify your email before logging in.");
    }
  }, [searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);

    const supabase = createClient();

    const { data, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (authError) {
      setError(authError.message);
      setLoading(false);
      return;
    }

    // Check if user is verified
    const user = data.user;
    if (!user.user_metadata?.is_verified) {
      // Sign out — they need to verify first
      await supabase.auth.signOut();
      setResendEmail(email);
      setError("Please verify your email before logging in.");
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  async function handleResendVerification() {
    if (!resendEmail) return;
    setResendLoading(true);
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resendEmail }),
      });
      const data = await res.json();
      if (res.ok) {
        setInfo(data.message);
        setError("");
      } else {
        setError(data.error || "Failed to resend verification email.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setResendLoading(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
      <div className="w-full max-w-sm">
        <div className="rounded-xl border border-[#E5E7EB] bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight text-[#1B2A4A]">
            Log in to BidBuilder AI
          </h1>
          <p className="mt-2 text-sm text-[#6B7280]">
            Enter your credentials to continue.
          </p>

          {info && (
            <div className="mt-4 rounded-lg border border-[#D1FAE5] bg-[#ECFDF5] p-3">
              <p className="text-sm text-[#047857]">{info}</p>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-[#FEE2E2] bg-[#FEF2F2] p-3">
              <p className="text-sm text-[#DC2626]">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-[#374151]"
              >
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setResendEmail(e.target.value);
                }}
                placeholder="you@company.com"
                className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#1B2A4A] placeholder-[#9CA3AF] focus:border-[#1B2A4A] focus:outline-none focus:ring-1 focus:ring-[#1B2A4A]"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-[#374151]"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] bg-white px-3 py-2.5 text-sm text-[#1B2A4A] placeholder-[#9CA3AF] focus:border-[#1B2A4A] focus:outline-none focus:ring-1 focus:ring-[#1B2A4A]"
              />
            </div>

            <div className="flex justify-end">
              <Link
                href="/reset-password"
                className="text-sm font-medium text-[#1B2A4A] hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#1B2A4A] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#14203A] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "Logging in..." : "Log in"}
            </button>
          </form>

          {error && error.includes("verify") && resendEmail && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleResendVerification}
                disabled={resendLoading}
                className="w-full rounded-lg border border-[#1B2A4A] bg-white px-4 py-2.5 text-sm font-medium text-[#1B2A4A] transition-colors hover:bg-[#F3F4F6] disabled:opacity-50"
              >
                {resendLoading ? "Sending..." : "Resend verification email"}
              </button>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-[#6B7280]">
            Don&apos;t have an account?{" "}
            <Link
              href="/register"
              className="font-medium text-[#1B2A4A] hover:underline"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
