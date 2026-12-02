/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Distinctive Webmail & Admin Platform)
 * ============================================================== */

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  Shuffle,
  Zap,
  ShieldCheck,
} from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("inlook_user");
      if (stored) {
        router.push("/mail");
      }
    } catch {
      // ignore
    }
  }, [router]);

  const buildRealisticUsername = () => {
    const firstNames = [
      "alex", "sara", "liam", "maya", "noah", "emma", "ethan", "olivia",
      "lucas", "chloe", "mason", "zoe", "logan", "ava", "james", "sophia",
    ];
    const lastNames = [
      "carter", "miller", "walker", "brooks", "bennett", "foster", "hayes",
      "parker", "reed", "turner", "cooper", "morgan", "ward", "bell",
    ];
    const f = firstNames[Math.floor(Math.random() * firstNames.length)];
    const l = lastNames[Math.floor(Math.random() * lastNames.length)];
    const num = Math.floor(10 + Math.random() * 89);
    return `${f}.${l}${num}`;
  };

  const generateRandomHandle = () => {
    setUsername(buildRealisticUsername());
    if (!password) {
      setPassword(`il${Math.floor(100000 + Math.random() * 900000)}`);
    }
    setShowPassword(true);
    setErrorMessage("");
  };

  const createAccount = async (targetEmail: string, targetPass: string) => {
    setErrorMessage("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signup",
          email: targetEmail,
          password: targetPass,
          name: targetEmail.split("@")[0],
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setErrorMessage(data.error || "Failed to create account.");
        setIsLoading(false);
        return;
      }

      localStorage.setItem("inlook_user", JSON.stringify(data.user));
      localStorage.setItem(
        "inlook_saved_creds",
        JSON.stringify({ email: targetEmail, password: targetPass, isNew: true })
      );
      router.push("/mail");
    } catch {
      setErrorMessage("Network error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = username.trim().toLowerCase();
    if (!cleaned) {
      setErrorMessage("Please enter a username for your @inlooklive.com inbox.");
      return;
    }
    if (password.length < 4) {
      setErrorMessage("Password must be at least 4 characters.");
      return;
    }
    const fullEmail = cleaned.includes("@") ? cleaned : `${cleaned}@inlooklive.com`;
    await createAccount(fullEmail, password);
  };

  const handleInstantOneClick = async () => {
    const randUser = `${buildRealisticUsername()}@inlooklive.com`;
    const randPass = `il${Math.floor(100000 + Math.random() * 900000)}`;
    await createAccount(randUser, randPass);
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-white via-red-50/40 to-white flex flex-col justify-between items-center py-10 px-4 font-sans text-slate-900 select-none">
      <div className="w-full flex justify-center flex-1 items-center">
        <div className="w-full max-w-[420px] bg-white rounded-2xl shadow-xl shadow-red-900/5 border border-red-100 overflow-hidden">
          {/* Brand Header Banner (Red & White) */}
          <div className="bg-gradient-to-r from-red-600 via-red-600 to-rose-600 px-6 py-5 text-white text-center relative overflow-hidden">
            <div className="absolute -right-8 -top-8 w-28 h-28 bg-white/10 rounded-full blur-xl pointer-events-none" />
            <div className="flex justify-center mb-2.5">
              <div className="w-11 h-11 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-lg font-bold">
                <Mail className="w-5 h-5 text-red-600" />
              </div>
            </div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              Create InlookLive Inbox
            </h1>
            <p className="text-[11px] text-red-100 mt-0.5">
              Fast 1-step signup &bull; Instant @inlooklive.com webmail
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
                    onClick={generateRandomHandle}
                    className="text-[11px] font-semibold text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Auto-fill</span>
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
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password (min 4 chars)"
                    className="w-full h-[42px] pl-9 pr-10 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-red-500 focus:ring-2 focus:ring-red-500/15 transition-all"
                    required
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-600 cursor-pointer"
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

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-100" />
              <span className="flex-shrink mx-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                or
              </span>
              <div className="flex-grow border-t border-slate-100" />
            </div>

            <button
              type="button"
              onClick={handleInstantOneClick}
              disabled={isLoading}
              className="w-full h-[40px] bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-semibold rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Zap className="w-3.5 h-3.5 text-red-600" />
              <span>1-Click Instant Random Inbox</span>
            </button>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Already have an account?</span>
              <Link href="/login" className="text-red-600 hover:text-red-700 hover:underline font-bold">
                Sign in &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      <footer className="w-full max-w-[800px] flex flex-wrap items-center justify-between text-[11px] text-slate-500 px-4 mt-6">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
          <span>InlookLive Platform &bull; &copy; 2026 InlookLive.com</span>
        </div>
        <Link href="/" className="hover:text-red-600 font-medium">
          Back to Home
        </Link>
      </footer>
    </div>
  );
}
