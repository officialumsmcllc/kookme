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
  Eye,
  EyeOff,
  Zap,
  ArrowRight,
  ShieldCheck,
  KeyRound,
  User,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"standard" | "quick">("standard");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [quickInput, setQuickInput] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const fillDemoCredentials = () => {
    setEmail("official@inlooklive.com");
    setPassword("password123");
    setQuickInput("official@inlooklive.com:password123");
  };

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
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setErrorMessage(data.error || "Authentication failed. Check your credentials.");
        setIsLoading(false);
        return;
      }

      localStorage.setItem("inlook_user", JSON.stringify(data.user));

      if (data.user.role === "admin" && email.startsWith("admin@")) {
        sessionStorage.setItem("inlook_admin_auth", "true");
        router.push("/admin");
      } else {
        router.push("/mail");
      }
    } catch {
      setErrorMessage("Network error. Please try again.");
      setIsLoading(false);
    }
  };

  const handleQuickLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "quick_access",
          email: quickInput.trim(),
        }),
      });

      const data = await res.json();
      if (data.success && data.user) {
        localStorage.setItem("inlook_user", JSON.stringify(data.user));
        router.push("/mail");
      } else {
        setErrorMessage(data.error || "Quick access failed.");
        setIsLoading(false);
      }
    } catch {
      setErrorMessage("Network connection error.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-white via-red-50/40 to-white flex flex-col justify-between items-center py-10 px-4 font-sans text-slate-900 select-none">
      <div className="w-full flex justify-center flex-1 items-center">
        <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-xl shadow-red-900/5 border border-red-100 overflow-hidden">
          {/* Brand Header Banner */}
          <div className="bg-gradient-to-r from-red-600 via-red-700 to-rose-700 p-6 text-white text-center relative overflow-hidden">
            <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-white/10 rounded-full blur-xl pointer-events-none" />

            <div className="flex justify-center mb-2">
              <div className="w-12 h-12 rounded-xl bg-white text-red-600 flex items-center justify-center shadow-lg font-bold">
                <Mail className="w-6 h-6 text-red-600" />
              </div>
            </div>

            <h1 className="text-xl font-bold tracking-tight text-white">InlookLive.com</h1>
            <p className="text-xs text-red-100 mt-0.5">
              Secure Webmail &amp; Private Inbox Platform
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setActiveTab("standard");
                setErrorMessage("");
              }}
              className={`flex-1 py-3 text-center transition-colors border-b-2 flex items-center justify-center gap-1.5 ${
                activeTab === "standard"
                  ? "border-red-600 text-red-600 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Standard Sign In</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab("quick");
                setErrorMessage("");
              }}
              className={`flex-1 py-3 text-center transition-colors border-b-2 flex items-center justify-center gap-1.5 ${
                activeTab === "quick"
                  ? "border-red-600 text-red-600 bg-white"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Haromail Fast Mode</span>
            </button>
          </div>

          {/* Body Content */}
          <div className="p-7">
            {errorMessage && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
                {errorMessage}
              </div>
            )}

            {activeTab === "standard" ? (
              <form onSubmit={handleStandardLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="user@inlooklive.com"
                      className="w-full h-[40px] pl-9 pr-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      required
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Password
                    </label>
                    <a href="#" className="text-[11px] text-red-600 hover:underline">
                      Forgot?
                    </a>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full h-[40px] pl-9 pr-10 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                      required
                    />
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[42px] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-semibold rounded-lg text-xs transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>{isLoading ? "Signing In..." : "Sign In to InlookLive"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={fillDemoCredentials}
                    className="text-[11px] text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 px-3 py-1 rounded-full border border-red-200 transition-colors cursor-pointer"
                  >
                    ⚡ Auto-fill Demo Account
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleQuickLogin} className="space-y-4">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Haromail automated format: Enter <code className="bg-slate-100 px-1.5 py-0.5 rounded text-red-600 font-mono">email:password</code> or your private mailbox address to jump straight into your inbox.
                </p>

                <div className="relative">
                  <input
                    type="text"
                    value={quickInput}
                    onChange={(e) => setQuickInput(e.target.value)}
                    placeholder="official@inlooklive.com:password123"
                    className="w-full h-[40px] px-3 font-mono text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-[42px] bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-semibold rounded-lg text-xs transition-all shadow-md shadow-red-600/20 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4" />
                  <span>{isLoading ? "Connecting..." : "Open Inbox Instantly"}</span>
                </button>
              </form>
            )}

            {/* Links footer */}
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">New to InlookLive?</span>
              <Link href="/signup" className="text-red-600 hover:underline font-semibold">
                Create an account &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="w-full max-w-[800px] flex flex-wrap items-center justify-between text-[11px] text-slate-500 px-4 mt-6">
        <div className="flex items-center gap-3">
          <span>InlookLive Enterprise Suite</span>
          <span className="text-slate-300">&bull;</span>
          <span>TLS 1.3 / DKIM / SPF Verified</span>
        </div>
        <div>
          &copy; 2026 InlookLive.com &bull; Enterprise Webmail
        </div>
      </footer>
    </div>
  );
}
