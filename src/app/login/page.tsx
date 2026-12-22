/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Login Page - Hardened Session Auth)
 * ============================================================== */

"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Lock, Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSwitch = searchParams.get("switch") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [mfaRequired, setMfaRequired] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isSwitch) return;
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.authenticated && data.user) {
          router.replace("/mail");
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [router, isSwitch]);

  const handleStandardLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login",
          email: email.trim(),
          password,
          ...(mfaRequired && mfaCode.trim() ? { mfaCode: mfaCode.trim() } : {}),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (data.mfaRequired) {
        setMfaRequired(true);
        setErrorMessage(data.error || "Enter your 6-digit authenticator code or recovery code.");
        setIsLoading(false);
        return;
      }
      if (!res.ok || !data.success || !data.user) {
        setErrorMessage(data.error || "Authentication failed. Check your credentials.");
        setIsLoading(false);
        return;
      }

      // Never store raw passwords in localStorage or reusable admin secrets in sessionStorage
      localStorage.removeItem("inlook_saved_creds");
      localStorage.setItem("inlook_user", JSON.stringify(data.user));

      if (data.user.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/mail");
      }
    } catch {
      setErrorMessage("Network error. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-xl shadow-red-900/5 border border-red-100 overflow-hidden">
      <div className="bg-gradient-to-r from-red-600 via-red-700 to-rose-700 p-6 text-white text-center relative overflow-hidden">
        <div className="flex justify-center mb-2">
          <div className="w-12 h-12 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-lg font-bold">
            <Mail className="w-6 h-6 text-red-600" />
          </div>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-white">InlookLive.com</h1>
        <p className="text-xs text-red-100 mt-0.5">
          {isSwitch ? "Sign in to another account" : "Verified Session Sign In"}
        </p>
      </div>

      <div className="p-7">
        {errorMessage && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleStandardLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <div className="relative">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="user@inlooklive.com"
                autoComplete="username"
                className="w-full h-[40px] pl-9 pr-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                required
              />
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                autoComplete="current-password"
                className="w-full h-[40px] pl-9 pr-10 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                required
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {mfaRequired && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Authenticator / Recovery Code
              </label>
              <input
                type="text"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="123456 or XXXXX-XXXXX"
                autoComplete="one-time-code"
                className="w-full h-[40px] px-3 text-xs font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                required
              />
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-[42px] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-semibold rounded-lg text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <span>{isLoading ? "Signing In..." : "Sign In to InlookLive"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500">New to InlookLive?</span>
          <Link href="/signup?switch=1" className="text-red-600 hover:underline font-semibold">
            Create an account &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-white via-red-50/40 to-white flex flex-col justify-between items-center py-10 px-4 font-sans text-slate-900 select-none">
      <div className="w-full flex justify-center flex-1 items-center">
        <Suspense fallback={<div className="text-xs text-slate-500">Loading sign in...</div>}>
          <LoginForm />
        </Suspense>
      </div>
      <footer className="w-full max-w-[800px] flex flex-wrap items-center justify-between text-[11px] text-slate-500 px-4 mt-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
          <span>HttpOnly Server Session &bull; Scrypt Password Hashing</span>
        </div>
        <Link href="/" className="hover:text-red-600 font-medium">
          Back to Home
        </Link>
      </footer>
    </div>
  );
}
