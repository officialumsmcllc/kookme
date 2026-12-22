/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Signup Page - Hardened)
 * ============================================================== */

"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  Shuffle,
  ShieldCheck,
} from "lucide-react";

function generateStrongPassword(length: number = 14): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*-_";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function generateSafeHandle(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return `user.${hex}`;
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isSwitch = searchParams.get("switch") === "1";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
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

  const handleAutoFill = () => {
    setUsername(generateSafeHandle());
    setPassword(generateStrongPassword(14));
    setShowPassword(true);
    setErrorMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    const cleaned = username.trim().toLowerCase();
    if (!cleaned || cleaned.includes("@")) {
      setErrorMessage("Enter a handle only (without @domain) for your @inlooklive.com inbox.");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    setIsLoading(true);
    try {
      const targetEmail = `${cleaned}@inlooklive.com`;
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signup",
          email: targetEmail,
          password,
          name: cleaned,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success || !data.user) {
        setErrorMessage(data.error || "Failed to create account.");
        setIsLoading(false);
        return;
      }

      // Never store plaintext passwords in localStorage
      localStorage.removeItem("inlook_saved_creds");
      localStorage.setItem("inlook_user", JSON.stringify(data.user));
      router.push("/mail");
    } catch {
      setErrorMessage("Network error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px] bg-white rounded-2xl shadow-xl shadow-red-900/5 border border-red-100 overflow-hidden">
      <div className="bg-gradient-to-r from-red-600 via-red-600 to-rose-600 px-6 py-5 text-white text-center relative overflow-hidden">
        <div className="flex justify-center mb-2.5">
          <div className="w-11 h-11 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-lg font-bold">
            <Mail className="w-5 h-5 text-red-600" />
          </div>
        </div>
        <h1 className="text-lg font-extrabold tracking-tight text-white">
          Create InlookLive Inbox
        </h1>
        <p className="text-[11px] text-red-100 mt-0.5">
          Restricted to valid @inlooklive.com handles
        </p>
      </div>

      <div className="p-6 space-y-4">
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs font-medium">
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-800">
                Mailbox Username
              </label>
              <button
                type="button"
                onClick={handleAutoFill}
                className="text-[11px] font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
              >
                <Shuffle className="w-3 h-3" />
                <span>Generate strong credentials</span>
              </button>
            </div>
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-white focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/15 transition-all">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="yourname"
                className="flex-1 h-[42px] px-3.5 text-xs outline-none bg-transparent font-medium text-slate-900"
                autoFocus
                required
              />
              <span className="px-3 h-[42px] flex items-center bg-red-50 text-xs font-bold text-red-600 border-l border-red-100 font-mono">
                @inlooklive.com
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-800 mb-1.5">
              Password (min 8 characters)
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a strong password"
                autoComplete="new-password"
                minLength={8}
                className="w-full h-[42px] pl-9 pr-10 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all"
                required
              />
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-600 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full h-[44px] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold rounded-xl text-xs transition-all shadow-lg shadow-red-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{isLoading ? "Creating Inbox..." : "Create Account & Open Inbox"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
          <span className="text-slate-500">Already have an account?</span>
          <Link href="/login?switch=1" className="text-red-600 hover:text-red-700 hover:underline font-bold">
            Sign in &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-white via-red-50/40 to-white flex flex-col justify-between items-center py-10 px-4 font-sans text-slate-900 select-none">
      <div className="w-full flex justify-center flex-1 items-center">
        <Suspense fallback={<div className="text-xs text-slate-500">Loading signup...</div>}>
          <SignupForm />
        </Suspense>
      </div>
      <footer className="w-full max-w-[800px] flex flex-wrap items-center justify-between text-[11px] text-slate-500 px-4 mt-6">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
          <span>InlookLive Platform &bull; Strong password policy enforced</span>
        </div>
        <Link href="/" className="hover:text-red-600 font-medium">
          Back to Home
        </Link>
      </footer>
    </div>
  );
}
