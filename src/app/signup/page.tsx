/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookMail.com (Distinctive Webmail & Admin Platform)
 * ============================================================== */

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Sparkles,
  ShieldCheck,
} from "lucide-react";

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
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

  const fullEmail = username.includes("@")
    ? username.toLowerCase().trim()
    : `${username.toLowerCase().trim()}@inlookmail.com`;

  const handleStep1 = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    if (!username.trim()) {
      setErrorMessage("Please enter an address for your InlookMail inbox.");
      return;
    }
    setStep(2);
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    if (password.length < 6) {
      setErrorMessage("Password must have at least 6 characters.");
      return;
    }
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "signup",
          email: fullEmail,
          password,
          name: name.trim() || username,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        setErrorMessage(data.error || "Failed to create account.");
        setIsLoading(false);
        return;
      }

      localStorage.setItem("inlook_user", JSON.stringify(data.user));
      router.push("/mail");
    } catch {
      setErrorMessage("Network error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex flex-col justify-between items-center py-10 px-4 font-sans text-slate-800 select-none">
      <div className="w-full flex justify-center flex-1 items-center">
        <div className="w-full max-w-[440px] bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Brand Header Banner */}
          <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 p-6 text-white text-center">
            <div className="flex justify-center mb-2">
              <div className="w-12 h-12 rounded-xl bg-white text-blue-600 flex items-center justify-center shadow-lg font-bold">
                <Sparkles className="w-6 h-6 text-blue-600" />
              </div>
            </div>

            <h1 className="text-xl font-bold tracking-tight text-white">Create InlookMail Account</h1>
            <p className="text-xs text-blue-100 mt-0.5">
              Instant private webmail on @inlookmail.com
            </p>
          </div>

          <div className="p-7">
            {errorMessage && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs">
                {errorMessage}
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleStep1} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Choose Mailbox Address
                  </label>
                  <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="yourname"
                      className="flex-1 h-[40px] px-3 text-xs outline-none bg-transparent"
                      autoFocus
                      required
                    />
                    <span className="px-3 bg-slate-100 text-xs font-semibold text-blue-600 border-l border-slate-200">
                      @inlookmail.com
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-[42px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-lg text-xs transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <form onSubmit={handleFinalSubmit} className="space-y-4">
                <div className="flex items-center gap-2 p-2.5 bg-blue-50 rounded-lg text-blue-700 text-xs mb-2">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="p-1 hover:bg-blue-100 rounded"
                    title="Change address"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono font-semibold truncate">{fullEmail}</span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Your Name (Display Name)
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. John Doe"
                      className="w-full h-[40px] pl-9 pr-3 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                      autoFocus
                    />
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Set Account Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 6 characters"
                      className="w-full h-[40px] pl-9 pr-10 text-xs border border-slate-300 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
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
                  className="w-full h-[42px] bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold rounded-lg text-xs transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <span>{isLoading ? "Creating Inbox..." : "Complete & Open Webmail"}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Already registered?</span>
              <Link href="/login" className="text-blue-600 hover:underline font-semibold">
                Sign in &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      <footer className="w-full max-w-[800px] flex flex-wrap items-center justify-between text-[11px] text-slate-500 px-4 mt-6">
        <div>
          InlookMail Platform &bull; &copy; 2026 InlookMail.com
        </div>
      </footer>
    </div>
  );
}
