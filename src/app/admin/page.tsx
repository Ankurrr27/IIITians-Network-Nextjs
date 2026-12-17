"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { isAxiosError } from "axios";
import { ArrowLeft } from "lucide-react";
import api from "@/lib/apiClient";
import LogoLoader from "@/components/LogoLoader";

function getLoginErrorMessage(error: unknown, fallback: string) {
  if (isAxiosError<{ message?: string }>(error)) {
    return error.response?.data?.message || error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
}

function AdminLoginPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const accessGranted = searchParams.get("gate") === "secure";
  const [form, setForm] = useState({ email: "", password: "" });
  const [loginCode, setLoginCode] = useState("");
  const [codeStep, setCodeStep] = useState<"password" | "verify">("password");
  const [error, setError] = useState("");
  const [codeMessage, setCodeMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const finishLogin = (token: string) => {
    localStorage.setItem("adminToken", token);
    router.replace("/legacy/admin");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/admin/login", form);
      finishLogin(res.data.token);
    } catch (error: unknown) {
      setError(getLoginErrorMessage(error, "Login failed. Check your credentials."));
    } finally {
      setLoading(false);
    }
  };

  const handleSendCode = async () => {
    setError("");
    setCodeMessage("");
    if (!form.email.trim()) {
      setError("Enter your admin email address first.");
      return;
    }

    setLoading(true);
    try {
      const res = await api.post("/admin/login-code", { email: form.email });
      setCodeStep("verify");
      setCodeMessage(res.data.message);
    } catch (error: unknown) {
      setError(getLoginErrorMessage(error, "Unable to send a sign-in code right now."));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/admin/login-code/verify", {
        email: form.email,
        code: loginCode,
      });
      finishLogin(res.data.token);
    } catch (error: unknown) {
      setError(getLoginErrorMessage(error, "Unable to verify the sign-in code."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[linear-gradient(180deg,_#eef4ff_0%,_#f7fbff_42%,_#ffffff_100%)] px-4 py-12">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.2),_transparent_62%)]" />
      <div className="relative w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Image
            src="/IIITians-Network-Logo-Blue.png"
            alt="IIITians Network"
            width={240}
            height={120}
            priority
            className="mb-4 h-20 w-auto max-w-[220px] object-contain sm:h-24"
          />
          <h1 className="mt-0 text-2xl font-semibold tracking-tight !text-slate-900 sm:text-4xl">
            {accessGranted ? "Admin Portal" : "Secure Gate Active"}
          </h1>
          <p className="mt-2 text-sm !text-slate-600">
            {accessGranted
              ? "IIITians Network Internal Access"
              : "Authorized admins need the private secure access link before login."}
          </p>
        </div>

        {!accessGranted ? (
          <div className="mt-8 rounded-3xl border border-indigo-100 bg-white/90 p-6 text-center shadow-[0_24px_70px_-35px_rgba(79,70,229,0.3)] backdrop-blur-xl sm:p-8">
            <p className="text-sm leading-7 text-slate-600">
              Login is hidden behind the secure admin gate. Use the private access URL shared with admins, or contact the Tech Lead if you lost it.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-5 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to site
            </Link>
          </div>
        ) : codeStep === "password" ? (
          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-4 rounded-3xl border border-indigo-100 bg-white/90 p-6 shadow-[0_24px_70px_-35px_rgba(79,70,229,0.3)] backdrop-blur-xl sm:p-8"
          >
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                  placeholder="Enter your admin email"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <p className="rounded-lg bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
              <button
                type="button"
                onClick={handleSendCode}
                disabled={loading}
                className="w-full text-center text-sm font-semibold text-indigo-700 transition hover:text-indigo-900 disabled:opacity-60"
              >
                Forgot password? Email me a sign-in code
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleVerifyCode}
              className="mt-8 space-y-4 rounded-3xl border border-indigo-100 bg-white/90 p-6 shadow-[0_24px_70px_-35px_rgba(79,70,229,0.3)] backdrop-blur-xl sm:p-8"
            >
              <p className="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm leading-6 text-slate-700">
                {codeMessage} Check your inbox for the 6-digit code.
              </p>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Sign-in code
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  autoComplete="one-time-code"
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-lg tracking-[0.4em] text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15"
                  placeholder="000000"
                />
              </div>
              {error && (
                <p className="rounded-lg bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading || loginCode.length !== 6}
                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:opacity-60"
              >
                {loading ? "Verifying..." : "Verify code and sign in"}
              </button>
              <div className="flex items-center justify-between gap-3 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setCodeStep("password");
                    setLoginCode("");
                    setError("");
                    setCodeMessage("");
                  }}
                  className="font-medium text-slate-600 transition hover:text-indigo-700"
                >
                  Back to password
                </button>
                <button
                  type="button"
                  onClick={handleSendCode}
                  disabled={loading}
                  className="font-medium text-indigo-700 transition hover:text-indigo-900 disabled:opacity-60"
                >
                  Resend code
                </button>
              </div>
            </form>
          )}

        <p className="mt-8 text-center text-xs text-slate-500">
          Authorized personnel only ·{" "}
          <Link href="/" className="font-medium text-slate-600 hover:text-indigo-700">
            Back to site
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center">
        <LogoLoader text="Loading admin..." />
      </div>
    }>
      <AdminLoginPageContent />
    </Suspense>
  );
}
