/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookLive.com (Official High-Converting Landing Page)
 * ============================================================== */

"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Mail,
  KeyRound,
  Zap,
  Lock,
  CheckCircle2,
  ArrowRight,
  Inbox,
  Code,
  Sliders,
  Check,
  Copy,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";

export default function LandingPage() {
  const [copiedDemoOtp, setCopiedDemoOtp] = useState(false);
  const [currentUser, setCurrentUser] = useState<{ name: string; email: string } | null>(null);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.authenticated && data.user) {
          setCurrentUser(data.user);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleCopyDemoOtp = () => {
    navigator.clipboard.writeText("849201");
    setCopiedDemoOtp(true);
    setTimeout(() => setCopiedDemoOtp(false), 2000);
  };

  const handleSignOut = async () => {
    try {
      await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch {
      // ignore network errors on logout
    }
    try {
      localStorage.removeItem("inlook_user");
      localStorage.removeItem("inlook_saved_creds");
      sessionStorage.removeItem("inlook_admin_auth");
      sessionStorage.removeItem("inlook_admin_token");
    } catch {
      // ignore
    }
    setCurrentUser(null);
  };

  const faqs = [
    {
      q: "Is InlookLive a temporary disposable email or a permanent webmail service?",
      a: "InlookLive is a full-fledged, permanent webmail platform. Your inboxes, folders, and stored emails are permanently preserved under your private account on our MySQL database cluster.",
    },
    {
      q: "How does the sub-100ms OTP auto-extraction engine work?",
      a: "Our proprietary Sentinel Ingestion Engine analyzes incoming verification emails in real-time using localized algorithmic pattern matching, instantly surfacing your 4-to-8 digit security code with a 1-click copy action.",
    },
    {
      q: "Can I create multiple inboxes or custom handles?",
      a: "Yes! InlookLive allows users to switch between multiple aliases and dynamically generate custom mailboxes on @inlooklive.com with zero configuration.",
    },
    {
      q: "Is there a developer REST API for bots and automation?",
      a: "Absolutely. InlookLive provides complete JSON REST endpoints (/api/mailboxes, /api/emails, /api/otp) allowing automated QA test suites, Discord bots, and Python scripts to spin up inboxes and poll verification tokens programmatically.",
    },
    {
      q: "Do you sell my data or display advertising?",
      a: "Never. InlookLive operates under a strict Zero Ad Profiling policy. We never scan your private correspondence to build marketing profiles or display invasive banner ads.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#ffffff] text-slate-800 font-sans flex flex-col justify-between selection:bg-red-600 selection:text-white">
      {/* 1. Logged-in User Smart Notification Banner */}
      {currentUser && (
        <div className="bg-gradient-to-r from-red-700 via-rose-700 to-red-800 text-white text-xs px-4 py-2 flex items-center justify-between z-40 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>
              Signed in as <strong>{currentUser.email}</strong> ({currentUser.name})
            </span>
          </div>
          <Link
            href="/mail"
            className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded font-semibold transition-all text-[11px]"
          >
            <span>Open My Webmail Inbox</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      )}

      {/* 2. Top Navigation Bar */}
      <header className="h-[64px] bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-6 sm:px-10 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-red-600 to-rose-600 flex items-center justify-center text-white font-bold shadow-md shadow-red-500/25 border border-red-400/30">
            <Mail className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">InlookLive</span>
              <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-mono font-bold">.com</span>
            </div>
            <span className="text-[9px] text-slate-400 font-medium">Outlook-Style Webmail</span>
          </div>
        </Link>

        {/* Center Nav Links */}
        <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-600">
          <Link href="/mail" className="hover:text-red-600 transition-colors">Webmail</Link>
          <Link href="/otp-tool" className="text-red-600 hover:text-red-700 font-bold flex items-center gap-1 transition-colors">
            <Zap className="w-3.5 h-3.5 fill-red-600" />
            <span>Auto OTP Tool</span>
          </Link>
          <a href="#features" className="hover:text-red-600 transition-colors">Features</a>
          <Link href="/security" className="hover:text-red-600 transition-colors">Security</Link>
          <Link href="/api-docs" className="hover:text-red-600 transition-colors">API Docs</Link>
          <Link href="/status" className="hover:text-red-600 transition-colors flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Status</span>
          </Link>
          <Link href="/privacy" className="hover:text-red-600 transition-colors">Privacy</Link>
          <Link href="/terms" className="hover:text-red-600 transition-colors">Terms</Link>
        </nav>

        {/* Right Action CTAs */}
        <div className="flex items-center gap-3">
          {currentUser ? (
            <div className="flex items-center gap-2">
              <Link
                href="/mail"
                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-red-500/20"
              >
                <Inbox className="w-3.5 h-3.5" />
                <span>Go to Webmail</span>
              </Link>
              <button
                onClick={handleSignOut}
                className="px-2.5 py-1.5 text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors cursor-pointer"
                title="Sign out of InlookLive"
              >
                Sign Out
              </button>
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="px-3.5 py-2 text-xs font-semibold text-slate-700 hover:text-red-600 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="flex items-center gap-1 px-4 py-2 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-red-500/20"
              >
                <span>Get Started Free</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </>
          )}
        </div>
      </header>

      {/* 3. Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 px-6 sm:px-10 bg-gradient-to-b from-white via-red-50/30 to-white">
        {/* Animated Incoming Mails Background Banner */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-6 h-[340px] pointer-events-none select-none overflow-hidden hero-marquee-mask opacity-80"
        >
          <div className="space-y-4 py-2">
            {/* Row 1: Moving Left */}
            <div className="animate-marquee-left gap-4">
              {[...Array(2)].map((_, loopIdx) => (
                <div key={`r1-${loopIdx}`} className="flex items-center gap-4 pr-4">
                  {[
                    { from: "Microsoft Security", code: "849201", box: "kasha@inlooklive.com", ms: "38ms" },
                    { from: "OpenAI Auth", code: "392014", box: "dev@inlooklive.com", ms: "19ms" },
                    { from: "Discord Verify", code: "512893", box: "user1@inlooklive.com", ms: "24ms" },
                    { from: "GitHub OTP", code: "774190", box: "ops@inlooklive.com", ms: "31ms" },
                    { from: "Stripe Security", code: "604812", box: "pay@inlooklive.com", ms: "22ms" },
                  ].map((item, idx) => (
                    <div
                      key={`r1-${loopIdx}-${idx}`}
                      className="flex items-center gap-3 px-4 py-2.5 bg-white/95 border border-red-200/80 rounded-xl shadow-sm min-w-[270px]"
                    >
                      <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="text-left min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-800 truncate">{item.from}</span>
                          <span className="text-[9px] font-mono text-emerald-600 font-semibold flex items-center gap-1 shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            {item.ms}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-[10px] text-slate-400 font-mono truncate">{item.box}</span>
                          <span className="text-[10px] font-mono font-bold text-red-600 bg-red-50 px-1.5 py-0.2 rounded">
                            {item.code}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Row 2: Moving Right */}
            <div className="animate-marquee-right gap-4">
              {[...Array(2)].map((_, loopIdx) => (
                <div key={`r2-${loopIdx}`} className="flex items-center gap-4 pr-4">
                  {[
                    { from: "Outlook Live Sync", code: "918204", box: "inbox@inlooklive.com", ms: "29ms" },
                    { from: "Apple ID Team", code: "294810", box: "alex@inlooklive.com", ms: "41ms" },
                    { from: "Amazon Login", code: "482910", box: "shop@inlooklive.com", ms: "17ms" },
                    { from: "Cloudflare Access", code: "739102", box: "admin@inlooklive.com", ms: "25ms" },
                    { from: "PayPal Notice", code: "158392", box: "billing@inlooklive.com", ms: "33ms" },
                  ].map((item, idx) => (
                    <div
                      key={`r2-${loopIdx}-${idx}`}
                      className="flex items-center gap-3 px-4 py-2.5 bg-white/95 border border-red-200/80 rounded-xl shadow-sm min-w-[270px]"
                    >
                      <div className="w-8 h-8 rounded-lg bg-red-600 flex items-center justify-center text-white shrink-0">
                        <Zap className="w-4 h-4" />
                      </div>
                      <div className="text-left min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-800 truncate">{item.from}</span>
                          <span className="text-[9px] font-mono text-red-600 font-semibold shrink-0">INCOMING</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-[10px] text-slate-400 font-mono truncate">{item.box}</span>
                          <span className="text-[10px] font-mono font-bold text-red-600 bg-red-50 px-1.5 py-0.2 rounded">
                            {item.code}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* Row 3: Moving Left Slow */}
            <div className="animate-marquee-left-slow gap-4">
              {[...Array(2)].map((_, loopIdx) => (
                <div key={`r3-${loopIdx}`} className="flex items-center gap-4 pr-4">
                  {[
                    { from: "Microsoft Account", code: "662901", box: "live@inlooklive.com", ms: "21ms" },
                    { from: "Telegram Code", code: "88412", box: "tg@inlooklive.com", ms: "16ms" },
                    { from: "Vercel Auth", code: "305918", box: "build@inlooklive.com", ms: "28ms" },
                    { from: "Binance Verify", code: "719402", box: "sec@inlooklive.com", ms: "34ms" },
                    { from: "Hostinger Alert", code: "550192", box: "dns@inlooklive.com", ms: "20ms" },
                  ].map((item, idx) => (
                    <div
                      key={`r3-${loopIdx}-${idx}`}
                      className="flex items-center gap-3 px-4 py-2.5 bg-white/95 border border-red-200/80 rounded-xl shadow-sm min-w-[270px]"
                    >
                      <div className="w-8 h-8 rounded-lg bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0">
                        <KeyRound className="w-4 h-4" />
                      </div>
                      <div className="text-left min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-800 truncate">{item.from}</span>
                          <span className="text-[9px] font-mono text-emerald-600 font-semibold shrink-0">{item.ms}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <span className="text-[10px] text-slate-400 font-mono truncate">{item.box}</span>
                          <span className="text-[10px] font-mono font-bold text-red-600 bg-red-50 px-1.5 py-0.2 rounded">
                            {item.code}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Soft White Readability Radial Glow Behind Hero Text */}
        <div
          aria-hidden="true"
          className="absolute top-2 left-1/2 -translate-x-1/2 w-[92%] max-w-3xl h-[330px] bg-white/85 backdrop-blur-[2px] rounded-3xl shadow-[0_0_60px_30px_rgba(255,255,255,0.92)] pointer-events-none"
        />

        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-6">
          {/* Pill Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 bg-red-50 border border-red-200/80 rounded-full text-xs font-semibold text-red-700 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
            <span>Live Mail Stream Active &bull; Sub-100ms OTP Engine</span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-slate-900 tracking-tight leading-[1.15]">
            Ultra-Fast, Private Webmail <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-red-600 to-rose-600 bg-clip-text text-transparent">
              Built for Security &amp; Automation
            </span>
          </h1>

          {/* Subtitle */}
          <p className="max-w-2xl mx-auto text-sm sm:text-base text-slate-600 leading-relaxed">
            Permanent private inboxes on <strong>@inlooklive.com</strong> with instant verification code extraction, clean Outlook-inspired ergonomics, zero ad profiling, and developer REST APIs.
          </p>

          {/* Hero CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {currentUser ? (
              <>
                <Link
                  href="/mail"
                  className="px-6 py-3.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-red-500/25 flex items-center gap-2"
                >
                  <Inbox className="w-4 h-4" />
                  <span>Open Webmail Inbox</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <button
                  onClick={handleSignOut}
                  className="px-6 py-3.5 bg-white hover:bg-slate-50 text-slate-700 hover:text-red-600 font-bold text-xs sm:text-sm rounded-xl transition-all border border-slate-300/80 shadow-xs flex items-center gap-2 cursor-pointer"
                >
                  <span>Sign Out / Switch Account</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/signup"
                  className="px-6 py-3.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold text-xs sm:text-sm rounded-xl transition-all shadow-lg shadow-red-500/25 flex items-center gap-2"
                >
                  <span>Create Free Inlook Account</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <Link
                  href="/mail"
                  className="px-6 py-3.5 bg-white hover:bg-red-50 text-slate-800 font-bold text-xs sm:text-sm rounded-xl transition-all border border-red-200 shadow-xs flex items-center gap-2"
                >
                  <Zap className="w-4 h-4 text-red-600 fill-red-600" />
                  <span>Open Live Webmail</span>
                </Link>
              </>
            )}
          </div>

          {/* Trust Metrics Bar */}
          <div className="pt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-slate-500">
            <div className="flex items-center gap-1.5 font-medium">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Sub-100ms OTP Extractor</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>End-to-End TLS 1.3</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <Lock className="w-4 h-4 text-red-600" />
              <span>0 Ads &bull; No Tracking</span>
            </div>
            <div className="flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-rose-600" />
              <span>100% MySQL Persistent</span>
            </div>
          </div>
        </div>

        {/* 4. Live Interactive Hero UI Mockup */}
        <div className="relative z-10 max-w-5xl mx-auto mt-12 bg-white rounded-2xl border border-slate-200/90 shadow-2xl overflow-hidden">
          {/* Top Window Bar */}
          <div className="h-[44px] bg-gradient-to-r from-red-600 to-rose-600 text-white flex items-center justify-between px-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span className="font-mono text-[11px] ml-2 text-white/90 font-medium">inlooklive.com &mdash; Live Webmail Preview</span>
            </div>
            <span className="text-[10px] bg-white/20 px-2 py-0.5 rounded font-mono">official@inlooklive.com</span>
          </div>

          {/* Interactive Mock Body */}
          <div className="grid grid-cols-1 md:grid-cols-12 min-h-[340px]">
            {/* Sidebar Mock */}
            <div className="hidden md:block md:col-span-3 bg-slate-50/70 border-r border-slate-200 p-4 space-y-3 text-xs">
              <div className="w-full h-8 bg-red-600 text-white rounded-lg flex items-center justify-center font-bold text-[11px] gap-1.5 shadow-xs">
                <span>+ New mail</span>
              </div>
              <div className="space-y-1 font-semibold text-slate-700 pt-1">
                <div className="px-2.5 py-1.5 bg-red-100/70 text-red-700 rounded-md flex justify-between items-center text-[11px]">
                  <span className="flex items-center gap-2"><Inbox className="w-3.5 h-3.5" /> Inbox</span>
                  <span className="bg-red-600 text-white text-[9px] px-1.5 py-0.2 rounded-full font-bold">2</span>
                </div>
                <div className="px-2.5 py-1.5 text-slate-500 flex items-center gap-2 text-[11px]">
                  <span>Sent Items</span>
                </div>
                <div className="px-2.5 py-1.5 text-slate-500 flex items-center gap-2 text-[11px]">
                  <span>Archive</span>
                </div>
              </div>
            </div>

            {/* List Mock */}
            <div className="md:col-span-4 border-r border-slate-200 p-3 space-y-2 text-xs bg-white">
              <div className="flex justify-between text-[11px] font-bold text-slate-700 pb-2 border-b border-slate-100">
                <span className="text-red-600 border-b-2 border-red-600 pb-1">Focused (2)</span>
                <span className="text-slate-400">Other</span>
              </div>

              <div className="p-2.5 bg-red-50/70 rounded-lg border border-red-200/80 cursor-pointer">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-900 text-[11px]">Microsoft Account Team</span>
                  <span className="text-[10px] text-red-600 font-semibold">10:45 PM</span>
                </div>
                <div className="text-[11px] text-slate-700 font-semibold truncate mt-0.5">
                  Security code: 849201 for Microsoft services
                </div>
                <div className="mt-1.5 inline-flex items-center gap-1 bg-red-600 text-white text-[9px] font-mono px-2 py-0.5 rounded font-bold">
                  <KeyRound className="w-2.5 h-2.5" />
                  <span>OTP: 849201</span>
                </div>
              </div>

              <div className="p-2.5 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer text-slate-500">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-slate-800 text-[11px]">Discord Security</span>
                  <span className="text-[10px] text-slate-400">10:09 PM</span>
                </div>
                <div className="text-[11px] truncate mt-0.5">Verify login from new browser location</div>
              </div>
            </div>

            {/* Reading Pane Mock */}
            <div className="md:col-span-5 p-5 space-y-4 bg-slate-50/30">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Security code: 849201 for Microsoft services</h3>
                <span className="text-[10px] text-emerald-600 font-semibold inline-flex items-center gap-1 mt-0.5">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Verified Sender (SPF / DKIM Pass)</span>
                </span>
              </div>

              {/* Live Interactive OTP Callout */}
              <div className="bg-gradient-to-r from-red-50 to-rose-50 border border-red-200 rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Auto-Extracted Verification Code</span>
                  </span>
                  <button
                    onClick={handleCopyDemoOtp}
                    className="flex items-center gap-1 px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-all"
                  >
                    {copiedDemoOtp ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-300" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Code</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="text-3xl font-extrabold font-mono text-red-600 tracking-wider">
                  849201
                </div>
                <p className="text-[10px] text-slate-500">
                  Ready to paste into your sign-in verification prompt.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Six Core Feature Pillars */}
      <section id="features" className="py-20 bg-white border-y border-slate-200/80 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-3 max-w-2xl mx-auto">
            <span className="text-xs font-mono uppercase tracking-widest text-red-600 font-bold">Why InlookLive?</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Engineered for Speed, Privacy &amp; Daily Reliability
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Everything modern power users and developers need from a private email system.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="p-6 rounded-2xl border border-slate-200 hover:border-red-400/60 bg-slate-50/50 hover:bg-white transition-all shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-red-100/70 text-red-600 flex items-center justify-center">
                <Inbox className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Permanent Private Webmail</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Not a disposable temp inbox. Your account and correspondence are permanently saved in our MySQL database until you delete them.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-2xl border border-slate-200 hover:border-red-400/60 bg-slate-50/50 hover:bg-white transition-all shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100/70 text-rose-600 flex items-center justify-center">
                <KeyRound className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Sub-100ms OTP Sentinel</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Never search through long emails for a code. Our algorithmic parser isolates verification tokens and gives you 1-click clipboard copy.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-2xl border border-slate-200 hover:border-red-400/60 bg-slate-50/50 hover:bg-white transition-all shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100/70 text-emerald-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Zero Ad Profiling</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Unlike big commercial email providers, we never read your messages to serve targeted ads. Your communication remains 100% private.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-6 rounded-2xl border border-slate-200 hover:border-red-400/60 bg-slate-50/50 hover:bg-white transition-all shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100/70 text-amber-600 flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Multi-Inbox Switcher</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Seamlessly generate custom handles or alternate inboxes under @inlooklive.com and switch between them in one authenticated session.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-6 rounded-2xl border border-slate-200 hover:border-red-400/60 bg-slate-50/50 hover:bg-white transition-all shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-purple-100/70 text-purple-600 flex items-center justify-center">
                <Code className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Developer REST API</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Integrate automated QA tests, Discord bots, and verification webhooks with our structured JSON endpoints and Python / cURL SDKs.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-6 rounded-2xl border border-slate-200 hover:border-red-400/60 bg-slate-50/50 hover:bg-white transition-all shadow-xs space-y-3">
              <div className="w-10 h-10 rounded-xl bg-rose-100/70 text-rose-600 flex items-center justify-center">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-base">Hardened Security Rails</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Enforced TLS 1.3 transit encryption, cryptographic DKIM/SPF verification, and role-gated master security gates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Comparison Table: InlookLive vs Others */}
      <section id="comparison" className="py-20 px-6 sm:px-10 bg-[#ffffff]">
        <div className="max-w-4xl mx-auto space-y-10">
          <div className="text-center space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-red-600 font-bold">Side-By-Side Comparison</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              Why Users Choose InlookLive
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              How InlookLive outclasses legacy email and temporary inbox generators.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono">
                  <tr>
                    <th className="p-4 font-semibold">Platform Capability</th>
                    <th className="p-4 font-bold text-red-600 bg-red-50/60">InlookLive.com</th>
                    <th className="p-4 font-semibold">Gmail / Outlook</th>
                    <th className="p-4 font-semibold">Disposable Temp Mail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-4 font-semibold text-slate-800">Permanent Account &amp; Storage</td>
                    <td className="p-4 text-emerald-600 font-bold bg-red-50/20">Yes (MySQL)</td>
                    <td className="p-4 text-emerald-600 font-bold">Yes</td>
                    <td className="p-4 text-rose-500 font-bold">No (Wipes in 10m)</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-800">Sub-100ms Automatic OTP Extraction</td>
                    <td className="p-4 text-emerald-600 font-bold bg-red-50/20">Yes (1-Click Copy)</td>
                    <td className="p-4 text-rose-500">No (Manual search)</td>
                    <td className="p-4 text-amber-500">Sometimes (Slow)</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-800">Phone Number Verification Required</td>
                    <td className="p-4 text-emerald-600 font-bold bg-red-50/20">No (Instant Signup)</td>
                    <td className="p-4 text-rose-500 font-bold">Yes (Mandatory)</td>
                    <td className="p-4 text-emerald-600">No</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-800">Ad Profiling &amp; Marketing Tracking</td>
                    <td className="p-4 text-emerald-600 font-bold bg-red-50/20">Zero Ads / 0 Tracking</td>
                    <td className="p-4 text-rose-500">Heavily Tracked</td>
                    <td className="p-4 text-rose-500">Invasive Ads</td>
                  </tr>
                  <tr>
                    <td className="p-4 font-semibold text-slate-800">Developer REST API &amp; Bot Access</td>
                    <td className="p-4 text-emerald-600 font-bold bg-red-50/20">Native JSON API</td>
                    <td className="p-4 text-slate-500">Complex OAuth</td>
                    <td className="p-4 text-slate-500">Unreliable / Blocked</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 7. FAQ Section */}
      <section id="faq" className="py-20 bg-white border-t border-slate-200/80 px-6 sm:px-10">
        <div className="max-w-3xl mx-auto space-y-10">
          <div className="text-center space-y-3">
            <span className="text-xs font-mono uppercase tracking-widest text-red-600 font-bold">Answers &amp; Help</span>
            <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Frequently Asked Questions</h2>
            <p className="text-xs sm:text-sm text-slate-500">Got questions? We have clear answers.</p>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div
                  key={idx}
                  className="border border-slate-200 rounded-xl overflow-hidden transition-colors"
                >
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between p-4 text-left font-semibold text-xs sm:text-sm text-slate-800 hover:bg-slate-50 transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pt-1 text-xs text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/40">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Call to Action Banner */}
      <section className="py-16 px-6 sm:px-10 bg-gradient-to-r from-red-600 via-rose-600 to-red-700 text-white text-center">
        <div className="max-w-3xl mx-auto space-y-5">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {currentUser
              ? "Your InlookLive inbox is active & waiting."
              : "Ready to upgrade your webmail experience?"}
          </h2>
          <p className="text-sm text-red-100 max-w-xl mx-auto">
            {currentUser
              ? `You are currently authenticated as ${currentUser.email}. Launch your webmail client to check incoming messages and verification codes.`
              : "Get your private @inlooklive.com address in less than 30 seconds. No credit card, no phone number verification required."}
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            {currentUser ? (
              <>
                <Link
                  href="/mail"
                  className="px-6 py-3 bg-white hover:bg-slate-100 text-red-700 font-bold text-xs rounded-xl shadow-lg transition-all flex items-center gap-2"
                >
                  <Inbox className="w-4 h-4" />
                  <span>Launch Webmail Inbox &rarr;</span>
                </Link>
                <button
                  onClick={handleSignOut}
                  className="px-6 py-3 bg-red-800/80 hover:bg-red-800 text-white font-bold text-xs rounded-xl border border-white/20 transition-all cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/signup"
                  className="px-6 py-3 bg-white hover:bg-slate-100 text-red-700 font-bold text-xs rounded-xl shadow-lg transition-all"
                >
                  Create Free Account &rarr;
                </Link>
                <Link
                  href="/mail"
                  className="px-6 py-3 bg-red-800/80 hover:bg-red-800 text-white font-bold text-xs rounded-xl border border-white/20 transition-all"
                >
                  Open Webmail Inbox
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* 9. Full Footer */}
      <footer className="bg-slate-900 text-slate-400 text-xs py-12 px-6 sm:px-10 border-t border-slate-800">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Brand Col */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-red-600 flex items-center justify-center text-white font-bold">
                <Mail className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-white">InlookLive.com</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Permanent private webmail, sub-100ms OTP verification extraction, and developer automation.
            </p>
            <div className="text-[10px] text-slate-500 font-mono">
              Enterprise Private Webmail &bull; Sentinel OTP Engine
            </div>
          </div>

          {/* Product Col */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-[11px] uppercase tracking-wider">Product</h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><Link href="/mail" className="hover:text-white">Webmail Client</Link></li>
              <li><Link href="/otp-tool" className="hover:text-white text-red-400 font-semibold">Auto OTP Tool (No Login)</Link></li>
              {currentUser ? (
                <>
                  <li><Link href="/mail" className="hover:text-white font-semibold text-red-400">Active: {currentUser.email}</Link></li>
                  <li><button onClick={handleSignOut} className="hover:text-red-400 text-left cursor-pointer">Sign Out</button></li>
                </>
              ) : (
                <>
                  <li><Link href="/signup" className="hover:text-white">Create Account</Link></li>
                  <li><Link href="/login" className="hover:text-white">Sign In</Link></li>
                </>
              )}
              <li><a href="#features" className="hover:text-white">Features Overview</a></li>
            </ul>
          </div>

          {/* Developers & Security Col */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-[11px] uppercase tracking-wider">Developers &amp; Trust</h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><Link href="/api-docs" className="hover:text-white">REST API Documentation</Link></li>
              <li><Link href="/security" className="hover:text-white">Security Architecture</Link></li>
              <li><Link href="/status" className="hover:text-white">Live System Status</Link></li>
            </ul>
          </div>

          {/* Legal Col */}
          <div className="space-y-2">
            <h4 className="font-bold text-white text-[11px] uppercase tracking-wider">Legal &amp; Compliance</h4>
            <ul className="space-y-1.5 text-[11px]">
              <li><Link href="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white">Terms of Service</Link></li>
              <li><span className="text-slate-500">TLS 1.3 / SPF / DKIM Compliant</span></li>
            </ul>
          </div>
        </div>

        <div className="max-w-6xl mx-auto pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
          <div>&copy; 2026 InlookLive.com Enterprise. All rights reserved.</div>
          <div>Protected by Sentinel Mail Security</div>
        </div>
      </footer>
    </div>
  );
}
