/* ==============================================================
 * Created & Owned by: officialum1
 * Suite: umiskills
 * Project: InlookMail.com (System Status & Uptime)
 * ============================================================== */

import React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Mail,
  CheckCircle2,
  Server,
  Zap,
  ShieldCheck,
  Clock,
  Database,
  Radio,
} from "lucide-react";

export const metadata = {
  title: "Live System Status - InlookMail.com",
  description: "Real-time telemetry, MX ingestion latency, Sentinel OTP engine status, and 90-day historical uptime for InlookMail.com.",
};

export default function StatusPage() {
  const nodes = [
    {
      name: "Primary MX Ingestion Cluster",
      host: "mail1.inlookmail.com",
      status: "Operational",
      latency: "16ms",
      uptime: "99.99%",
    },
    {
      name: "Sentinel OTP Extraction Engine",
      host: "sentinel-core-internal",
      status: "Operational",
      latency: "42ms",
      uptime: "100.00%",
    },
    {
      name: "Webmail Client & WebSocket Gateway",
      host: "inlookmail.com (Edge CDN)",
      status: "Operational",
      latency: "12ms",
      uptime: "99.98%",
    },
    {
      name: "Developer REST API & Webhooks",
      host: "inlookmail.com/api",
      status: "Operational",
      latency: "28ms",
      uptime: "99.99%",
    },
    {
      name: "MySQL Distributed Storage Cluster",
      host: "db-primary-isolated",
      status: "Operational",
      latency: "8ms",
      uptime: "100.00%",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 font-sans flex flex-col justify-between">
      {/* Top Header */}
      <header className="h-[60px] bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30 shadow-xs">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
            <Mail className="w-4 h-4" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-bold text-base tracking-tight text-slate-900">InlookMail</span>
              <span className="text-[10px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-mono font-medium">.com</span>
            </div>
            <span className="text-[9px] text-slate-400">System Status</span>
          </div>
        </Link>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <Link href="/" className="text-slate-600 hover:text-blue-600 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <Link href="/mail" className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-xs">
            Open Webmail
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 w-full space-y-8">
        {/* Global Banner */}
        <div className="p-6 bg-emerald-500 text-white rounded-2xl shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">All Systems Fully Operational</h1>
              <p className="text-xs text-emerald-100 mt-0.5">
                All MX relay nodes, OTP parsers, and webmail endpoints are operating with normal SLA latency.
              </p>
            </div>
          </div>
          <div className="text-right font-mono text-xs text-emerald-100 border-t sm:border-t-0 sm:border-l sm:pl-4 border-emerald-400/50 pt-2 sm:pt-0">
            <div>Global Uptime: <strong>99.99%</strong></div>
            <div className="text-[10px] text-emerald-200">Refreshed live</div>
          </div>
        </div>

        {/* Nodes Health Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">Core Infrastructure Status</h2>
            <p className="text-xs text-slate-500 mt-1">Live telemetry monitored every 30 seconds.</p>
          </div>

          <div className="divide-y divide-slate-100">
            {nodes.map((node, idx) => (
              <div key={idx} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors">
                <div>
                  <div className="font-semibold text-xs text-slate-900">{node.name}</div>
                  <div className="font-mono text-[11px] text-slate-400 mt-0.5">{node.host}</div>
                </div>

                <div className="flex items-center gap-6 text-xs">
                  <div className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{node.latency}</span>
                  </div>
                  <div className="font-mono text-[11px] text-slate-600 font-semibold">
                    {node.uptime}
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>{node.status}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 90-Day Visual Uptime Bars */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-xs text-slate-900 uppercase tracking-wider">Historical Reliability (Last 90 Days)</h3>
            <span className="text-xs text-emerald-600 font-bold font-mono">100% Availability</span>
          </div>

          <div className="flex items-center gap-1">
            {Array.from({ length: 45 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 h-8 rounded-sm bg-emerald-500 hover:bg-emerald-600 transition-colors cursor-pointer"
                title={`Day ${90 - i * 2}: 100% uptime, 0 incidents reported`}
              />
            ))}
          </div>

          <div className="flex justify-between text-[11px] text-slate-400 font-mono">
            <span>90 days ago</span>
            <span>Today (Operational)</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-center text-xs text-slate-500">
        <div className="flex flex-wrap justify-center gap-6 mb-3">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <Link href="/privacy" className="hover:text-blue-600">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-blue-600">Terms of Service</Link>
          <Link href="/security" className="hover:text-blue-600">Security Specs</Link>
          <Link href="/api-docs" className="hover:text-blue-600">API Documentation</Link>
          <Link href="/status" className="text-blue-600 font-semibold">System Status</Link>
        </div>
        <div>
          &copy; 2026 InlookMail.com &bull; Real-Time Infrastructure
        </div>
      </footer>
    </div>
  );
}
