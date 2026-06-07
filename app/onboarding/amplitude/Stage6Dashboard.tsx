"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Monitor, Users, AlertTriangle, Clock, ChevronRight, Check, X, ShieldCheck, Download, FileText, Calendar, LogOut, User } from "lucide-react";
import type { ReportType as RPT } from "@/lib/report-pdf";

interface Stage6Props {
  title: string;
  industry: string;
  orgName?: string;
  userEmail?: string;
  assetCount?: number;
  assets?: string[];
  caseId?: string;
}

function getInitials(title: string): string {
  if (!title) return "SO";
  const words = title.trim().split(/\s+/);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return title.slice(0, 2).toUpperCase();
}

// ── Static data ───────────────────────────────────────────────────────────────

const INCIDENTS = [
  {
    severity: "CRITICAL", status: "Investigating", time: "8 min ago",
    name: "Ransomware Containment — DESKTOP-SRV03",
    mitre: ["T1566", "T1059", "T1021", "T1071", "T1537"],
    desc: "Lateral movement confirmed",
  },
  {
    severity: "HIGH", status: "Triaged", time: "55 min ago",
    name: "Credential Theft Campaign — Brute Force",
    mitre: ["T1021"],
    desc: "Valid Accounts · Entra ID · 3 accounts compromised",
  },
  {
    severity: "MEDIUM", status: "Contained", time: "4 hr ago",
    name: "C2 Beacon Activity — Outbound 185.x.x.x",
    mitre: ["T1071", "T1537"],
    desc: "Data Staging",
  },
  {
    severity: "LOW", status: "New", time: "Just now",
    name: "Shadow IT — 12 Unauthorized SaaS Applications",
    mitre: ["T1102"],
    desc: "Risk exposure $2.3M",
  },
];

const FUNNEL_ROWS = [
  { label: "Raw Events",          value: "12,847", pct: "100%",  hi: false },
  { label: "Correlated",          value: "1,247",  pct: "9.7%",  hi: false },
  { label: "AI Validated",        value: "64",     pct: "0.5%",  hi: false },
  { label: "Escalated",           value: "10",     pct: "0.08%", hi: false },
  { label: "✓ Confirmed Threats", value: "7",      pct: "0.05%", hi: true  },
];

const MITRE_TIMELINE = [
  { phase: "Initial Access",       tech: "T1566", detail: "Phishing",           dot: "#4b5563", critical: false, blocked: false },
  { phase: "Execution",            tech: "T1059", detail: "Command & Scripting", dot: "#4b5563", critical: false, blocked: false },
  { phase: "Lateral Movement",     tech: "T1021", detail: "Remote Services",     dot: "#E24B4A", critical: true,  blocked: false },
  { phase: "C2 Beacon",            tech: "T1071", detail: "App Layer Protocol",  dot: "#4b5563", critical: false, blocked: false },
  { phase: "Exfiltration Blocked", tech: "T1537", detail: "",                    dot: "#1D9E75", critical: false, blocked: true  },
];

const THREAT_BARS = [
  { label: "Credential Theft", pct: 94, color: "#E24B4A" },
  { label: "C2 Beaconing",     pct: 89, color: "#f97316" },
  { label: "Data Staging",     pct: 76, color: "#fbbf24" },
];

const ACTIVE_AGENTS = [
  { name: "Discover",    stat: "328 assets"  },
  { name: "Detect",      stat: "412 rules"   },
  { name: "Investigate", stat: "9 artifacts" },
  { name: "Respond",     stat: "5 actions"   },
];

const TERMINAL_LINES = [
  { time: "00:04:12", level: "CONNECTED", text: "CrowdStrike Falcon — 128 endpoints"               },
  { time: "00:04:13", level: "CONNECTED", text: "Microsoft Sentinel — 84 endpoints"                },
  { time: "00:04:14", level: "CONNECTED", text: "AWS SecurityHub — 47 assets"                      },
  { time: "00:04:14", level: "CONNECTED", text: "Entra ID — 847 identities"                        },
  { time: "00:04:15", level: "SCANNING",  text: "Azure Defender — 23 cloud assets"                 },
  { time: "00:04:16", level: "WARNING",   text: "Shadow IT — 12 unauthorized SaaS apps detected"   },
  { time: "00:04:17", level: "STALE",     text: "Identity — 4 stale accounts flagged"              },
  { time: "00:04:18", level: "COMPLETE",  text: "DiscoverAgent — 328 assets indexed, coverage 94%" },
];

const ASSET_GROUPS = [
  { label: "Endpoint / Security", tools: "CrowdStrike, Sentinel, Carbon Black", count: "32 sources" },
  { label: "Infrastructure",      tools: "Switches, Routers, Firewalls, Servers", count: "18 sources" },
  { label: "Cloud",               tools: "AWS · Azure · GCP",                    count: "47 assets"  },
];

const CVE_LIST = [
  { cve: "CVE-2024-1234", type: "RCE",             host: "DESKTOP-SRV03", badge: "CRITICAL", color: "#E24B4A", bg: "#2d1212", status: "Patched" },
  { cve: "CVE-2024-0892", type: "Priv Escalation", host: "7 hosts",       badge: "HIGH",     color: "#BA7517", bg: "#2a1d0a", status: ""        },
  { cve: "CVE-2023-4567", type: "Info Disclosure",  host: "14 hosts",      badge: "MEDIUM",   color: "#378ADD", bg: "#0e1e30", status: ""        },
];

const CONTAINMENT_ACTIONS = [
  "DESKTOP-SRV03 isolated from network · auto",
  "Outbound 185.x.x.x blocked on firewall · auto",
  "3 compromised credentials reset · auto",
  "CVE-2024-1234 patch applied · auto",
  "Incident closed — playbook complete · auto",
];

const DETECTION_LAYERS_TABLE = [
  { label: "Endpoint", events: "2,847 events", rules: "84 rules"  },
  { label: "Cloud",    events: "1,247 events", rules: "62 rules"  },
  { label: "Identity", events: "847 events",   rules: "38 rules"  },
  { label: "Network",  events: "4,127 events", rules: "124 rules" },
  { label: "Email",    events: "3,779 events", rules: "104 rules" },
];

const THREAT_INTEL_FEEDS = [
  { name: "COGNNA TI",    status: "Live" },
  { name: "MITRE ATT&CK", status: "Live" },
  { name: "VirusTotal",   status: "Live" },
];

const THREAT_VECTORS = [
  { label: "Endpoint", color: "#3b82f6" },
  { label: "Cloud",    color: "#06b6d4" },
  { label: "Identity", color: "#a78bfa" },
  { label: "Network",  color: "#22c55e" },
  { label: "Email",    color: "#f97316" },
];

const SEV_STYLE: Record<string, { color: string; bg: string }> = {
  CRITICAL: { color: "#E24B4A", bg: "#2d1212" },
  HIGH:     { color: "#BA7517", bg: "#2a1d0a" },
  MEDIUM:   { color: "#378ADD", bg: "#0e1e30" },
  LOW:      { color: "#6b7280", bg: "#1a1f2e"  },
};

const STATUS_STYLE: Record<string, { color: string; bg: string }> = {
  Investigating: { color: "#f97316", bg: "#1c1007" },
  Triaged:       { color: "#fbbf24", bg: "#1a1600" },
  Contained:     { color: "#1D9E75", bg: "#0a1f16" },
  New:           { color: "#378ADD", bg: "#0e1e30"  },
};

const LOG_COLOR: Record<string, string> = {
  CONNECTED: "#1D9E75",
  SCANNING:  "#06b6d4",
  WARNING:   "#f97316",
  STALE:     "#f97316",
  COMPLETE:  "#1D9E75",
};

// ── Compliance data ────────────────────────────────────────────────────────────

const CONTROLS = [
  { reg: "NCA",  id: "2.1",     name: "Asset Management",                                 category: "Asset Management",          source: "Endpoints Monitoring", score: 71, status: "Partial"   },
  { reg: "NCA",  id: "2.12",    name: "Cybersecurity Event Logs & Monitoring Management", category: "Event Logging & Monitoring", source: "Threat Detections",    score: 78, status: "Partial"   },
  { reg: "NCA",  id: "2.13",    name: "Cybersecurity Incident & Threat Management",       category: "Incident Management",        source: "Case Management",      score: 74, status: "Partial"   },
  { reg: "SAMA", id: "3.3.3",   name: "Asset Management",                                 category: "Asset Management",          source: "Endpoints Monitoring", score: 85, status: "Compliant" },
  { reg: "SAMA", id: "3.3.14",  name: "Cyber Security Event Management",                  category: "Event Logging & Monitoring", source: "Threat Detections",    score: 82, status: "Compliant" },
  { reg: "SAMA", id: "3.3.15",  name: "Cyber Security Incident Management",               category: "Incident Management",        source: "Case Management",      score: 79, status: "Partial"   },
  { reg: "SAMA", id: "3.3.16",  name: "Threat Management",                                category: "Threat Management",         source: "Threat Intelligence",  score: 80, status: "Compliant" },
  { reg: "CST",  id: "2.1/2.2", name: "Asset Management",                                 category: "Asset Management",          source: "Endpoints Monitoring", score: 65, status: "Partial"   },
  { reg: "CST",  id: "4.8",     name: "Logging & Monitoring",                             category: "Event Logging & Monitoring", source: "Threat Detections",    score: 70, status: "Partial"   },
  { reg: "CST",  id: "4.9",     name: "Incident Management",                              category: "Incident Management",        source: "Case Management",      score: 68, status: "Partial"   },
  { reg: "CST",  id: "4.10",    name: "Malware Handling",                                 category: "Threat Management",         source: "Threat Intelligence",  score: 66, status: "Partial"   },
];

const REG_COLOR: Record<string, string> = { NCA: "#3d8ef0", SAMA: "#9b7bff", CST: "#00c9e8" };

const COMPLIANCE_STATUS_STYLE: Record<string, { color: string; bg: string }> = {
  Compliant:       { color: "#1D9E75", bg: "rgba(29,158,117,0.14)"  },
  Partial:         { color: "#f97316", bg: "rgba(249,115,22,0.12)"  },
  "Non-Compliant": { color: "#E24B4A", bg: "rgba(226,75,74,0.12)"   },
};

const SOURCE_STYLE: Record<string, { color: string; bg: string }> = {
  "Endpoints Monitoring": { color: "#3b82f6", bg: "rgba(59,130,246,0.1)"  },
  "Threat Detections":    { color: "#f97316", bg: "rgba(249,115,22,0.1)"  },
  "Case Management":      { color: "#a78bfa", bg: "rgba(167,139,250,0.1)" },
  "Threat Intelligence":  { color: "#22d3ee", bg: "rgba(34,211,238,0.1)"  },
};

const RECENT_REPORTS = [
  { name: "Threat Intelligence Summary", date: "Dec 2024", regs: ["SAMA", "NCA"]  },
  { name: "Case Management Summary",      date: "Apr 2026", regs: ["All"]          },
  { name: "Endpoints Monitoring Summary", date: "Apr 2026", regs: ["NCA", "CST"]  },
  { name: "Threat Detections Summary",    date: "Apr 2026", regs: ["All"]          },
  { name: "Unified Monitoring Report",    date: "Jul 2025", regs: ["All"]          },
];

const DEADLINES = [
  { dot: "#E24B4A", reg: "NCA",  type: "Monthly Report",   due: "31 May 2026", days: "7 days",   dc: "#E24B4A", db: "rgba(226,75,74,0.12)"   },
  { dot: "#fbbf24", reg: "SAMA", type: "Quarterly Report", due: "30 Jun 2026", days: "37 days",  dc: "#f97316", db: "rgba(249,115,22,0.12)"  },
  { dot: "#3d8ef0", reg: "CST",  type: "Monthly Report",   due: "31 May 2026", days: "7 days",   dc: "#3d8ef0", db: "rgba(61,142,240,0.12)"  },
  { dot: "#1D9E75", reg: "SAMA", type: "Annual Report",    due: "31 Dec 2026", days: "221 days", dc: "#1D9E75", db: "rgba(29,158,117,0.12)"  },
];

// ── Shared micro-components ────────────────────────────────────────────────────

function PulsingDot({ color = "#1D9E75", size = 6 }: { color?: string; size?: number }) {
  return (
    <span style={{
      display: "inline-block", width: size, height: size, borderRadius: "50%",
      background: color, flexShrink: 0,
      animation: "agentPulse 1.4s ease-in-out infinite",
    }} />
  );
}

function SectionLabel({ title }: { title: string }) {
  return (
    <p style={{ fontSize: 10, fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
      {title}
    </p>
  );
}

function Divider() {
  return <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "14px 0" }} />;
}

// ── Tab 1: Threat Center ───────────────────────────────────────────────────────

function ThreatCenterMain({ selected, setSelected, incidents: incidentsProp }: { selected: number; setSelected: (i: number) => void; incidents?: typeof INCIDENTS }) {
  const incidents = incidentsProp ?? INCIDENTS;
  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: "#e5e7eb" }}>AI-Correlated Incidents</span>
          <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 10, background: "rgba(239,68,68,0.1)", color: "#f87171", border: "1px solid rgba(239,68,68,0.2)" }}>
            Showing 3 active
          </span>
        </div>
        <span style={{ fontSize: 10, color: "#374151", fontFamily: "monospace" }}>Case #IR-2024-0147</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 24 }}>
        {incidents.map((inc, i) => {
          const sev = SEV_STYLE[inc.severity] ?? SEV_STYLE.LOW;
          const sta = STATUS_STYLE[inc.status] ?? STATUS_STYLE.New;
          const isSel = selected === i;
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              onClick={() => setSelected(i)}
              style={{
                padding: "11px 13px", borderRadius: 9, cursor: "pointer",
                border: `1px solid ${isSel ? "rgba(59,130,246,0.45)" : "rgba(255,255,255,0.07)"}`,
                background: isSel ? "rgba(59,130,246,0.06)" : "rgba(255,255,255,0.015)",
                transition: "border-color 0.12s, background 0.12s",
              }}
              whileHover={!isSel ? { borderColor: "rgba(255,255,255,0.15)" } : {}}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 4, color: sev.color, background: sev.bg }}>{inc.severity}</span>
                <span style={{ fontSize: 9, fontWeight: 600, padding: "1px 6px", borderRadius: 4, color: sta.color, background: sta.bg }}>{inc.status}</span>
                <span style={{ fontSize: 9, color: "#4b5563", marginLeft: "auto" }}>{inc.time}</span>
              </div>
              <p style={{ fontSize: 12, fontWeight: 600, color: "#e5e7eb", marginBottom: 5 }}>{inc.name}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                {inc.mitre.map((t) => (
                  <span key={t} style={{ fontSize: 9, fontFamily: "monospace", color: "#818cf8", background: "rgba(99,102,241,0.1)", padding: "1px 5px", borderRadius: 3 }}>{t}</span>
                ))}
                <span style={{ fontSize: 10, color: "#6b7280", marginLeft: 2 }}>— {inc.desc}</span>
                <ChevronRight style={{ width: 13, height: 13, color: "#374151", marginLeft: "auto", flexShrink: 0 }} />
              </div>
            </motion.div>
          );
        })}
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <SectionLabel title="AI Noise Reduction Funnel" />
        <span style={{ fontSize: 10, color: "#1D9E75", fontWeight: 500, marginBottom: 10 }}>847 false positives prevented</span>
      </div>
      <div style={{ borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)", overflow: "hidden" }}>
        {FUNNEL_ROWS.map((row, i) => (
          <div key={i} style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "8px 12px",
            borderBottom: i < FUNNEL_ROWS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none",
            background: row.hi ? "rgba(29,158,117,0.06)" : "transparent",
          }}>
            <span style={{ fontSize: 11, color: row.hi ? "#1D9E75" : "#9ca3af" }}>{row.label}</span>
            <div style={{ display: "flex", gap: 20, alignItems: "center" }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: row.hi ? "#1D9E75" : "#e5e7eb" }}>{row.value}</span>
              <span style={{ fontSize: 10, color: "#374151", minWidth: 46, textAlign: "right" }}>{row.pct}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ThreatCenterSidebar() {
  return (
    <div>
      <p style={{ fontSize: 10, fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>
        Incident Response — Case #IR-2024-0147
      </p>
      <div style={{ padding: "12px 14px", borderRadius: 9, background: "rgba(29,158,117,0.08)", border: "1px solid rgba(29,158,117,0.25)", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <p style={{ fontSize: 9, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Resolved · MTTR</p>
          <p style={{ fontSize: 24, fontWeight: 700, color: "#1D9E75", lineHeight: 1 }}>4m 12s</p>
        </div>
        <span style={{ fontSize: 10, padding: "3px 8px", borderRadius: 20, fontWeight: 600, background: "rgba(29,158,117,0.15)", border: "1px solid rgba(29,158,117,0.35)", color: "#1D9E75" }}>
          ✓ Closed
        </span>
      </div>

      <SectionLabel title="MITRE Attack Timeline" />
      <div style={{ position: "relative", paddingLeft: 18, marginBottom: 14 }}>
        <div style={{ position: "absolute", left: 6, top: 4, bottom: 4, width: 1, background: "rgba(255,255,255,0.07)" }} />
        {MITRE_TIMELINE.map((item, i) => (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 11, position: "relative" }}>
            <div style={{ position: "absolute", left: -18, top: 3, width: 9, height: 9, borderRadius: "50%", background: item.dot, zIndex: 1 }} />
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: item.critical ? "#E24B4A" : item.blocked ? "#1D9E75" : "#d1d5db" }}>{item.phase}</span>
                <span style={{ fontSize: 9, fontFamily: "monospace", color: "#818cf8", background: "rgba(99,102,241,0.1)", padding: "1px 5px", borderRadius: 3 }}>{item.tech}</span>
              </div>
              {item.detail && <p style={{ fontSize: 10, color: "#6b7280" }}>{item.detail}</p>}
            </div>
          </div>
        ))}
      </div>

      <Divider />
      <SectionLabel title="Threat Score Analysis" />
      {THREAT_BARS.map((bar, i) => (
        <div key={bar.label} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 11, color: "#9ca3af" }}>{bar.label}</span>
            <span style={{ fontSize: 10, color: bar.color, fontWeight: 600 }}>{bar.pct}%</span>
          </div>
          <div style={{ height: 5, background: "#1f2937", borderRadius: 3, overflow: "hidden" }}>
            <motion.div
              style={{ height: "100%", background: bar.color, borderRadius: 3 }}
              initial={{ width: "0%" }}
              animate={{ width: `${bar.pct}%` }}
              transition={{ duration: 0.7, ease: "easeOut", delay: 0.15 + i * 0.1 }}
            />
          </div>
        </div>
      ))}

      <Divider />
      <SectionLabel title="MITRE ATT&CK Coverage" />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 14 }}>
        {["T1566", "T1059", "T1021", "T1071", "T1537"].map((t) => (
          <span key={t} style={{ fontSize: 10, fontFamily: "monospace", color: "#a78bfa", background: "rgba(167,139,250,0.1)", border: "1px solid rgba(167,139,250,0.25)", padding: "2px 8px", borderRadius: 4 }}>{t}</span>
        ))}
      </div>

      <Divider />
      <SectionLabel title="Active Agents" />
      {ACTIVE_AGENTS.map((agent) => (
        <div key={agent.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <PulsingDot />
          <span style={{ fontSize: 11, color: "#e5e7eb", flex: 1 }}>{agent.name}</span>
          <span style={{ fontSize: 10, color: "#6b7280", fontFamily: "monospace" }}>{agent.stat}</span>
        </div>
      ))}
    </div>
  );
}

// ── Tab 2: Assets Center ────────────────────────────────────────────────────────

function LogDiscoverMain() {
  const [vulnTab, setVulnTab] = React.useState<"software" | "vulnerability">("vulnerability");

  const overviewKpis = [
    { label: "Total",          value: "224", delta: "−4.5%", dColor: "#f97316", pts: "0,14 12,11 24,13 36,9 48,12 60,8 72,11 80,14" },
    { label: "Monitored",      value: "208", delta: "−3.9%", dColor: "#f97316", pts: "0,12 12,9 24,12 36,8 48,11 60,7 72,10 80,12"  },
    { label: "Unmonitored",    value: "16",  delta: "+9.5%", dColor: "#1D9E75", pts: "0,14 12,12 24,13 36,11 48,9 60,7 72,5 80,5"   },
    { label: "Recently added", value: "24",  delta: "−1.2%", dColor: "#f97316", pts: "0,8 12,11 24,9 36,12 48,10 60,13 72,11 80,13" },
  ];

  const assetRoles = [
    { label: "Web servers",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/></svg> },
    { label: "PC",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/><circle cx="12" cy="10" r="2" fill="#6b7280" stroke="none"/></svg> },
    { label: "Laptop",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6z"/><path d="M1 19h22"/></svg> },
    { label: "Database",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v6c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 11v6c0 1.66 4 3 9 3s9-1.34 9-3v-6"/></svg> },
    { label: "DNS Server",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c-2.5 2-4 5.4-4 9s1.5 7 4 9"/><path d="M12 3c2.5 2 4 5.4 4 9s-1.5 7-4 9"/></svg> },
    { label: "Load Balancer",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="4" cy="12" r="2"/><circle cx="20" cy="12" r="2"/><circle cx="12" cy="4" r="2"/><circle cx="12" cy="20" r="2"/><path d="M6 12h6M14 12h4M12 6v6M12 14v4"/></svg> },
    { label: "Gateway",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12,2 22,7 22,17 12,22 2,17 2,7"/></svg> },
    { label: "Camera IP",
      icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 8l-5 4 5 4V8z"/><rect x="2" y="6" width="14" height="12" rx="2"/></svg> },
  ];

  const realVulnRows = [
    {
      cve: "CVE-2017-7494",
      version: "2.10.0",
      severity: "Critical",
      desc: "Samba since version 3.5.0 and before 4.6.4, 4.5.10 and 4.4.14 is vulnerable to remote code execution vulnerability, allowing a malicious client to upload a shared library to a writable share, and",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2020-25717",
      version: "2.10.0",
      severity: "High",
      desc: "A flaw was found in the way Samba maps domain users to local users. An authenticated attacker could use this flaw to cause possible privilege escalation.",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2021-20254",
      version: "2.10.0",
      severity: "High",
      desc: "A flaw was found in samba. The Samba smbd file server must map Windows group identities (SIDs) into unix group ids (gids). The code that performs this had a flaw that could allow it to read data",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2017-12150",
      version: "2.10.0",
      severity: "High",
      desc: "It was found that samba before 4.4.16, 4.5.x before 4.5.14, and 4.6.x before 4.6.8 did not enforce \"SMB signing\" when certain configuration options were enabled. A remote attacker could",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2018-10858",
      version: "2.10.0",
      severity: "High",
      desc: "A heap-buffer overflow was found in the way samba clients processed extra long filename in a directory listing. A malicious samba server could use this flaw to cause arbitrary code execution on",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2017-12163",
      version: "2.10.0",
      severity: "High",
      desc: "An information leak flaw was found in the way SMB1 protocol was implemented by Samba before 4.4.16, 4.5.x before 4.5.14, and 4.6.x before 4.6.8. A malicious client could use this flaw",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2017-15275",
      version: "2.10.0",
      severity: "High",
      desc: "Samba before 4.7.3 might allow remote attackers to obtain sensitive information by leveraging failure of the server to clear allocated heap memory.",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2010-0728",
      version: "2.10.0",
      severity: "High",
      desc: "smbd in Samba 3.3.11, 3.4.6, and 3.5.0, when libcap support is enabled, runs with the CAP_DAC_OVERRIDE capability, which allows remote authenticated users to bypass intended",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2020-10745",
      version: "2.10.0",
      severity: "High",
      desc: "A flaw was found in all Samba versions before 4.10.17, before 4.11.11 and before 4.12.4 in the way it processed NetBios over TCP/IP. This flaw allows a remote attacker could to cause the",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2007-5398",
      version: "2.10.0",
      severity: "High",
      desc: "Stack-based buffer overflow in the reply_netbios_packet function in nmbd/nmbd_packets.c in nmbd in Samba 3.0.0 through 3.0.26a, when operating as a WINS",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2007-2444",
      version: "2.10.0",
      severity: "High",
      desc: "Logic error in the SID/Name translation functionality in smbd in Samba 3.0.23d through 3.0.25pre2 allows local users to gain temporary privileges and execute SMB/CIFS protocol",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2010-3069",
      version: "2.10.0",
      severity: "High",
      desc: "Stack-based buffer overflow in the (1) sid_parse and (2) dom_sid_parse functions in Samba before 3.5.5 allows remote attackers to cause a denial of service (crash) and possibly execute arbitrary",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2009-1886",
      version: "2.10.0",
      severity: "High",
      desc: "Multiple format string vulnerabilities in client/client.c in smbclient in Samba 3.2.0 through 3.2.12 might allow context-dependent attackers to execute arbitrary code via format string",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2016-2118",
      version: "2.10.0",
      severity: "High",
      desc: "The MS-SAMR and MS-LSAD protocol implementations in Samba 3.x and 4.x before 4.2.11, 4.3.x before 4.3.8, and 4.4.x before 4.4.2 mishandle DCERPC connections, which allows",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2007-4572",
      version: "2.10.0",
      severity: "High",
      desc: "Stack-based buffer overflow in nmbd in Samba 3.0.0 through 3.0.26a, when configured as a Primary or Backup Domain controller, allows remote attackers to execute arbitrary code via crafted GETDC mailslot requests.",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2008-1105",
      version: "2.10.0",
      severity: "High",
      desc: "Heap-based buffer overflow in the receive_smb_raw function in util/sock.c in Samba 3.0.0 through 3.0.29 allows remote attackers to execute arbitrary code via a crafted SMB",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2015-5252",
      version: "2.10.0",
      severity: "High",
      desc: "vfs.c in smbd in Samba 3.x and 4.x before 4.1.22, 4.2.x before 4.2.7, and 4.3.x before 4.3.3, when share names with certain substring relationships exist, allows remote attackers to bypass intended",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2015-5370",
      version: "2.10.0",
      severity: "High",
      desc: "Samba 3.x and 4.x before 4.2.11, 4.3.x before 4.3.8, and 4.4.x before 4.4.2 does not properly implement the DCE-RPC layer, which allows remote attackers to perform protocol-downgrade",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    },
    {
      cve: "CVE-2012-1182",
      version: "2.10.0",
      severity: "High",
      desc: "The RPC code generator in Samba 3.x before 3.4.16, 3.5.x before 3.5.14, and 3.6.x before 3.6.4 does not implement validation of an array length in a manner consistent with validation of array",
      host: "Cognna-PoC",
      time: "Jun 28, 2025, 04:58 AM"
    }
  ];

  const realSoftwareRows = [
    { name: "Samba", version: "2.10.0", vendor: "Samba Org", severity: "Critical", cves: 19, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" },
    { name: "Linux Kernel", version: "5.15.0", vendor: "Linux Foundation", severity: "High", cves: 3, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" },
    { name: "OpenSSH", version: "8.9p1", vendor: "OpenBSD", severity: "Low", cves: 1, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" },
    { name: "nginx", version: "1.18.0", vendor: "F5 NGINX", severity: "None", cves: 0, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" }
  ];

  const getSeverityStyle = (s: string): React.CSSProperties => {
    const m: Record<string, [string, string]> = {
      Critical: ["#f04a4a", "rgba(240,74,74,0.14)"],
      High:     ["#f87c3d", "rgba(248,124,61,0.14)"],
      Medium:   ["#f5c842", "rgba(245,200,66,0.14)"],
      Low:      ["#22d98a", "rgba(34,217,138,0.14)"],
      None:     ["#6b7280", "rgba(107,114,128,0.14)"],
    };
    const [col, bg] = m[s] ?? ["#9ca3af", "rgba(156,163,175,0.14)"];
    return {
      fontSize: 8,
      fontWeight: 700,
      padding: "2px 5px",
      borderRadius: 3,
      color: col,
      background: bg,
      whiteSpace: "nowrap",
      display: "inline-flex",
      alignItems: "center",
      gap: 3
    };
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

      {/* ── Assets overview ─────────────────────────────────────── */}
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: "#e5e7eb" }}>Assets overview</p>
          <span style={{ fontSize: 9, color: "#6b7280" }}>Since last session</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
          {overviewKpis.map((k) => (
            <div key={k.label} style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <p style={{ fontSize: 9, color: "#6b7280", marginBottom: 3 }}>{k.label}</p>
              <p style={{ fontSize: 20, fontWeight: 700, color: "#e5e7eb", lineHeight: 1, marginBottom: 5 }}>{k.value}</p>
              <svg width="100%" height="18" viewBox="0 0 80 18" preserveAspectRatio="none" style={{ display: "block", marginBottom: 3 }}>
                <polyline points={k.pts} fill="none" stroke={k.dColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <p style={{ fontSize: 9, color: k.dColor }}>{k.delta}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Assets by role ──────────────────────────────────────── */}
      <div style={{ borderRadius: 9, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", padding: "12px 14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <p style={{ fontSize: 11, fontWeight: 600, color: "#e5e7eb" }}>Assets by role</p>
          <span style={{ fontSize: 9, color: "#6b7280" }}>Since last session</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8 }}>
          {assetRoles.map((role) => (
            <div key={role.label} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 5, padding: "8px 4px" }}>
              {role.icon}
              <p style={{ fontSize: 9, color: "#6b7280", textAlign: "center", lineHeight: 1.3 }}>{role.label}</p>
              <p style={{ fontSize: 14, fontWeight: 700, color: "#e5e7eb" }}>224</p>
            </div>
          ))}
        </div>
        {/* Commented out per user request
        <div style={{ textAlign: "center", marginTop: 8, borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: 8 }}>
          <button style={{ fontSize: 10, color: "#6b7280", background: "none", border: "none", cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 3 }}>
            Show All
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M2 4l3 3 3-3" stroke="#6b7280" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </button>
        </div>
        */}
      </div>

      {/* ── Software & Vulnerability Management ─────────────────── */}
      <div style={{ borderRadius: 9, border: "1px solid rgba(255,255,255,0.06)", overflow: "hidden" }}>
        <div style={{ padding: "10px 14px 8px", background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>Software Discovery &amp; Vulnerability Management</p>
          <p style={{ fontSize: 9, color: "#6b7280", marginTop: 2 }}>Lorem ipsum dolor sit amet, consectetur adipiscing elit</p>
        </div>
        {/* Tabs */}
        <div style={{ display: "flex", borderBottom: "1px solid rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.18)", padding: "0 14px" }}>
          {(["Software", "Vulnerability"] as const).map((tab) => {
            const id = tab.toLowerCase() as "software" | "vulnerability";
            const active = vulnTab === id;
            return (
              <button key={tab} onClick={() => setVulnTab(id)}
                style={{ padding: "7px 12px", fontSize: 10, fontWeight: active ? 600 : 400, color: active ? "#fff" : "#6b7280", background: active ? "rgba(59,130,246,0.18)" : "none", border: "none", borderBottom: active ? "2px solid #3b82f6" : "2px solid transparent", cursor: "pointer", transition: "all 0.12s" }}>
                {tab}
              </button>
            );
          })}
        </div>
        {/* Dynamic list rendering */}
        <div style={{ padding: "10px 14px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <p style={{ fontSize: 10, fontWeight: 600, color: "#e5e7eb" }}>
              {vulnTab === "software" ? "Software list" : "Vulnerabilities list"}
            </p>
            {/* Commented out controls per user request
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 4, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 5, padding: "3px 8px" }}>
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none"><circle cx="5" cy="5" r="3.5" stroke="#6b7280" strokeWidth="1.2"/><path d="M8 8l2.5 2.5" stroke="#6b7280" strokeWidth="1.2" strokeLinecap="round"/></svg>
                <input placeholder="Search..." style={{ fontSize: 9, color: "#9ca3af", background: "none", border: "none", outline: "none", width: 70 }} />
              </div>
              <button style={{ fontSize: 9, padding: "4px 8px", borderRadius: 5, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", color: "#9ca3af", cursor: "pointer" }}>Export</button>
              <div style={{ display: "flex", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 5, overflow: "hidden" }}>
                <button style={{ width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(59,130,246,0.18)", border: "none", cursor: "pointer" }}>
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><rect x="1" y="1" width="3.5" height="3.5" rx="0.5" fill="#3b82f6"/><rect x="5.5" y="1" width="3.5" height="3.5" rx="0.5" fill="#3b82f6"/><rect x="1" y="5.5" width="3.5" height="3.5" rx="0.5" fill="#3b82f6"/><rect x="5.5" y="5.5" width="3.5" height="3.5" rx="0.5" fill="#3b82f6"/></svg>
                </button>
                <button style={{ width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", background: "none", border: "none", borderLeft: "1px solid rgba(255,255,255,0.08)", cursor: "pointer" }}>
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M1 2.5h8M1 5h8M1 7.5h8" stroke="#6b7280" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </button>
              </div>
            </div>
            */}
          </div>
          <div style={{ overflowX: "auto", maxHeight: 220, overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {vulnTab === "software" ? (
                    ["Software", "Version", "Vendor", "Severity", "CVE Count", "Host", "Discovery Time"].map((col) => (
                      <th key={col} style={{ padding: "5px 8px", textAlign: "left", fontSize: 8, color: "#4b5563", fontWeight: 600, whiteSpace: "nowrap", position: "sticky", top: 0, background: "#0d1420", zIndex: 1, borderBottom: "1px solid rgba(255,255,255,0.07)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{col}</th>
                    ))
                  ) : (
                    ["CVE ID", "Version", "Severity", "CVE Description", "Affected Host", "Discovery Time"].map((col) => (
                      <th key={col} style={{ padding: "5px 8px", textAlign: "left", fontSize: 8, color: "#4b5563", fontWeight: 600, whiteSpace: "nowrap", position: "sticky", top: 0, background: "#0d1420", zIndex: 1, borderBottom: "1px solid rgba(255,255,255,0.07)", textTransform: "uppercase", letterSpacing: "0.04em" }}>{col}</th>
                    ))
                  )}
                </tr>
              </thead>
              <tbody>
                {vulnTab === "software" ? (
                  realSoftwareRows.map((row, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#e5e7eb", fontWeight: 600, whiteSpace: "nowrap" }}>{row.name}</td>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#9ca3af", whiteSpace: "nowrap", fontFamily: "monospace" }}>{row.version}</td>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#6b7280", whiteSpace: "nowrap" }}>{row.vendor}</td>
                      <td style={{ padding: "5px 8px" }}>
                        <span style={getSeverityStyle(row.severity)}>
                          {row.severity !== "None" && "~ "}
                          {row.severity}
                        </span>
                      </td>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#9ca3af" }}>{row.cves}</td>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#6b7280" }}>{row.host}</td>
                      <td style={{ padding: "5px 8px", fontSize: 8, color: "#6b7280", whiteSpace: "nowrap", fontFamily: "monospace" }}>{row.time}</td>
                    </tr>
                  ))
                ) : (
                  realVulnRows.map((row, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)" }}>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#9ca3af", whiteSpace: "nowrap", fontFamily: "monospace" }}>{row.cve}</td>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#9ca3af", whiteSpace: "nowrap", fontFamily: "monospace" }}>{row.version}</td>
                      <td style={{ padding: "5px 8px" }}>
                        <span style={getSeverityStyle(row.severity)}>
                          {row.severity !== "None" && "~ "}
                          {row.severity}
                        </span>
                      </td>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#9ca3af", maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={row.desc}>{row.desc}</td>
                      <td style={{ padding: "5px 8px", fontSize: 9, color: "#6b7280" }}>{row.host}</td>
                      <td style={{ padding: "5px 8px", fontSize: 8, color: "#6b7280", whiteSpace: "nowrap", fontFamily: "monospace" }}>{row.time}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
}

function LogDiscoverSidebar({ cveList: cveListProp }: { cveList?: typeof CVE_LIST }) {
  const cveList = cveListProp ?? CVE_LIST;
  return (
    <div>
      <SectionLabel title="Top Vulnerabilities" />
      <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 18 }}>
        {cveList.map((cve) => (
          <div key={cve.cve} style={{ padding: "10px 12px", borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 4, color: cve.color, background: cve.bg }}>{cve.badge}</span>
              <span style={{ fontSize: 10, fontFamily: "monospace", color: "#6b7280" }}>{cve.cve}</span>
              {cve.status && <span style={{ fontSize: 9, color: "#1D9E75", marginLeft: "auto" }}>{cve.status}</span>}
            </div>
            <p style={{ fontSize: 11, color: "#e5e7eb", marginBottom: 2 }}>{cve.type}</p>
            <p style={{ fontSize: 10, color: "#6b7280" }}>{cve.host}</p>
          </div>
        ))}
      </div>

      <Divider />
      <SectionLabel title="User Identity" />
      {[
        { label: "Total Accounts", value: 847, pct: 100,  color: "#3b82f6" },
        { label: "Privileged",     value: 23,  pct: 2.7,  color: "#f97316" },
        { label: "Stale",          value: 4,   pct: 0.5,  color: "#E24B4A" },
      ].map((bar) => (
        <div key={bar.label} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 11, color: "#9ca3af" }}>{bar.label}</span>
            <span style={{ fontSize: 10, color: bar.color, fontWeight: 600 }}>{bar.value}</span>
          </div>
          <div style={{ height: 5, background: "#1f2937", borderRadius: 3, overflow: "hidden" }}>
            <motion.div
              style={{ height: "100%", background: bar.color, borderRadius: 3 }}
              initial={{ width: "0%" }}
              animate={{ width: `${bar.pct}%` }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Tab 3: Executive View ──────────────────────────────────────────────────────

function ExecutiveMain() {
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
        {[
          { label: "Events Processed",         value: "12,847", color: "#e5e7eb" },
          { label: "False Positives Prevented", value: "847",    color: "#1D9E75" },
          { label: "Threats Confirmed",         value: "7",      color: "#f97316" },
        ].map((m) => (
          <div key={m.label} style={{ padding: "12px 14px", borderRadius: 9, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <p style={{ fontSize: 9, color: "#6b7280", marginBottom: 4 }}>{m.label}</p>
            <p style={{ fontSize: 20, fontWeight: 700, color: m.color }}>{m.value}</p>
          </div>
        ))}
      </div>

      <div style={{ padding: "14px 16px", borderRadius: 9, marginBottom: 16, background: "rgba(29,158,117,0.08)", border: "1px solid rgba(29,158,117,0.25)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <p style={{ fontSize: 9, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 4 }}>Incident Resolved · MTTR</p>
          <p style={{ fontSize: 24, fontWeight: 700, color: "#1D9E75", lineHeight: 1 }}>4m 12s</p>
        </div>
        <div style={{ textAlign: "right" }}>
          <p style={{ fontSize: 10, color: "#4b5563", marginBottom: 6 }}>Target was &lt;5m</p>
          <span style={{ fontSize: 10, padding: "3px 8px", borderRadius: 20, fontWeight: 600, background: "rgba(29,158,117,0.15)", border: "1px solid rgba(29,158,117,0.35)", color: "#1D9E75" }}>✓ Target Met</span>
        </div>
      </div>

      <SectionLabel title="Containment Actions" />
      <div style={{ borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)", overflow: "hidden" }}>
        {CONTAINMENT_ACTIONS.map((action, i) => (
          <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }}
            style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", borderBottom: i < CONTAINMENT_ACTIONS.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
            <span style={{ color: "#1D9E75", fontSize: 12, flexShrink: 0 }}>✓</span>
            <span style={{ fontSize: 11, color: "#9ca3af" }}>{action}</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function ExecutiveSidebar() {
  return (
    <div>
      <div style={{ padding: "14px 16px", borderRadius: 9, marginBottom: 16, background: "rgba(59,130,246,0.06)", border: "1px solid rgba(59,130,246,0.2)" }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#3b82f6", marginBottom: 6 }}>Ransomware Containment v2.1</p>
        <p style={{ fontSize: 10, color: "#6b7280" }}>5 steps executed · 100% automated · 4m 12s MTTR</p>
      </div>

      <SectionLabel title="Auto-Tuning Stats" />
      {[
        { label: "Rules auto-tuned",     value: "23",  color: "#e5e7eb" },
        { label: "FP prevented",         value: "847", color: "#1D9E75" },
        { label: "Artifacts correlated", value: "9",   color: "#e5e7eb" },
        { label: "MITRE techniques",     value: "5",   color: "#e5e7eb" },
      ].map((stat) => (
        <div key={stat.label} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <span style={{ fontSize: 11, color: "#9ca3af" }}>{stat.label}</span>
          <span style={{ fontSize: 12, fontWeight: 600, color: stat.color }}>{stat.value}</span>
        </div>
      ))}
    </div>
  );
}

// ── Tab 4: Automation ──────────────────────────────────────────────────────────

function AutomationMain() {
  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        {[
          { label: "Events/sec",   value: "247"  },
          { label: "Rules Active", value: "412"  },
          { label: "Avg MTTD",     value: "8.2s" },
          { label: "Actions Run",  value: "5"    },
        ].map((m) => (
          <div key={m.label} style={{ padding: "12px 14px", borderRadius: 9, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
            <p style={{ fontSize: 9, color: "#6b7280", marginBottom: 4 }}>{m.label}</p>
            <p style={{ fontSize: 20, fontWeight: 700, color: "#e5e7eb" }}>{m.value}</p>
          </div>
        ))}
      </div>

      <SectionLabel title="Detection Layers" />
      <div style={{ borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)", overflow: "hidden" }}>
        {DETECTION_LAYERS_TABLE.map((layer, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderBottom: i < DETECTION_LAYERS_TABLE.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
            <PulsingDot />
            <span style={{ fontSize: 11, fontWeight: 600, color: "#e5e7eb", minWidth: 70 }}>{layer.label}</span>
            <span style={{ fontSize: 10, color: "#6b7280", flex: 1 }}>{layer.events}</span>
            <span style={{ fontSize: 10, color: "#1D9E75", fontFamily: "monospace" }}>{layer.rules}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AutomationSidebar() {
  return (
    <div>
      <SectionLabel title="Threat Intel Feeds" />
      <div style={{ marginBottom: 18 }}>
        {THREAT_INTEL_FEEDS.map((feed) => (
          <div key={feed.name} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
            <PulsingDot />
            <span style={{ fontSize: 11, color: "#e5e7eb", flex: 1 }}>{feed.name}</span>
            <span style={{ fontSize: 10, color: "#1D9E75" }}>{feed.status}</span>
          </div>
        ))}
      </div>

      <Divider />
      <SectionLabel title="Threat Vectors" />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
        {THREAT_VECTORS.map((v) => (
          <span key={v.label} style={{ fontSize: 10, fontWeight: 600, padding: "3px 10px", borderRadius: 20, border: `1px solid ${v.color}45`, background: `${v.color}18`, color: v.color }}>
            {v.label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ── Tab 5: Compliance Center ───────────────────────────────────────────────────

function ComplianceCenterMain() {
  const visibleControls = CONTROLS;

  return (
    <div>
      {/* KPI score card */}
      <div style={{ marginBottom: 14 }}>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{ padding: "12px 14px", borderRadius: 9, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}
        >
          <p style={{ fontSize: 9, color: "#6b7280", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>Compliance Gap</p>
          <p style={{ fontSize: 22, fontWeight: 700, color: "#f97316", lineHeight: 1 }}>26%</p>
        </motion.div>
      </div>

      {/* Overall compliance bar */}
      <div style={{ padding: "12px 14px", borderRadius: 9, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <span style={{ fontSize: 11, color: "#9ca3af" }}>Overall Compliance Score</span>
          <span style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>74%</span>
        </div>
        <div style={{ height: 6, background: "#1f2937", borderRadius: 3, overflow: "hidden", marginBottom: 6 }}>
          <motion.div
            style={{ height: "100%", background: "#f97316", borderRadius: 3 }}
            initial={{ width: "0%" }}
            animate={{ width: "74%" }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
        {/* <p style={{ fontSize: 9, color: "#4b5563" }}>Based on 11 mapped controls across NCA · SAMA · CST</p> */}
      </div>

      {/* Controls table — one row per control category */}
      {(() => {
        // Deduplicate by category: average scores across frameworks
        const categoryOrder: string[] = [];
        const byCategory: Record<string, typeof CONTROLS> = {};
        for (const ctrl of visibleControls) {
          if (!byCategory[ctrl.category]) {
            categoryOrder.push(ctrl.category);
            byCategory[ctrl.category] = [];
          }
          byCategory[ctrl.category].push(ctrl);
        }
        const deduped = categoryOrder.map((cat) => {
          const group = byCategory[cat];
          const avgScore = Math.round(group.reduce((s, c) => s + c.score, 0) / group.length);
          const status = avgScore >= 80 ? "Compliant" : "Partial";
          return { category: cat, source: group[0].source, score: avgScore, status };
        });
        return (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
              <SectionLabel title="Mapped Controls" />
              <span style={{ fontSize: 10, color: "#4b5563" }}>Showing {deduped.length} controls</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {deduped.map((ctrl, idx) => {
                const statusSt = COMPLIANCE_STATUS_STYLE[ctrl.status] ?? COMPLIANCE_STATUS_STYLE.Partial;
                const srcSt    = SOURCE_STYLE[ctrl.source] ?? { color: "#9ca3af", bg: "rgba(255,255,255,0.06)" };
                const barColor = ctrl.score >= 80 ? "#1D9E75" : "#f97316";
                return (
                  <motion.div
                    key={ctrl.category}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.05, duration: 0.25 }}
                    style={{ display: "flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.015)", borderRadius: 7, border: "1px solid rgba(255,255,255,0.06)", padding: "10px 12px" }}
                  >
                    {/* Control name */}
                    <span style={{ fontSize: 11, color: "#d1d5db", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ctrl.category}</span>
                    {/* Data source */}
                    <span style={{ fontSize: 9, fontWeight: 500, padding: "1px 7px", borderRadius: 10, color: srcSt.color, background: srcSt.bg, flexShrink: 0, whiteSpace: "nowrap" }}>{ctrl.source}</span>
                    {/* Score bar */}
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0, width: 90 }}>
                      <div style={{ flex: 1, height: 4, background: "#1f2937", borderRadius: 2, overflow: "hidden" }}>
                        <motion.div
                          style={{ height: "100%", background: barColor, borderRadius: 2 }}
                          initial={{ width: "0%" }}
                          animate={{ width: `${ctrl.score}%` }}
                          transition={{ duration: 0.4, ease: "easeOut", delay: idx * 0.06 }}
                        />
                      </div>
                      <span style={{ fontSize: 10, fontWeight: 600, color: barColor, minWidth: 28, textAlign: "right" }}>{ctrl.score}%</span>
                    </div>
                    {/* Status */}
                    <span style={{ fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 4, color: statusSt.color, background: statusSt.bg, flexShrink: 0 }}>{ctrl.status}</span>
                  </motion.div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

interface ComplianceSidebarProps {
  onContactSales: () => void;
}

function ComplianceCenterSidebar({ onContactSales }: ComplianceSidebarProps) {
  return (
    <div>
      {/* Block 1: Get Compliant now */}
      <div style={{ padding: "14px", borderRadius: 9, background: "rgba(59,130,246,0.06)", border: "1px solid rgba(59,130,246,0.18)", marginBottom: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#e5e7eb", marginBottom: 4 }}>Sizing &amp; Infrastructure Assessment</p>
        <p style={{ fontSize: 11, color: "#6b7280", marginBottom: 12 }}>Estimate scope and pricing for your custom security architecture.</p>

        <button
          onClick={onContactSales}
          style={{ width: "100%", padding: "10px", borderRadius: 8, background: "#3d8ef0", color: "#fff", fontSize: 13, fontWeight: 600, border: "none", cursor: "pointer", transition: "background 0.15s", display: "flex", alignItems: "center", justifyContent: "center" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#2563eb"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "#3d8ef0"; }}
        >
          Get Compliant now
        </button>
      </div>

      {/* Block 2: Last reports */}
      <SectionLabel title="Last Reports Generated" />
      <div style={{ marginBottom: 16 }}>
        {RECENT_REPORTS.map((rpt, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
            <FileText style={{ width: 13, height: 13, color: "#4b5563", flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 11, color: "#d1d5db", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rpt.name}</p>
              <p style={{ fontSize: 9, color: "#4b5563" }}>{rpt.date}</p>
            </div>
            <button style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "#374151" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#9ca3af"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#374151"; }}>
              <Download style={{ width: 12, height: 12 }} />
            </button>
          </div>
        ))}
      </div>

      <Divider />

      {/* Block 3: Regulatory deadlines */}
      <p style={{ fontSize: 12, fontWeight: 700, color: "#e5e7eb", marginBottom: 10 }}>Upcoming Submissions</p>
      {DEADLINES.map((dl, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: dl.dot, flexShrink: 0 }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 2 }}>
              <span style={{ fontSize: 10, color: "#6b7280" }}>{dl.type}</span>
            </div>
            <p style={{ fontSize: 9, color: "#4b5563" }}>Due: {dl.due}</p>
          </div>
          <span style={{ fontSize: 9, fontWeight: 700, padding: "2px 7px", borderRadius: 10, color: dl.dc, background: dl.db, flexShrink: 0, whiteSpace: "nowrap" }}>{dl.days}</span>
        </div>
      ))}
    </div>
  );
}

// ── Tab 6: Reports ────────────────────────────────────────────────────────────

type PeriodFilter = "month" | "lastmonth" | "quarter" | "custom";

const PERIOD_OPTIONS: { id: PeriodFilter; label: string }[] = [
  { id: "month",     label: "This Month"   },
  { id: "lastmonth", label: "Last Month"   },
  { id: "quarter",   label: "Last Quarter" },
  { id: "custom",    label: "Custom"       },
];

const REPORT_CARDS = [
  {
    color: "#f04a4a",
    title: "Threat Detections",
    sub: "Threats detection summary report",
    kpis: [
      { label: "Observed Threats", value: "8",  badge: "↓97.01%", badgeColor: "#f04a4a", badgeBg: "rgba(240,74,74,0.12)" },
      { label: "Critical",         value: "4",  badge: null,       badgeColor: "",        badgeBg: ""                    },
      { label: "High",             value: "2",  badge: null,       badgeColor: "",        badgeBg: ""                    },
      { label: "All Closed",       value: "8/8",badge: null,       badgeColor: "#1D9E75", badgeBg: ""                    },
    ],
    pills: [
      { label: "Critical 50%", color: "#f04a4a" },
      { label: "High 25%",     color: "#f97316" },
      { label: "Medium 12%",   color: "#fbbf24" },
      { label: "Low 12%",      color: "#6b7280" },
    ],
    lastGen: "Jun 30, 2025",
  },
  {
    color: "#9b7bff",
    title: "Threat Intelligence",
    sub: "IOC hunting summary report",
    kpis: [
      { label: "IOCs Generated", value: "11", badge: null, badgeColor: "", badgeBg: "" },
      { label: "IOCs Matched",   value: "1",  badge: null, badgeColor: "", badgeBg: "" },
      { label: "Hunt Scans",     value: "56", badge: null, badgeColor: "", badgeBg: "" },
      { label: "Top Tactic",     value: "Resource Development", badge: null, badgeColor: "", badgeBg: "" },
    ],
    pills: [
      { label: "Resource Development", color: "#9b7bff" },
      { label: "Credential Access",    color: "#f04a4a" },
      { label: "Defense Evasion",      color: "#3d8ef0" },
    ],
    lastGen: "Dec 31, 2024",
  },
  {
    color: "#3d8ef0",
    title: "Endpoint Monitoring",
    sub: "Asset & log monitoring summary",
    kpis: [
      { label: "Monitored Assets", value: "5",       badge: "↑229.79%", badgeColor: "#1D9E75", badgeBg: "rgba(29,158,117,0.12)" },
      { label: "Inactive Assets",  value: "12",      badge: "↓25.97%",  badgeColor: "#f97316", badgeBg: "rgba(249,115,22,0.12)"  },
      { label: "Logs Ingested",    value: "10.0 GB", badge: "↓43.41%",  badgeColor: "#f97316", badgeBg: "rgba(249,115,22,0.12)"  },
      { label: "Asset Types",      value: "9",       badge: null,        badgeColor: "",        badgeBg: ""                       },
    ],
    pills: [
      { label: "Linux 4",       color: "#f97316" },
      { label: "Windows 2",     color: "#3d8ef0" },
      { label: "Workstation 3", color: "#9b7bff" },
    ],
    lastGen: "Jun 30, 2025",
  },
  {
    color: "#f5c842",
    title: "Case Management",
    sub: "Incident case summary report",
    kpis: [
      { label: "Total Cases", value: "12",     badge: null, badgeColor: "", badgeBg: "" },
      { label: "Open",        value: "6",      badge: null, badgeColor: "#f97316", badgeBg: "" },
      { label: "Closed",      value: "4",      badge: null, badgeColor: "#1D9E75", badgeBg: "" },
      { label: "MTTR",        value: "4d 23h", badge: null, badgeColor: "", badgeBg: "" },
    ],
    pills: [
      { label: "Critical 0", color: "#f04a4a" },
      { label: "High 3",     color: "#f97316" },
      { label: "Medium 2",   color: "#fbbf24" },
      { label: "Low 1",      color: "#6b7280" },
    ],
    lastGen: "Apr 30, 2026",
  },
  {
    color: "#f87c3d",
    title: "Vulnerability Management",
    sub: "CVE & software risk summary",
    kpis: [
      { label: "CVEs Detected",  value: "19",          badge: "Live", badgeColor: "#1D9E75", badgeBg: "rgba(29,158,117,0.12)" },
      { label: "Affected Host",  value: "Cognna-PoC",  badge: null,   badgeColor: "",        badgeBg: ""                     },
      { label: "Critical Pkgs",  value: "1",           badge: null,   badgeColor: "",        badgeBg: ""                     },
      { label: "Top Severity",   value: "Critical",    badge: null,   badgeColor: "#f04a4a", badgeBg: ""                     },
    ],
    pills: [
      { label: "samba",        color: "#f04a4a" },
      { label: "linux-kernel", color: "#f97316" },
      { label: "openssh",      color: "#22d98a" },
      { label: "nginx",        color: "#6b7280" },
    ],
    lastGen: "Jun 30, 2025",
  },
];

const RECENT_RPTS = [
  { color: "#f04a4a", name: "Threat Detections",    date: "Jun 2025",  bold: false },
  { color: "#9b7bff", name: "Threat Intelligence",  date: "Dec 2024",  bold: false },
  { color: "#3d8ef0", name: "Endpoint Monitoring",  date: "Jun 2025",  bold: false },
  { color: "#f5c842", name: "Case Management",       date: "Apr 2026",  bold: false },
  { color: "#f87c3d", name: "Vulnerability Mgmt",   date: "Jun 2025",  bold: false },
  { color: "#3b82f6", name: "Combined Report",       date: "Jun 2025",  bold: true  },
];

const SCHEDULES = [
  { freq: "Monthly",   name: "Threat Detections", next: "Jul 31, 2026" },
  { freq: "Monthly",   name: "Combined Report",   next: "Jul 31, 2026" },
  { freq: "Quarterly", name: "Case Management",   next: "Sep 30, 2026" },
];

function polarToXY(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg - 90) * Math.PI / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}
function donutSegPath(cx: number, cy: number, ro: number, ri: number, s: number, e: number) {
  const span = Math.min(e - s, 359.99);
  const end = s + span;
  const os = polarToXY(cx, cy, ro, s), oe = polarToXY(cx, cy, ro, end);
  const is_ = polarToXY(cx, cy, ri, s), ie = polarToXY(cx, cy, ri, end);
  const lg = span > 180 ? 1 : 0;
  return `M${os.x.toFixed(1)} ${os.y.toFixed(1)} A${ro} ${ro} 0 ${lg} 1 ${oe.x.toFixed(1)} ${oe.y.toFixed(1)} L${ie.x.toFixed(1)} ${ie.y.toFixed(1)} A${ri} ${ri} 0 ${lg} 0 ${is_.x.toFixed(1)} ${is_.y.toFixed(1)}Z`;
}

function ReportCardGenerateBtn({ color, reportTitle }: { color: string; reportTitle: string }) {
  const [state, setState] = React.useState<"idle" | "gen" | "done">("idle");

  async function go() {
    setState("gen");
    try {
      const { generatePDF } = await import("@/lib/report-pdf");
      await generatePDF(reportTitle as RPT, "June 2025", "ACME");
      setState("done");
    } catch (err) {
      console.error("PDF generation failed", err);
      setState("idle");
    }
  }

  if (state === "done") return (
    <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ fontSize: 10, color: "#1D9E75", fontWeight: 600 }}>✓ PDF downloading</motion.span>
  );
  return (
    <button
      onClick={go}
      disabled={state === "gen"}
      style={{
        padding: "5px 12px", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: state === "gen" ? "default" : "pointer",
        background: "transparent", border: `1px solid ${color}70`, color,
        display: "flex", alignItems: "center", gap: 5, transition: "background 0.14s",
      }}
      onMouseEnter={(e) => { if (state === "idle") e.currentTarget.style.background = `${color}18`; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
    >
      {state === "gen" ? (
        <><svg width="11" height="11" viewBox="0 0 11 11" style={{ animation: "spin 0.7s linear infinite" }}>
          <circle cx="5.5" cy="5.5" r="4" fill="none" stroke={`${color}50`} strokeWidth="1.5" />
          <path d="M5.5 1.5 A4 4 0 0 1 9.5 5.5" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" />
        </svg>Generating…</>
      ) : "Generate Report →"}
    </button>
  );
}

function ThreatDetCharts() {
  const [go, setGo] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setGo(true), 80);
    return () => clearTimeout(t);
  }, []);

  const days = 30, svgW = 400, svgH = 80;
  const pL = 24, pR = 8, pT = 8, pB = 18;
  const cW = svgW - pL - pR, cH = svgH - pT - pB;
  const maxY = 3;
  const data = Array.from({ length: days }, (_, i) => {
    const d = i + 1;
    return d === 7 ? 3 : d === 11 ? 2 : d === 23 ? 3 : 0;
  });
  const xP = (i: number) => +(pL + (i / (days - 1)) * cW).toFixed(2);
  const yP = (v: number) => +(pT + ((maxY - v) / maxY) * cH).toFixed(2);
  const linePts = data.map((v, i) => `${xP(i)},${yP(v)}`).join(" ");
  const spikes = data.map((v, i) => ({ v, i })).filter(d => d.v > 0);
  const xTicks = [
    { i: 0, lbl: "Jun 01" }, { i: 9, lbl: "Jun 10" },
    { i: 19, lbl: "Jun 20" }, { i: 29, lbl: "Jun 30" },
  ];

  const bars4 = [
    { lbl: "Malicious Beh.", v: 2 }, { lbl: "Malicious Var.", v: 2 },
    { lbl: "Malware Detect.", v: 2 }, { lbl: "Remote Exec.", v: 1 },
    { lbl: "Clearing Win.", v: 1 },
  ];
  const s4W = 400, s4H = 100, p4T = 16, p4B = 22;
  const i4H = s4H - p4T - p4B;
  const bSlot = s4W / bars4.length, bW = bSlot * 0.5;

  return (
    <div>
      <div style={{ height: "0.5px", background: "rgba(255,255,255,0.08)", margin: "10px 0 12px" }} />

      {/* Chart 1 — Threats Trend */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 10, fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>Threats Trend</span>
          <span style={{ fontSize: 9, color: "#374151" }}>Detected threats trend over the past 30 days</span>
        </div>
        <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: "100%", display: "block" }}>
          {[1, 2, 3].map(v => (
            <line key={v} x1={pL} y1={yP(v)} x2={pL + cW} y2={yP(v)}
              stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3 3" />
          ))}
          {[0, 1, 2, 3].map(v => (
            <text key={v} x={pL - 3} y={yP(v) + 3} textAnchor="end" fontSize="7" fill="#4b5563">{v}</text>
          ))}
          {xTicks.map(t => (
            <text key={t.i} x={xP(t.i)} y={svgH - 2} textAnchor="middle" fontSize="7" fill="#4b5563">{t.lbl}</text>
          ))}
          <polyline points={linePts} fill="none" stroke="#f04a4a" strokeWidth="1.5"
            strokeLinecap="round" strokeLinejoin="round"
            style={{
              strokeDasharray: 1000,
              strokeDashoffset: go ? 0 : 1000,
              transition: go ? "stroke-dashoffset 0.8s ease" : "none",
            }}
          />
          {spikes.map(({ v, i }) => (
            <circle key={i} cx={xP(i)} cy={yP(v)} r="2.5" fill="#f04a4a"
              style={{ opacity: go ? 1 : 0, transition: "opacity 0.3s ease 0.7s" }} />
          ))}
        </svg>
      </div>

      {/* Charts 2 + 3 — side by side */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 2 }}>Top 5 High Threats</p>
          <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 10 }}>Top high severity threats on all assets</p>
          <div style={{ height: 20, background: "rgba(255,255,255,0.04)", borderRadius: 3, overflow: "hidden" }}>
            <div style={{
              height: "100%", background: "#22d98a", borderRadius: 3,
              width: go ? "100%" : "0%", transition: "width 0.4s ease",
              display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 6,
            }}>
              <span style={{ fontSize: 10, color: "#fff", fontWeight: 700 }}>2</span>
            </div>
          </div>
          <p style={{ fontSize: 9, color: "#4b5563", marginTop: 5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Malicious Behavior</p>
        </div>

        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 2 }}>Top 5 Critical Threats</p>
          <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 8 }}>Top critical severity threats on all assets</p>
          {[
            { lbl: "Malicious Behavior", idx: 0 },
            { lbl: "Malware Detection Alert", idx: 1 },
          ].map(({ lbl, idx }) => (
            <div key={lbl} style={{ marginBottom: idx === 0 ? 8 : 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 9, color: "#4b5563", width: 74, flexShrink: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{lbl}</span>
                <div style={{ flex: 1, height: 18, background: "rgba(255,255,255,0.04)", borderRadius: 3, overflow: "hidden" }}>
                  <div style={{
                    height: "100%", background: "#f04a4a", borderRadius: 3,
                    width: go ? "100%" : "0%",
                    transition: `width 0.4s ease ${idx * 0.08}s`,
                    display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 5,
                  }}>
                    <span style={{ fontSize: 9, color: "#fff", fontWeight: 700 }}>2</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chart 4 — Top Overall Triggered */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>Top Overall Triggered Threats</span>
          <span style={{ fontSize: 9, color: "#374151" }}>Top threats detected across all assets</span>
        </div>
        <svg viewBox={`0 0 ${s4W} ${s4H}`} style={{ width: "100%", display: "block" }}>
          {[1, 2].map(v => {
            const gy = p4T + ((2 - v) / 2) * i4H;
            return <line key={v} x1={0} y1={gy} x2={s4W} y2={gy}
              stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3 3" />;
          })}
          {bars4.map((bar, i) => {
            const cx = i * bSlot + bSlot / 2;
            const bH = (bar.v / 2) * i4H;
            const by = p4T + i4H - bH;
            const scaleV = go ? bar.v / 2 : 0;
            return (
              <g key={i}>
                <text x={cx} y={by - 3} textAnchor="middle" fontSize="9" fontWeight="700" fill="#e5e7eb"
                  style={{ opacity: go ? 1 : 0, transition: `opacity 0.2s ease ${i * 0.06 + 0.35}s` }}>
                  {bar.v}
                </text>
                <rect
                  x={cx - bW / 2} y={p4T} width={bW} height={i4H}
                  fill="#3d8ef0" rx="2"
                  style={{
                    transformBox: "fill-box" as never,
                    transformOrigin: "50% 100%",
                    transform: `scaleY(${scaleV})`,
                    transition: `transform 0.4s ease ${i * 0.06}s`,
                  }}
                />
                <text x={cx} y={s4H - 4} textAnchor="middle" fontSize="8" fill="#4b5563">{bar.lbl}</text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function ThreatIntelCharts() {
  const [go, setGo] = React.useState(false);
  React.useEffect(() => {
    const t = setTimeout(() => setGo(true), 80);
    return () => clearTimeout(t);
  }, []);

  const svgW = 300, svgH = 110;
  const lW = 110;
  const bX = lW + 4;
  const bAW = svgW - bX - 5;
  const ticks = [0, 0.2, 0.4, 0.6, 0.8, 1.0];
  const tX = (v: number) => bX + v * bAW;
  const firstBarY = 24;
  const barH = 18;
  const barGap = 10;

  const mitreData = [
    { lbl: "Resource Development", v: 1.0 },
    { lbl: "Credential Access",    v: 1.0 },
    { lbl: "Defense Evasion",      v: 1.0 },
  ];
  const countryData = [
    { lbl: "Algeria", v: 1.0 },
  ];

  function emptyState() {
    return (
      <g>
        <rect x={svgW / 2 - 11} y={svgH / 2 - 20} width={5} height={9} fill="#374151" rx="1" />
        <rect x={svgW / 2 - 4}  y={svgH / 2 - 26} width={5} height={15} fill="#374151" rx="1" />
        <rect x={svgW / 2 + 3}  y={svgH / 2 - 23} width={5} height={12} fill="#374151" rx="1" />
        <text x={svgW / 2} y={svgH / 2 - 2} textAnchor="middle" fontSize="9" fill="#4b5563" fontStyle="italic">
          No data available for this period
        </text>
      </g>
    );
  }

  function renderBars(
    data: { lbl: string; v: number }[],
    color: string,
    gridBottom: number
  ) {
    return (
      <>
        {ticks.map((v, i) => (
          <line key={i} x1={tX(v)} y1={13} x2={tX(v)} y2={gridBottom}
            stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="2 3" />
        ))}
        {ticks.map((v, i) => (
          <text key={`t${i}`} x={tX(v)} y={11} textAnchor="middle" fontSize="7" fill="#4b5563">{v.toFixed(1)}</text>
        ))}
        {data.map((item, idx) => {
          const by = firstBarY + idx * (barH + barGap);
          return (
            <g key={item.lbl}>
              <text x={lW - 2} y={by + barH / 2 + 3} textAnchor="end" fontSize="7.5" fill="#4b5563">{item.lbl}</text>
              <rect x={bX} y={by} width={bAW} height={barH} fill="rgba(255,255,255,0.04)" rx="3" />
              <rect x={bX} y={by} width={item.v * bAW} height={barH} fill={color} rx="3"
                style={{
                  transformBox: "fill-box" as never,
                  transformOrigin: "0% 50%",
                  transform: `scaleX(${go ? 1 : 0})`,
                  transition: `transform 0.5s ease ${idx * 0.08}s`,
                }}
              />
            </g>
          );
        })}
      </>
    );
  }

  const mitreBottom = firstBarY + mitreData.length * (barH + barGap) - barGap;
  const countryBottom = firstBarY + barH;

  return (
    <div>
      <div style={{ height: "0.5px", background: "rgba(255,255,255,0.08)", margin: "10px 0 12px" }} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>

        {/* Chart 1 — Top MITRE ATT&CKS */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 2 }}>Top MITRE ATT&CKS</p>
          <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 6 }}>MITRE ATT&CKS tactics observed from matched hunts</p>
          <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: "100%", display: "block" }}>
            {mitreData.length > 0 ? renderBars(mitreData, "#00c9a7", mitreBottom) : emptyState()}
          </svg>
        </div>

        {/* Chart 2 — Top 10 Countries by Traffic */}
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 2 }}>Top 10 Countries by Traffic</p>
          <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 6 }}>Traffic generated from org logs by country</p>
          <svg viewBox={`0 0 ${svgW} ${svgH}`} style={{ width: "100%", display: "block" }}>
            {countryData.length > 0 ? renderBars(countryData, "#3d8ef0", countryBottom) : emptyState()}
          </svg>
        </div>

      </div>
    </div>
  );
}

function CaseManagementCharts() {
  const [go, setGo] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setGo(true), 80); return () => clearTimeout(t); }, []);

  // B1 — Cases by Status
  const b1 = [
    { lbl: "Open", v: 6, color: "#f5c842" },
    { lbl: "In-Progress", v: 1, color: "#9b7bff" },
    { lbl: "On-Hold", v: 1, color: "#00c9e8" },
    { lbl: "Closed", v: 4, color: "#8B8F3F" },
  ];
  // B2 — Open Cases by Severity
  const b2 = [
    { lbl: "Low", v: 1, color: "#8B8F3F" },
    { lbl: "Medium", v: 2, color: "#f5c842" },
    { lbl: "High", v: 3, color: "#C65B0A" },
  ];

  function buildDonut(data: { lbl: string; v: number; color: string }[], total: number) {
    let angle = 0;
    return data.map((seg) => {
      const sweep = (seg.v / total) * 360;
      const path = donutSegPath(60, 44, 32, 19, angle, angle + sweep);
      angle += sweep;
      return { ...seg, path };
    });
  }
  const b1segs = buildDonut(b1, 12);
  const b2segs = buildDonut(b2, 6);

  // B4 — Cases Aging stacked bars
  const ageBuckets = ["0-12h", "12-24h", "1-2d", "2-7d", "8-30d", "31+d"];
  const ageData: { color: string; vals: number[] }[] = [
    { color: "#22d98a", vals: [0, 0, 0, 0, 0, 0] },          // Low
    { color: "#f5c842", vals: [0, 0, 0, 0, 0, 1] },          // Medium
    { color: "#f87c3d", vals: [0, 0, 0, 0, 2, 1] },          // High
    { color: "#f04a4a", vals: [0, 0, 0, 0, 1, 1] },          // Critical
  ];
  const b4W = 400, b4H = 130, b4PL = 22, b4PT = 24, b4PB = 40, b4PR = 5;
  const b4CW = b4W - b4PL - b4PR, b4CH = b4H - b4PT - b4PB;
  const b4Max = 5.5;
  const b4Slot = b4CW / ageBuckets.length;
  const b4BW = b4Slot * 0.45;
  const b4Y = (v: number) => b4PT + ((b4Max - v) / b4Max) * b4CH;
  const b4Bottom = b4PT + b4CH;

  // B5 — New Cases Trend
  const b5Points = [{ day: 1, v: 5 }, { day: 6, v: 2 }, { day: 8, v: 2 }, { day: 21, v: 2 }];
  const b5Max = 5;
  const b5W = 400, b5H = 80, b5PL = 26, b5PR = 10, b5PT = 12, b5PB = 18;
  const b5CW = b5W - b5PL - b5PR, b5CH = b5H - b5PT - b5PB;
  const b5X = (day: number) => b5PL + ((day - 1) / 29) * b5CW;
  const b5Y = (v: number) => b5PT + ((b5Max - v) / b5Max) * b5CH;
  const b5Line = b5Points.map(p => `${b5X(p.day).toFixed(1)},${b5Y(p.v).toFixed(1)}`).join(" ");

  // B6 — Resolution Trend
  const b6Points = [{ day: 8, v: 1 }, { day: 19, v: 2 }, { day: 21, v: 1 }];
  const b6Max = 2;
  const b6X = (day: number) => b5PL + ((day - 1) / 29) * b5CW;
  const b6Y = (v: number) => b5PT + ((b6Max - v) / b6Max) * b5CH;
  const b6Line = b6Points.map(p => `${b6X(p.day).toFixed(1)},${b6Y(p.v).toFixed(1)}`).join(" ");

  const sevBadge = (s: string) => {
    const m: Record<string, [string, string]> = {
      Critical: ["#f04a4a", "rgba(240,74,74,0.12)"],
      High:     ["#f87c3d", "rgba(248,124,61,0.12)"],
      Medium:   ["#f5c842", "rgba(245,200,66,0.12)"],
    };
    const [c, bg] = m[s] ?? ["#6b7280", "rgba(107,114,128,0.12)"];
    return <span style={{ fontSize: 8, fontWeight: 600, padding: "1px 5px", borderRadius: 8, color: c, background: bg, border: `0.5px solid ${c}40` }}>{s}</span>;
  };

  const cves = [
    { id: "CVE-2017-7494", ver: "2.10.0", sev: "Critical", desc: "Samba RCE vulnerability", host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2020-25717", ver: "2.10.0", sev: "High", desc: "Samba privilege escalation", host: "Cognna-PoC", date: "Jun 28, 2025" },
  ];
  void cves;

  return (
    <div>
      <div style={{ height: "0.5px", background: "rgba(255,255,255,0.08)", margin: "10px 0 12px" }} />

      {/* B1 + B2 — Donut charts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>
        {[
          { title: "Cases by status", sub: "Total number of cases distributed by status", totalLabel: "Total cases: 12", segs: b1segs, legend: b1 },
          { title: "Open cases by Severity", sub: "Percentage of open cases grouped by case severity", totalLabel: "Total open cases: 6", segs: b2segs, legend: b2 },
        ].map(({ title, sub, totalLabel, segs, legend }) => (
          <div key={title} style={{ textAlign: "center" }}>
            <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 1 }}>{title}</p>
            <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 4 }}>{sub}</p>
            <p style={{ fontSize: 10, fontWeight: 700, color: "#d1d5db", marginBottom: 4 }}>{totalLabel}</p>
            <svg viewBox="0 0 120 88" style={{ width: "100%", maxWidth: 120, display: "block", margin: "0 auto" }}>
              {segs.map((seg, i) => (
                <path key={i} d={seg.path} fill={seg.color}
                  style={{ opacity: go ? 1 : 0, transform: go ? "scale(1)" : "scale(0.7)", transformOrigin: "60px 44px", transition: `opacity 0.35s ease ${i * 0.1}s, transform 0.35s ease ${i * 0.1}s` }} />
              ))}
            </svg>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 8px", justifyContent: "center", marginTop: 6 }}>
              {legend.map(s => (
                <span key={s.lbl} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 9, color: "#4b5563" }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: s.color, flexShrink: 0 }} />{s.lbl} {s.v}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* B3 + B4 */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>
        {/* B3 — MTTR stat block */}
        <div style={{ textAlign: "center" }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 2 }}>MTTR by severity</p>
          <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 8 }}>Cases Mean Time to Resolve grouped by cases severity</p>
          <p style={{ fontSize: 22, fontWeight: 700, color: "#3d8ef0", lineHeight: 1 }}>4d 23h</p>
          <p style={{ fontSize: 13, color: "#e5e7eb", marginBottom: 10 }}>Overall</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {[
              { lbl: "Low",      val: "5m",       color: "#22d98a" },
              { lbl: "High",     val: "3m",       color: "#f87c3d" },
              { lbl: "Medium",   val: "2w 5d 21h", color: "#f5c842" },
              { lbl: "Critical", val: "4m",       color: "#f04a4a" },
            ].map(({ lbl, val, color }) => (
              <div key={lbl} style={{ background: "rgba(255,255,255,0.025)", borderRadius: 5, padding: "5px 7px", textAlign: "left" }}>
                <span style={{ fontSize: 8, fontWeight: 700, color, display: "block", marginBottom: 1 }}>{lbl}</span>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#e5e7eb" }}>{val}</span>
              </div>
            ))}
          </div>
        </div>

        {/* B4 — Cases Aging stacked bars */}
        <div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>Cases Aging by Severity</span>
            <div style={{ display: "flex", gap: 5 }}>
              {[["#22d98a","Low"],["#f5c842","Med"],["#f87c3d","High"],["#f04a4a","Crit"]].map(([c,l]) => (
                <span key={l} style={{ display: "flex", alignItems: "center", gap: 2, fontSize: 8, color: "#4b5563" }}>
                  <span style={{ width: 5, height: 5, borderRadius: "50%", background: c }} />{l}
                </span>
              ))}
            </div>
          </div>
          <svg viewBox={`0 0 ${b4W} ${b4H}`} style={{ width: "100%", display: "block" }}>
            {[1,2,3,4,5].map(v => (
              <line key={v} x1={b4PL} y1={b4Y(v)} x2={b4PL + b4CW} y2={b4Y(v)}
                stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3 3" />
            ))}
            {[0,1,2,3,4,5].map(v => (
              <text key={v} x={b4PL - 2} y={b4Y(v) + 3} textAnchor="end" fontSize="7" fill="#4b5563">{v}</text>
            ))}
            {ageBuckets.map((lbl, bi) => {
              const cx = b4PL + bi * b4Slot + b4Slot / 2;
              let cumY = b4Bottom;
              return (
                <g key={lbl}>
                  {ageData.map((series, si) => {
                    const val = series.vals[bi];
                    if (val === 0) return null;
                    const segH = (val / b4Max) * b4CH;
                    const y = cumY - segH;
                    cumY = y;
                    return (
                      <rect key={si} x={cx - b4BW / 2} y={y} width={b4BW} height={segH}
                        fill={series.color} rx={si === ageData.length - 1 ? 2 : 0}
                        style={{
                          transformBox: "fill-box" as never, transformOrigin: "50% 100%",
                          transform: `scaleY(${go ? 1 : 0})`,
                          transition: `transform 0.4s ease ${bi * 0.05}s`,
                        }} />
                    );
                  })}
                  <text x={cx} y={b4H - 4} textAnchor="middle" fontSize="7.5" fill="#4b5563"
                    transform={`rotate(-35, ${cx}, ${b4H - 4})`} textDecoration="none">{lbl}</text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* B5 — New Cases Trend */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>New Cases Trend</span>
          <span style={{ fontSize: 9, color: "#374151" }}>Detected cases trend over the past 30 days</span>
        </div>
        <svg viewBox={`0 0 ${b5W} ${b5H}`} style={{ width: "100%", display: "block" }}>
          {[1,2,3,4,5].map(v => (
            <line key={v} x1={b5PL} y1={b5Y(v)} x2={b5PL + b5CW} y2={b5Y(v)}
              stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3 3" />
          ))}
          {[0,1,2,3,4,5].map(v => (
            <text key={v} x={b5PL - 3} y={b5Y(v) + 3} textAnchor="end" fontSize="7" fill="#4b5563">{v}</text>
          ))}
          <polyline points={b5Line} fill="none" stroke="#f04a4a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
            style={{ strokeDasharray: 600, strokeDashoffset: go ? 0 : 600, transition: go ? "stroke-dashoffset 0.7s ease" : "none" }} />
          {b5Points.map((p, i) => (
            <g key={i}>
              <text x={b5X(p.day)} y={b5Y(p.v) - 5} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#e5e7eb"
                style={{ opacity: go ? 1 : 0, transition: `opacity 0.2s ease ${0.6 + i * 0.05}s` }}>{p.v}</text>
              <circle cx={b5X(p.day)} cy={b5Y(p.v)} r="3" fill="#f04a4a"
                style={{ opacity: go ? 1 : 0, transition: `opacity 0.2s ease ${0.6 + i * 0.05}s` }} />
              <text x={b5X(p.day)} y={b5H - 2} textAnchor="middle" fontSize="7.5" fill="#4b5563">Apr {String(p.day).padStart(2,"0")}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* B6 — Resolution Trend */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>Cases Resolution Trend</span>
          <span style={{ fontSize: 9, color: "#374151" }}>Detected cases trend over the past 30 days</span>
        </div>
        <svg viewBox={`0 0 ${b5W} ${b5H}`} style={{ width: "100%", display: "block" }}>
          {[0.5,1,1.5,2].map(v => (
            <line key={v} x1={b5PL} y1={b6Y(v)} x2={b5PL + b5CW} y2={b6Y(v)}
              stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3 3" />
          ))}
          {[0,1,2].map(v => (
            <text key={v} x={b5PL - 3} y={b6Y(v) + 3} textAnchor="end" fontSize="7" fill="#4b5563">{v}</text>
          ))}
          <polyline points={b6Line} fill="none" stroke="#f04a4a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"
            style={{ strokeDasharray: 500, strokeDashoffset: go ? 0 : 500, transition: go ? "stroke-dashoffset 0.7s ease 0.1s" : "none" }} />
          {b6Points.map((p, i) => (
            <g key={i}>
              <text x={b6X(p.day)} y={b6Y(p.v) - 5} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#e5e7eb"
                style={{ opacity: go ? 1 : 0, transition: `opacity 0.2s ease ${0.7 + i * 0.05}s` }}>{p.v}</text>
              <circle cx={b6X(p.day)} cy={b6Y(p.v)} r="3" fill="#f04a4a"
                style={{ opacity: go ? 1 : 0, transition: `opacity 0.2s ease ${0.7 + i * 0.05}s` }} />
              <text x={b6X(p.day)} y={b5H - 2} textAnchor="middle" fontSize="7.5" fill="#4b5563">Apr {String(p.day).padStart(2,"0")}</text>
            </g>
          ))}
        </svg>
      </div>

      {/* B7 + B8 — Tables */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 12 }}>
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 6 }}>Cases Resolution Summary</p>
          <div style={{ border: "1px solid rgba(255,255,255,0.06)", borderRadius: 5, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "80px 1fr 60px", gap: 0, background: "rgba(255,255,255,0.04)", padding: "4px 8px" }}>
              {["Case ID", "Case Title", "Status"].map(h => (
                <span key={h} style={{ fontSize: 8, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "80px 1fr 60px", gap: 0, padding: "5px 8px" }}>
              <span style={{ fontSize: 9, color: "#9ca3af" }}>CASE-1044</span>
              <span style={{ fontSize: 9, color: "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>Clearing Windows Event Logs</span>
              <span style={{ fontSize: 9, color: "#22d98a" }}>Done</span>
            </div>
          </div>
        </div>
        <div>
          <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 6 }}>Critical Cases Summary</p>
          <div style={{ border: "1px solid rgba(255,255,255,0.06)", borderRadius: 5, overflow: "hidden" }}>
            <div style={{ display: "grid", gridTemplateColumns: "80px 1fr 60px", gap: 0, background: "rgba(255,255,255,0.04)", padding: "4px 8px" }}>
              {["Case ID", "Case Title", "Status"].map(h => (
                <span key={h} style={{ fontSize: 8, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.05em" }}>{h}</span>
              ))}
            </div>
            <div style={{ padding: "12px 8px", textAlign: "center" }}>
              <span style={{ fontSize: 10, color: "#4b5563", fontStyle: "italic" }}>No data</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  void sevBadge;
}

function VulnerabilityManagementCharts() {
  const sevStyle = (s: string): React.CSSProperties => {
    const m: Record<string, [string,string]> = {
      Critical: ["#f04a4a","rgba(240,74,74,0.12)"],
      High:     ["#f87c3d","rgba(248,124,61,0.12)"],
      Medium:   ["#f5c842","rgba(245,200,66,0.12)"],
      Low:      ["#22d98a","rgba(34,217,138,0.12)"],
    };
    const [c, bg] = m[s] ?? ["#6b7280","rgba(107,114,128,0.12)"];
    return { fontSize: 8, fontWeight: 600, padding: "1px 5px", borderRadius: 8, color: c, background: bg, border: `0.5px solid ${c}40`, whiteSpace: "nowrap" as const };
  };

  const cves = [
    { id: "CVE-2017-7494",  ver: "2.10.0", sev: "Critical", desc: "Samba RCE vulnerability",         host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2020-25717", ver: "2.10.0", sev: "High",     desc: "Samba privilege escalation",       host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2021-20254", ver: "2.10.0", sev: "High",     desc: "Samba SID mapping flaw",           host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2017-12150", ver: "2.10.0", sev: "High",     desc: "Samba SMB signing bypass",         host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2018-10858", ver: "2.10.0", sev: "High",     desc: "Samba buffer overflow",            host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2017-12163", ver: "2.10.0", sev: "High",     desc: "Samba SMB1 info leak",             host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2017-15275", ver: "2.10.0", sev: "High",     desc: "Samba heap memory leak",           host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2010-0728",  ver: "2.10.0", sev: "High",     desc: "Samba libcap bypass",              host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2020-10745", ver: "2.10.0", sev: "High",     desc: "Samba NetBios stack overflow",     host: "Cognna-PoC", date: "Jun 28, 2025" },
    { id: "CVE-2007-5398",  ver: "2.10.0", sev: "High",     desc: "Samba reply_netbios overflow",     host: "Cognna-PoC", date: "Jun 28, 2025" },
  ];

  return (
    <div>
      <div style={{ height: "0.5px", background: "rgba(255,255,255,0.08)", margin: "10px 0 12px" }} />

      {/* C1 — Scan Summary */}
      <div style={{ marginBottom: 12 }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb", marginBottom: 8 }}>Scan Summary</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          {/* Left info rows */}
          <div style={{ border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, overflow: "hidden" }}>
            {[
              ["Organization",          "ACME"],
              ["Scan date",             "01 Jun 2025 – 30 Jun 2025"],
              ["Total Vuln. Software",  "294"],
              ["Total Affected assets", "2"],
            ].map(([label, val], i) => (
              <div key={label} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", borderBottom: i < 3 ? "1px solid rgba(255,255,255,0.04)" : undefined, background: i % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent" }}>
                <span style={{ fontSize: 9, color: "#4b5563", width: 110, flexShrink: 0 }}>{label}</span>
                <span style={{ fontSize: 9, fontWeight: 700, color: "#e5e7eb" }}>{val}</span>
              </div>
            ))}
          </div>

          {/* Right CVE stat card */}
          <div style={{ background: "rgba(255,255,255,0.025)", borderRadius: 6, padding: "10px 12px", display: "flex", flexDirection: "column", alignItems: "center" }}>
            <p style={{ fontSize: 22, fontWeight: 700, color: "#e5e7eb", lineHeight: 1 }}>3,415</p>
            <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 5 }}>Total number of CVEs</p>
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 8 }}>
              <span style={{ fontSize: 9, fontWeight: 700, color: "#f04a4a", background: "rgba(240,74,74,0.12)", padding: "1px 6px", borderRadius: 8 }}>↑129.97%</span>
              <span style={{ fontSize: 8, color: "#4b5563" }}>than last 30 days</span>
            </div>
            <div style={{ display: "flex", gap: 0, width: "100%", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 6 }}>
              {[
                { n: "154",  lbl: "Low",      color: "#22d98a" },
                { n: "1929", lbl: "Medium",   color: "#f5c842" },
                { n: "1237", lbl: "High",     color: "#f87c3d" },
                { n: "95",   lbl: "Critical", color: "#f04a4a" },
              ].map(({ n, lbl, color }, i, arr) => (
                <div key={lbl} style={{ flex: 1, textAlign: "center", borderRight: i < arr.length - 1 ? "1px solid rgba(255,255,255,0.06)" : undefined }}>
                  <p style={{ fontSize: 11, fontWeight: 700, color }}>{n}</p>
                  <p style={{ fontSize: 8, color: "#4b5563" }}>{lbl}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* C2 — CVE Table */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>Software List</span>
          <span style={{ fontSize: 9, color: "#374151" }}>Top CVEs detected across all assets</span>
        </div>
        <div style={{ border: "1px solid rgba(255,255,255,0.06)", borderRadius: 6, overflow: "hidden" }}>
          <div style={{ display: "grid", gridTemplateColumns: "90px 55px 60px 1fr 70px 80px", gap: 0, background: "rgba(255,255,255,0.04)", padding: "4px 8px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
            {["CVE ID", "Version", "Severity", "Description", "Host", "Date"].map(h => (
              <span key={h} style={{ fontSize: 8, color: "#4b5563", textTransform: "uppercase", letterSpacing: "0.04em" }}>{h}</span>
            ))}
          </div>
          <div style={{ maxHeight: 200, overflowY: "auto" }}>
            {cves.map((row, i) => (
              <div key={row.id} style={{ display: "grid", gridTemplateColumns: "90px 55px 60px 1fr 70px 80px", gap: 0, padding: "4px 8px", background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)", alignItems: "center" }}>
                <span style={{ fontSize: 9, color: "#9ca3af", fontFamily: "monospace" }}>{row.id}</span>
                <span style={{ fontSize: 9, color: "#6b7280" }}>{row.ver}</span>
                <span><span style={sevStyle(row.sev)}>{row.sev}</span></span>
                <span style={{ fontSize: 9, color: "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", paddingRight: 6 }}>{row.desc}</span>
                <span style={{ fontSize: 9, color: "#6b7280" }}>{row.host}</span>
                <span style={{ fontSize: 9, color: "#4b5563" }}>{row.date}</span>
              </div>
            ))}
          </div>
        </div>
        <p style={{ fontSize: 9, color: "#374151", textAlign: "right", marginTop: 4 }}>Showing 10 of 3,415 CVEs · Scroll to see more</p>
      </div>
    </div>
  );
}

function EndpointMonitoringCharts() {
  const [go, setGo] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setGo(true), 80); return () => clearTimeout(t); }, []);

  const W = 400, H = 110, PL = 28, PR = 8, PT = 20, PB = 22;
  const CW = W - PL - PR, CH = H - PT - PB;
  const yp = (v: number, max: number) => PT + ((max - v) / max) * CH;

  const a1 = [{ lbl: "System Logs", v: 6.03 }, { lbl: "Network Logs", v: 4.04 }];
  const a1Max = 7, a1Slot = CW / a1.length, a1BW = CW * 0.35;
  const a2 = [{ lbl: "LINUX SERVER", v: 4 }, { lbl: "WINDOWS SERVER", v: 2 }, { lbl: "WORKSTATION", v: 3 }];
  const a2Max = 5, a2Slot = CW / a2.length, a2BW = CW * 0.2;

  function vertBars(
    data: { lbl: string; v: number }[],
    max: number, slot: number, bw: number,
    color: string, gridVals: number[], labelFmt?: (v: number) => string
  ) {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }}>
        {gridVals.filter(v => v > 0).map(v => (
          <line key={v} x1={PL} y1={yp(v, max)} x2={PL + CW} y2={yp(v, max)}
            stroke="rgba(255,255,255,0.06)" strokeWidth="0.5" strokeDasharray="3 3" />
        ))}
        {gridVals.map(v => (
          <text key={v} x={PL - 3} y={yp(v, max) + 3} textAnchor="end" fontSize="8" fill="#4b5563">{v}</text>
        ))}
        {data.map((bar, i) => {
          const cx = PL + i * slot + slot / 2;
          const label = labelFmt ? labelFmt(bar.v) : String(bar.v);
          return (
            <g key={bar.lbl}>
              <text x={cx} y={yp(bar.v, max) - 4} textAnchor="middle" fontSize="9" fontWeight="700" fill="#e5e7eb"
                style={{ opacity: go ? 1 : 0, transition: `opacity 0.2s ease ${i * 0.06 + 0.4}s` }}>{label}</text>
              <rect x={cx - bw / 2} y={PT} width={bw} height={CH} fill={color} rx="2"
                style={{
                  transformBox: "fill-box" as never, transformOrigin: "50% 100%",
                  transform: `scaleY(${go ? bar.v / max : 0})`,
                  transition: `transform 0.45s ease ${i * 0.06}s`,
                }} />
              <text x={cx} y={H - 4} textAnchor="middle" fontSize="8" fill="#4b5563">{bar.lbl}</text>
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <div>
      <div style={{ height: "0.5px", background: "rgba(255,255,255,0.08)", margin: "10px 0 12px" }} />
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>Analyzed Logs by Source</span>
          <span style={{ fontSize: 9, color: "#374151" }}>Breakdown of ingested logs in last 30 days grouped by log type</span>
        </div>
        {vertBars(a1, a1Max, a1Slot, a1BW, "#8B3A0F", [0, 2, 4, 6], (v) => v.toFixed(2))}
      </div>
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#e5e7eb" }}>Assets by Type</span>
          <span style={{ fontSize: 9, color: "#374151" }}>Count of assets grouped by asset type</span>
        </div>
        {vertBars(a2, a2Max, a2Slot, a2BW, "#4B3F8C", [0, 1, 2, 3, 4])}
      </div>
    </div>
  );
}

function ReportCard({ card, index }: { card: (typeof REPORT_CARDS)[0]; index: number }) {
  const [expanded, setExpanded] = React.useState(index === 0);
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.28 }}
      style={{
        borderRadius: 9, border: "1px solid rgba(255,255,255,0.07)",
        background: "rgba(255,255,255,0.018)", overflow: "hidden",
        display: "flex",
      }}
    >
      <div style={{ width: 3, background: card.color, flexShrink: 0 }} />
      <div style={{ flex: 1, padding: "11px 13px" }}>
        {/* Header — click title area to toggle */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 10 }}>
          <div
            style={{ display: "flex", alignItems: "flex-start", gap: 7, cursor: "pointer", flex: 1, minWidth: 0 }}
            onClick={() => setExpanded(e => !e)}
          >
            <div style={{
              marginTop: 3, flexShrink: 0,
              transition: "transform 0.22s ease",
              transform: expanded ? "rotate(90deg)" : "rotate(0deg)",
            }}>
              <ChevronRight size={13} style={{ color: "#4b5563", display: "block" }} />
            </div>
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: "#e5e7eb", marginBottom: 2 }}>{card.title}</p>
              <p style={{ fontSize: 10, color: "#4b5563" }}>{card.sub}</p>
            </div>
          </div>
          <ReportCardGenerateBtn color={card.color} reportTitle={card.title} />
        </div>
        {/* KPI strip — always visible */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 8, marginBottom: 10 }}>
          {card.kpis.map((kpi) => (
            <div key={kpi.label} style={{ background: "rgba(255,255,255,0.025)", borderRadius: 6, padding: "7px 8px" }}>
              <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 3, lineHeight: 1.2 }}>{kpi.label}</p>
              <p style={{ fontSize: 13, fontWeight: 700, color: kpi.badgeColor || "#e5e7eb", lineHeight: 1 }}>{kpi.value}</p>
              {kpi.badge && (
                <span style={{ fontSize: 8, fontWeight: 600, color: kpi.badgeColor, background: kpi.badgeBg, padding: "1px 4px", borderRadius: 3, marginTop: 2, display: "inline-block" }}>
                  {kpi.badge}
                </span>
              )}
            </div>
          ))}
        </div>
        {/* Pills — always visible */}
        {card.pills.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginBottom: 10 }}>
            {card.pills.map((p) => (
              <span key={p.label} style={{ fontSize: 9, fontWeight: 500, padding: "2px 7px", borderRadius: 10, color: p.color, background: `${p.color}18`, border: `0.5px solid ${p.color}40` }}>{p.label}</span>
            ))}
          </div>
        )}
        {/* Collapsible chart section */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="charts"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: "easeInOut" }}
              style={{ overflow: "hidden" }}
            >
              {card.title === "Threat Detections" && <ThreatDetCharts />}
              {card.title === "Threat Intelligence" && <ThreatIntelCharts />}
              {card.title === "Endpoint Monitoring" && <EndpointMonitoringCharts />}
              {card.title === "Case Management" && <CaseManagementCharts />}
              {card.title === "Vulnerability Management" && <VulnerabilityManagementCharts />}
            </motion.div>
          )}
        </AnimatePresence>
        {/* Footer — always visible */}
        <p style={{ fontSize: 9, color: "#374151", marginTop: expanded ? 0 : 4 }}>Last generated: {card.lastGen}</p>
      </div>
    </motion.div>
  );
}

function ReportsMain() {
  // const [period, setPeriod] = React.useState<PeriodFilter>("month");

  // const dateRange: Record<PeriodFilter, string> = {
  //   month:     "01 June 2025 – 30 June 2025",
  //   lastmonth: "01 May 2025 – 31 May 2025",
  //   quarter:   "01 Apr 2025 – 30 Jun 2025",
  //   custom:    "Custom range",
  // };

  return (
    <div>
      {/* Period selector - Commented out for signing up today */}
      {/*
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
          {PERIOD_OPTIONS.map((opt) => {
            const active = period === opt.id;
            return (
              <button key={opt.id} onClick={() => setPeriod(opt.id)} style={{
                padding: "5px 12px", borderRadius: 20, fontSize: 11, fontWeight: active ? 600 : 400,
                color: active ? "#fff" : "#6b7280",
                background: active ? "#3b82f6" : "rgba(255,255,255,0.04)",
                border: `0.5px solid ${active ? "#3b82f6" : "rgba(255,255,255,0.12)"}`,
                cursor: "pointer", transition: "all 0.15s",
              }}>{opt.label}</button>
            );
          })}
        </div>
        <p style={{ fontSize: 11, color: "#4b5563" }}>{dateRange[period]}</p>
      </div>
      */}

      {/* Report cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 12 }}>
        {REPORT_CARDS.map((card, i) => (
          <ReportCard key={card.title} card={card} index={i} />
        ))}
      </div>

      {/* Combined report CTA card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.3 }}
        style={{
          borderRadius: 10, padding: "16px 18px",
          background: "rgba(59,130,246,0.06)",
          border: "1px solid rgba(59,130,246,0.35)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 14, fontWeight: 700, color: "#e5e7eb", marginBottom: 4 }}>Combined Summary Report</p>
            <p style={{ fontSize: 11, color: "#6b7280", marginBottom: 10 }}>All 5 reports in a single PDF — ACME · Jun 2025</p>
            <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
              {["#f04a4a","#9b7bff","#3d8ef0","#f5c842","#f87c3d"].map((c) => (
                <span key={c} style={{ width: 8, height: 8, borderRadius: "50%", background: c }} />
              ))}
              <span style={{ fontSize: 9, color: "#4b5563", marginLeft: 4 }}>5 sections included</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
            <ReportCardGenerateBtn color="#3b82f6" reportTitle="All Reports (Combined)" />
            <p style={{ fontSize: 9, color: "#374151" }}>213 pages · Last generated: Jul 01, 2025</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

function ReportsSidebar({ userEmail }: { userEmail: string }) {
  const [rptType,   setRptType]   = React.useState("All Reports (Combined)");
  const [rptPeriod, setRptPeriod] = React.useState("This Month");
  const [rptFmt,    setRptFmt]    = React.useState<"pdf"|"csv">("pdf");
  const [genState,  setGenState]  = React.useState<"idle"|"gen"|"done"|"err">("idle");
  const [tooltip,   setTooltip]   = React.useState(false);

  const PERIOD_MAP: Record<string, string> = {
    "This Month":    "June 2025",
    "Last Month":    "May 2025",
    "Last Quarter":  "Q2 2025",
    "Last 6 Months": "Jan–Jun 2025",
    "Annual":        "FY 2025",
  };

  async function handleGenerate() {
    setGenState("gen");
    try {
      const period = PERIOD_MAP[rptPeriod] ?? rptPeriod;
      
      const { generatePDF } = await import("@/lib/report-pdf");
      const base64 = await generatePDF(rptType as RPT, period, "ACME");

      if (userEmail) {
        await fetch("/api/report/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: userEmail,
            reportType: rptType,
            period,
            orgName: "ACME",
            pdfBase64: base64,
          }),
        });
      }

      setGenState("done");
    } catch (err) {
      console.error("Generate/send failed", err);
      setGenState("err");
      setTimeout(() => setGenState("idle"), 2500);
    }
  }

  const selectSt: React.CSSProperties = {
    width: "100%", padding: "7px 10px", borderRadius: 7, fontSize: 11,
    background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
    color: "#d1d5db", outline: "none", cursor: "pointer", marginBottom: 8,
    appearance: "none" as const,
  };

  return (
    <div>
      {/* Block 1: generate */}
      <div style={{ padding: 14, borderRadius: 9, background: "rgba(59,130,246,0.06)", border: "1px solid rgba(59,130,246,0.18)", marginBottom: 16 }}>
        <p style={{ fontSize: 12, fontWeight: 700, color: "#e5e7eb", marginBottom: 12 }}>Generate Report</p>

        <label style={{ fontSize: 9, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 4 }}>Report Type</label>
        <select value={rptType} onChange={(e) => setRptType(e.target.value)} style={selectSt}>
          {["All Reports (Combined)","Threat Detections","Threat Intelligence","Endpoint Monitoring","Case Management","Vulnerability Management"].map((o) => (
            <option key={o} value={o} style={{ background: "#111827" }}>{o}</option>
          ))}
        </select>

        <label style={{ fontSize: 9, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 4 }}>Period</label>
        <select value={rptPeriod} onChange={(e) => setRptPeriod(e.target.value)} style={{ ...selectSt, marginBottom: 10 }}>
          {["This Month","Last Month","Last Quarter","Last 6 Months","Annual"].map((o) => (
            <option key={o} value={o} style={{ background: "#111827" }}>{o}</option>
          ))}
        </select>

        {/* Commented out format selection per user request, defaulting to PDF
        <label style={{ fontSize: 9, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.07em", display: "block", marginBottom: 6 }}>Format</label>
        <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
          {(["pdf","csv"] as const).map((fmt) => (
            <button key={fmt} onClick={() => setRptFmt(fmt)} style={{
              flex: 1, padding: "5px 0", borderRadius: 6, fontSize: 11, fontWeight: rptFmt === fmt ? 600 : 400,
              color: rptFmt === fmt ? "#fff" : "#6b7280",
              background: rptFmt === fmt ? "#3b82f6" : "rgba(255,255,255,0.04)",
              border: `1px solid ${rptFmt === fmt ? "#3b82f6" : "rgba(255,255,255,0.1)"}`,
              cursor: "pointer", transition: "all 0.14s", textTransform: "uppercase" as const,
            }}>{fmt}</button>
          ))}
        </div>
        */}

        {genState === "done" ? (
          <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
            style={{ padding: "9px 12px", borderRadius: 7, background: "rgba(29,158,117,0.1)", border: "1px solid rgba(29,158,117,0.25)", fontSize: 11, color: "#1D9E75", fontWeight: 600 }}>
            <div>✓ {rptFmt.toUpperCase()} downloaded</div>
            {userEmail && <div style={{ fontSize: 9, fontWeight: 400, color: "#4b5563", marginTop: 3 }}>Report sent to {userEmail}</div>}
          </motion.div>
        ) : genState === "err" ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ padding: "9px 12px", borderRadius: 7, background: "rgba(226,75,74,0.1)", border: "1px solid rgba(226,75,74,0.25)", fontSize: 11, color: "#f87171", fontWeight: 600, textAlign: "center" }}>
            Generation failed — try again
          </motion.div>
        ) : (
          <button onClick={handleGenerate} disabled={genState === "gen"}
            style={{ width: "100%", padding: 10, borderRadius: 8, background: genState === "gen" ? "#1e3a5f" : "#3b82f6", color: "#fff", fontSize: 13, fontWeight: 600, border: "none", cursor: genState === "gen" ? "default" : "pointer", transition: "background 0.15s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
            onMouseEnter={(e) => { if (genState === "idle") e.currentTarget.style.background = "#2563eb"; }}
            onMouseLeave={(e) => { if (genState === "idle") e.currentTarget.style.background = "#3b82f6"; }}
          >
            {genState === "gen" ? (
              <><svg width="14" height="14" viewBox="0 0 14 14" style={{ animation: "spin 0.7s linear infinite" }}>
                <circle cx="7" cy="7" r="5" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                <path d="M7 2 A5 5 0 0 1 12 7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
              </svg>Generating…</>
            ) : `Generate ${rptFmt.toUpperCase()} →`}
          </button>
        )}
      </div>

      {/* Block 2: recent reports */}
      <SectionLabel title="Recent Reports" />
      <div style={{ marginBottom: 16, maxHeight: 200, overflowY: "auto" }}>
        {RECENT_RPTS.map((rpt, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
            <span style={{ width: 7, height: 7, borderRadius: "50%", background: rpt.color, flexShrink: 0 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 11, fontWeight: rpt.bold ? 600 : 400, color: rpt.bold ? "#e5e7eb" : "#9ca3af", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{rpt.name}</p>
              <p style={{ fontSize: 9, color: "#374151" }}>{rpt.date}</p>
            </div>
            <button style={{ background: "none", border: "none", cursor: "pointer", padding: 2, color: "#374151" }}
              onMouseEnter={(e) => { e.currentTarget.style.color = "#9ca3af"; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = "#374151"; }}>
              <Download style={{ width: 12, height: 12 }} />
            </button>
          </div>
        ))}
      </div>

      <Divider />

      {/* Block 3: schedule */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <SectionLabel title="Scheduled Reports" />
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setTooltip((v) => !v)}
            style={{ background: "none", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 4, color: "#6b7280", cursor: "pointer", padding: "1px 6px", fontSize: 14, lineHeight: 1 }}
          >+</button>
          {tooltip && (
            <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              style={{ position: "absolute", right: 0, top: 26, background: "#1a1f2e", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 6, padding: "6px 10px", fontSize: 10, color: "#9ca3af", whiteSpace: "nowrap", zIndex: 10 }}>
              Coming soon
            </motion.div>
          )}
        </div>
      </div>
      {SCHEDULES.map((s, i) => (
        <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <Calendar style={{ width: 12, height: 12, color: "#4b5563", flexShrink: 0, marginTop: 1 }} />
          <div style={{ flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 2 }}>
              <span style={{ fontSize: 9, fontWeight: 700, padding: "1px 6px", borderRadius: 10, color: "#3b82f6", background: "rgba(59,130,246,0.12)" }}>{s.freq}</span>
              <span style={{ fontSize: 11, color: "#d1d5db" }}>{s.name}</span>
            </div>
            <p style={{ fontSize: 9, color: "#4b5563" }}>Next: {s.next}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Main export ────────────────────────────────────────────────────────────────

type TabId = "threat" | "discover" | "executive" | "automation" | "compliance" | "reports";

const TABS: { id: TabId; emoji?: string; Icon?: React.ComponentType<{ style?: React.CSSProperties }>; label: string }[] = [
  { id: "reports",     Icon: FileText,    label: "Overview"          },
  { id: "threat",      emoji: "🛡️",       label: "Threat Center"     },
  { id: "discover",    emoji: "📡",       label: "Assets Center"      },
  { id: "executive",   emoji: "📊",       label: "Executive View"    },
  // { id: "automation",  emoji: "🤖",       label: "Automation"        },
  { id: "compliance",  Icon: ShieldCheck, label: "Compliance Center" },
];

const REPORT_KEYS = ["exec", "timeline", "mitre", "actions"] as const;
type ReportKey = typeof REPORT_KEYS[number];
const REPORT_LABELS: Record<ReportKey, string> = {
  exec: "Executive summary", timeline: "Incident timeline",
  mitre: "MITRE ATT&CK mapping", actions: "Containment actions",
};

export default function Stage6Dashboard({ title, industry, orgName, userEmail = "", assetCount, assets = [], caseId }: Stage6Props) {
  const router = useRouter();
  const [activeTab, setActiveTab]   = useState<TabId>("reports");
  const [selectedInc, setSelectedInc] = useState(0);
  const [showModal, setShowModal]   = useState(false);
  const [modalSent, setModalSent]   = useState(false);
  const [reportEmail, setReportEmail] = useState(userEmail);
  const [checks, setChecks] = useState<Record<ReportKey, boolean>>({ exec: true, timeline: true, mitre: true, actions: true });
  const [modalSending, setModalSending] = useState(false);

  // Sizing Questionnaire State
  const [showSizingModal, setShowSizingModal] = useState(false);
  const [sizingSubmitting, setSizingSubmitting] = useState(false);
  const [sizingCompleted, setSizingCompleted] = useState(false);
  const [sizingError, setSizingError] = useState("");
  const [sizingData, setSizingData] = useState({
    companyName: orgName || "",
    employeeCount: "",
    endpointsCount: "",
    workerNodesCount: "",
    integrations: {
      firewall: "",
      ipsIds: "",
      webApps: "",
      database: "",
      domainControllers: "",
      dnsServer: "",
      vpn: "",
      waf: "",
      switchesRouters: "",
    },
    environmentType: "On-premises",
    environmentDetails: "",
    connectionType: "Secure Internet Connection (TLS)",
    ipsecTunnelsCount: "",
    retentionPeriod: "",
    dailyIngestionVolume: "",
    supportHours: "",
    edrRequired: "No",
    dfirHours: "",
    logVisibilityRequired: "No",
    currentSiemEdr: "",
    airGapped: "No",
  });

  async function handleSizingSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sizingData.companyName.trim()) {
      setSizingError("Company Name is required.");
      return;
    }
    setSizingSubmitting(true);
    setSizingError("");

    try {
      const activeIntegrations: string[] = [];
      if (sizingData.integrations.firewall) activeIntegrations.push(`Firewall: ${sizingData.integrations.firewall}`);
      if (sizingData.integrations.ipsIds) activeIntegrations.push(`IPS/IDS: ${sizingData.integrations.ipsIds}`);
      if (sizingData.integrations.webApps) activeIntegrations.push(`Web Apps: ${sizingData.integrations.webApps}`);
      if (sizingData.integrations.database) activeIntegrations.push(`Database: ${sizingData.integrations.database}`);
      if (sizingData.integrations.domainControllers) activeIntegrations.push(`Domain Controllers: ${sizingData.integrations.domainControllers}`);
      if (sizingData.integrations.dnsServer) activeIntegrations.push(`DNS Server: ${sizingData.integrations.dnsServer}`);
      if (sizingData.integrations.vpn) activeIntegrations.push(`VPN: ${sizingData.integrations.vpn}`);
      if (sizingData.integrations.waf) activeIntegrations.push(`WAF: ${sizingData.integrations.waf}`);
      if (sizingData.integrations.switchesRouters) activeIntegrations.push(`Switches/Routers: ${sizingData.integrations.switchesRouters}`);

      let envType = sizingData.environmentType;
      if ((sizingData.environmentType === "Cloud" || sizingData.environmentType === "Hybrid") && sizingData.environmentDetails) {
        envType = `${sizingData.environmentType} (${sizingData.environmentDetails})`;
      }

      let connType = sizingData.connectionType;
      if (sizingData.connectionType === "Dedicated VPN/IPsec Tunnel" && sizingData.ipsecTunnelsCount) {
        connType = `Dedicated VPN/IPsec Tunnel (${sizingData.ipsecTunnelsCount} tunnels)`;
      }

      const res = await fetch("/api/sizing/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: userEmail || "sandbox@cognna.co",
          company_name: sizingData.companyName,
          employee_count: sizingData.employeeCount,
          endpoints_count: sizingData.endpointsCount,
          worker_nodes_count: sizingData.workerNodesCount,
          integrations: activeIntegrations,
          environment_type: envType,
          connection_type: connType,
          retention_period: sizingData.retentionPeriod,
          daily_ingestion_volume: sizingData.dailyIngestionVolume,
          support_hours: sizingData.supportHours,
          edr_required: sizingData.edrRequired,
          dfir_hours: sizingData.dfirHours,
          log_visibility_required: sizingData.logVisibilityRequired,
          current_siem_edr: sizingData.currentSiemEdr,
          air_gapped: sizingData.airGapped,
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || "Failed to submit sizing questionnaire");
      }

      setSizingCompleted(true);
    } catch (err: any) {
      console.error("Sizing submission error:", err);
      setSizingError(err.message || "An unexpected error occurred.");
    } finally {
      setSizingSubmitting(false);
    }
  }

  async function handleSendEmailModal() {
    setModalSending(true);
    try {
      const period = "Annual";
      const { generatePDF } = await import("@/lib/report-pdf");
      const { generateCSV } = await import("@/lib/report-csv");

      const pdfB64 = await generatePDF("Case Management", period, "ACME", false);
      const csvB64 = generateCSV("Case Management", period, "ACME", false);

      await fetch("/api/report/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: reportEmail,
          reportType: "Case Management",
          period,
          orgName: "ACME",
          pdfBase64: pdfB64,
          csvBase64: csvB64,
        }),
      });

      setModalSent(true);
    } catch (err) {
      console.error("Failed to send email from modal", err);
    } finally {
      setModalSending(false);
    }
  }

  const initials = getInitials(title);
  const socTitle = orgName?.trim() ? `${orgName.trim()} Security Operations Center` : "Your Security Operations Center";

  const handleLogout = async () => {
    await fetch("/api/logout", { method: "POST" });
    if (typeof window !== "undefined") {
      localStorage.removeItem("cognna_email");
      localStorage.removeItem("cognna_profile");
      localStorage.removeItem("cognna_tenant");
    }
    router.replace("/");
  };

  const hasWindows = assets.includes("windows");
  const hasLinux   = assets.includes("linux");
  const hasAWS     = assets.includes("aws");
  const hasAzure   = assets.includes("azure");
  const hasAD      = assets.some(id => ["ad", "dc"].includes(id));
  const hasSaaS    = assets.includes("saas");
  const primaryAsset = hasWindows ? "DESKTOP-SRV03" : hasLinux ? "linux-srv-02" : hasAWS ? "AWS EC2 i-04f" : hasAzure ? "azure-vm-prod-01" : hasAD ? "DC-PROD-01" : "DESKTOP-SRV03";
  const cloudService = hasAWS ? "AWS S3" : hasAzure ? "Azure Blob" : "cloud storage";

  const incidents = [
    { severity: "CRITICAL", status: "Investigating", time: "8 min ago",  name: `Ransomware Containment — ${primaryAsset}`,   mitre: ["T1566","T1059","T1021","T1071","T1537"], desc: "Lateral movement confirmed" },
    ...(hasAD ? [{ severity: "HIGH",     status: "Triaged",       time: "55 min ago", name: "Credential Theft Campaign — Brute Force",        mitre: ["T1021"],                                desc: "Valid Accounts · Entra ID · 3 accounts compromised" }] : []),
    { severity: "MEDIUM",   status: "Contained",    time: "4 hr ago",   name: `C2 Beacon Activity — Outbound 185.x.x.x`,       mitre: ["T1071","T1537"],                                desc: "Data Staging" },
    ...(hasSaaS ? [{ severity: "LOW", status: "New", time: "Just now", name: "Shadow IT — 12 Unauthorized SaaS Applications", mitre: ["T1102"], desc: "Risk exposure $2.3M" }] : []),
  ];

  const endpointCount = (hasWindows ? 128 : 0) + (assets.includes("mac") ? 84 : 0);
  const terminalLines = [
    ...(hasWindows || assets.includes("mac") ? [{ time: "00:04:12", level: "CONNECTED", text: `CrowdStrike Falcon — ${endpointCount || 128} endpoints` }] : []),
    ...(hasWindows || hasAzure ? [{ time: "00:04:13", level: "CONNECTED", text: `Microsoft Sentinel — ${hasWindows ? 84 : 23} endpoints` }] : []),
    ...(hasAWS   ? [{ time: "00:04:14", level: "CONNECTED", text: "AWS SecurityHub — 47 assets" }] : []),
    ...(hasAD    ? [{ time: "00:04:14", level: "CONNECTED", text: "Entra ID — 847 identities" }] : []),
    ...(hasAzure ? [{ time: "00:04:15", level: "SCANNING",  text: "Azure Defender — 23 cloud assets" }] : []),
    ...(hasSaaS  ? [{ time: "00:04:16", level: "WARNING",   text: "Shadow IT — 12 unauthorized SaaS apps detected" }] : []),
    ...(hasAD    ? [{ time: "00:04:17", level: "STALE",     text: "Identity — 4 stale accounts flagged" }] : []),
    { time: "00:04:18", level: "COMPLETE", text: `DiscoverAgent — ${assetCount && assetCount > 0 ? assetCount.toLocaleString() : "328"} assets indexed, coverage 94%` },
  ];

  const cveList = [
    { cve: "CVE-2024-1234", type: "RCE",             host: primaryAsset,  badge: "CRITICAL", color: "#E24B4A", bg: "#2d1212", status: "Patched" },
    { cve: "CVE-2024-0892", type: "Priv Escalation", host: "7 hosts",     badge: "HIGH",     color: "#BA7517", bg: "#2a1d0a", status: ""        },
    { cve: "CVE-2023-4567", type: "Info Disclosure",  host: "14 hosts",    badge: "MEDIUM",   color: "#378ADD", bg: "#0e1e30", status: ""        },
  ];

  void cloudService;
  void terminalLines;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      style={{ position: "absolute", inset: 0, background: "#0a0d14", display: "flex", flexDirection: "column", overflow: "hidden" }}
    >
      {/* TOPBAR */}
      <div style={{ height: 52, flexShrink: 0, borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
            <defs>
              <linearGradient id="hxGrad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#3b82f6" /><stop offset="100%" stopColor="#7c3aed" />
              </linearGradient>
            </defs>
            <polygon points="14,1 26,7.5 26,20.5 14,27 2,20.5 2,7.5" fill="url(#hxGrad)" />
            <polygon points="14,5 22.5,9.75 22.5,19.25 14,24 5.5,19.25 5.5,9.75" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="0.6" />
            <text x="14" y="17.5" textAnchor="middle" dominantBaseline="middle" fill="white" fontSize="7.5" fontWeight="700" fontFamily="monospace">CN</text>
          </svg>
          <div>
            <p style={{ fontSize: 13, fontWeight: 700, color: "#fff", letterSpacing: "0.09em", lineHeight: 1.1 }}>COGNNA NEXUS</p>
            <p style={{ fontSize: 10, color: "#374151", lineHeight: 1 }}>AI Security Operations</p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 20, background: "rgba(249,115,22,0.1)", border: "1px solid rgba(249,115,22,0.3)" }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#f97316", animation: "agentPulse 1.4s ease-in-out infinite" }} />
            <span style={{ fontSize: 10, fontWeight: 700, color: "#f97316", letterSpacing: "0.08em" }}>HIGH RISK</span>
          </div>
          <button
            onClick={handleLogout}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "7px 10px",
              borderRadius: 8,
              background: "rgba(255,255,255,0.04)",
              border: "1px solid rgba(255,255,255,0.1)",
              color: "#d1d5db",
              fontSize: 12,
              cursor: "pointer",
              transition: "background 0.12s, border-color 0.12s, color 0.12s",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.08)";
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.18)";
              e.currentTarget.style.color = "#fff";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(255,255,255,0.04)";
              e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)";
              e.currentTarget.style.color = "#d1d5db";
            }}
          >
            <LogOut style={{ width: 14, height: 14 }} />
            Logout
          </button>
          <div style={{ width: 30, height: 30, borderRadius: "50%", background: "linear-gradient(135deg, #3b82f6, #7c3aed)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: "#fff" }}>
            {initials}
          </div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>

      {/* HERO BAR */}
      <div style={{ height: 60, flexShrink: 0, background: "rgba(30,80,160,0.1)", borderBottom: "1px solid rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px" }}>
        <div>
          <p style={{ fontSize: 10, fontWeight: 700, color: "#3b82f6", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 3 }}>
            Personalized for {title || "Security Professional"} · {industry || "Enterprise"}
          </p>
          <p style={{ fontSize: 17, fontWeight: 500, color: "#fff", lineHeight: 1, marginBottom: 3 }}>{socTitle}</p>
          <p style={{ fontSize: 11, color: "#4b5563" }}>
            Showing data relevant to: <span style={{ color: "#06b6d4" }}>NCA/SAMA readiness</span>
          </p>
        </div>
        <button
          onClick={() => setShowSizingModal(true)}
          style={{
            padding: "10px 20px",
            borderRadius: 8,
            background: "#3d8ef0",
            color: "#fff",
            fontSize: 13,
            fontWeight: 600,
            border: "none",
            cursor: "pointer",
            transition: "background 0.15s, transform 0.1s",
            boxShadow: "0 4px 6px -1px rgba(59, 130, 246, 0.2), 0 2px 4px -1px rgba(59, 130, 246, 0.1)",
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "#2563eb"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "#3d8ef0"; }}
        >
          Connect my environment
        </button>
      </div>

      {/* KPI ROW */}
      <div style={{ height: 88, flexShrink: 0, borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex" }}>
        {([
          { Icon: Monitor,       ib: "rgba(59,130,246,0.12)",  ic: "#3b82f6", label: "Assets",        value: assetCount ? assetCount.toLocaleString() : "328", vc: "#e5e7eb", sub: "8 sources connected", sc: "#1D9E75" },
          { Icon: Users,         ib: "rgba(139,92,246,0.12)",  ic: "#8b5cf6", label: "Users",         value: "847",    vc: "#e5e7eb", sub: "23 privileged · 4 stale", sc: "#f97316" },
          { Icon: AlertTriangle, ib: "rgba(249,115,22,0.12)",  ic: "#f97316", label: "Active Alerts", value: "7",      vc: "#f97316", sub: "Confirmed threats",        sc: "#E24B4A" },
          { Icon: Clock,         ib: "rgba(29,158,117,0.12)",  ic: "#1D9E75", label: "MTTR",          value: "4m 12s", vc: "#1D9E75", sub: "↓ 81% vs baseline",       sc: "#1D9E75" },
        ] as const).map(({ Icon, ib, ic, label, value, vc, sub, sc }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08, duration: 0.3, ease: "easeOut" }}
            style={{ flex: 1, display: "flex", alignItems: "center", gap: 12, padding: "0 20px", borderRight: i < 3 ? "1px solid rgba(255,255,255,0.05)" : "none" }}
          >
            <div style={{ width: 36, height: 36, borderRadius: 8, background: ib, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Icon style={{ width: 16, height: 16, color: ic }} />
            </div>
            <div>
              <p style={{ fontSize: 9, color: "#4b5563", marginBottom: 2, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</p>
              <p style={{ fontSize: 20, fontWeight: 700, color: vc, lineHeight: 1, marginBottom: 2 }}>{value}</p>
              <p style={{ fontSize: 9, color: sc }}>{sub}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* NAV TABS */}
      <div style={{ height: 40, flexShrink: 0, borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "flex-end", padding: "0 16px", gap: 2 }}>
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ height: 38, padding: "0 12px", display: "flex", alignItems: "center", gap: 5, fontSize: 12, fontWeight: active ? 600 : 400, color: active ? "#fff" : "#6b7280", background: "transparent", border: "none", cursor: "pointer", borderBottom: active ? "2px solid #3b82f6" : "2px solid transparent", transition: "color 0.12s, border-color 0.12s" }}>
              {tab.Icon
                ? <tab.Icon style={{ width: 13, height: 13 }} />
                : <span style={{ fontSize: 13 }}>{tab.emoji}</span>}
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* CONTENT AREA */}
      <div style={{ flex: 1, overflow: "hidden", display: "flex" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {activeTab === "threat"      && <ThreatCenterMain selected={selectedInc} setSelected={setSelectedInc} incidents={incidents} />}
              {activeTab === "discover"    && <LogDiscoverMain />}
              {activeTab === "executive"   && <ExecutiveMain />}
              {activeTab === "automation"  && <AutomationMain />}
              {activeTab === "compliance"  && <ComplianceCenterMain />}
              {activeTab === "reports"     && <ReportsMain />}
            </motion.div>
          </AnimatePresence>
        </div>
        <div style={{ width: 340, flexShrink: 0, borderLeft: "1px solid rgba(255,255,255,0.06)", overflowY: "auto", padding: "16px" }}>
          <AnimatePresence mode="wait">
            <motion.div key={`${activeTab}-sb`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {activeTab === "threat"      && <ThreatCenterSidebar />}
              {activeTab === "discover"    && <LogDiscoverSidebar cveList={cveList} />}
              {activeTab === "executive"   && <ExecutiveSidebar />}
              {activeTab === "automation"  && <AutomationSidebar />}
              {activeTab === "compliance"  && <ComplianceCenterSidebar onContactSales={() => setShowSizingModal(true)} />}
              {activeTab === "reports"     && <ReportsSidebar userEmail={userEmail} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* BOTTOM BAR */}
      <div style={{ height: 36, flexShrink: 0, borderTop: "1px solid rgba(255,255,255,0.07)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", background: "#0a0d14" }}>
        <span style={{ fontSize: 11, color: "#374151" }}>Case #IR-2024-0147 · Resolved · 4m 12s</span>
        {/* Commented out per user request
        <button
          onClick={() => setShowModal(true)}
          style={{ fontSize: 11, fontWeight: 600, color: "#3b82f6", background: "transparent", border: "1px solid rgba(59,130,246,0.4)", borderRadius: 6, padding: "4px 12px", cursor: "pointer", transition: "background 0.12s, border-color 0.12s" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(59,130,246,0.1)"; e.currentTarget.style.borderColor = "#3b82f6"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.borderColor = "rgba(59,130,246,0.4)"; }}
        >
          Email Summary Report
        </button>
        */}
      </div>

      {/* EMAIL MODAL */}
      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}
            onClick={(e) => { if (e.target === e.currentTarget) { setShowModal(false); setModalSent(false); } }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.18 }}
              style={{ width: 420, borderRadius: 12, background: "#fff", padding: "28px", position: "relative" }}
            >
              {!modalSent ? (
                <>
                  <button onClick={() => setShowModal(false)} style={{ position: "absolute", top: 16, right: 16, background: "none", border: "none", cursor: "pointer", color: "#9ca3af" }}>
                    <X style={{ width: 18, height: 18 }} />
                  </button>
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: "#111827", marginBottom: 4 }}>Send Security Report</h2>
                  <p style={{ fontSize: 12, color: "#6b7280", marginBottom: 20 }}>Summary of Case #IR-2024-0147</p>

                  <label style={{ fontSize: 11, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>To</label>
                  <input
                    type="email" value={reportEmail} onChange={(e) => setReportEmail(e.target.value)} placeholder="your@email.com"
                    style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1px solid #e5e7eb", fontSize: 13, outline: "none", color: "#111827", boxSizing: "border-box", marginBottom: 18 }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = "#3b82f6"; }}
                    onBlur={(e)  => { e.currentTarget.style.borderColor = "#e5e7eb"; }}
                  />

                  <p style={{ fontSize: 11, fontWeight: 600, color: "#374151", marginBottom: 10 }}>Report includes</p>
                  {REPORT_KEYS.map((key) => (
                    <div key={key} onClick={() => setChecks((p) => ({ ...p, [key]: !p[key] }))}
                      style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, cursor: "pointer" }}>
                      <div style={{ width: 16, height: 16, borderRadius: 4, flexShrink: 0, background: checks[key] ? "#3b82f6" : "#f9fafb", border: `1px solid ${checks[key] ? "#3b82f6" : "#d1d5db"}`, display: "flex", alignItems: "center", justifyContent: "center", transition: "background 0.12s" }}>
                        {checks[key] && <Check style={{ width: 10, height: 10, color: "#fff" }} />}
                      </div>
                      <span style={{ fontSize: 12, color: "#374151" }}>{REPORT_LABELS[key]}</span>
                    </div>
                  ))}

                  <button
                    onClick={handleSendEmailModal}
                    disabled={modalSending}
                    style={{ width: "100%", padding: "12px", borderRadius: 8, background: modalSending ? "#1e3a5f" : "#3b82f6", color: "#fff", fontSize: 13, fontWeight: 600, border: "none", cursor: modalSending ? "default" : "pointer", marginTop: 16, marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                    onMouseEnter={(e) => { if (!modalSending) e.currentTarget.style.background = "#2563eb"; }}
                    onMouseLeave={(e) => { if (!modalSending) e.currentTarget.style.background = "#3b82f6"; }}
                  >
                    {modalSending ? (
                      <><svg width="14" height="14" viewBox="0 0 14 14" style={{ animation: "spin 0.7s linear infinite" }}><circle cx="7" cy="7" r="5" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" /><path d="M7 2 A5 5 0 0 1 12 7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>Sending…</>
                    ) : "Send Report →"}
                  </button>
                  <div style={{ textAlign: "center" }}>
                    <button onClick={() => setShowModal(false)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 12, color: "#9ca3af" }}>Cancel</button>
                  </div>
                </>
              ) : (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: "center", padding: "16px 0" }}>
                  <div style={{ width: 48, height: 48, borderRadius: "50%", background: "#f0fdf4", border: "1px solid #bbf7d0", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                    <Check style={{ width: 22, height: 22, color: "#16a34a" }} />
                  </div>
                  <p style={{ fontSize: 15, fontWeight: 600, color: "#111827", marginBottom: 6 }}>✓ Report sent to your email</p>
                  <p style={{ fontSize: 12, color: "#6b7280" }}>{reportEmail || "your inbox"}</p>
                  <button onClick={() => { setShowModal(false); setModalSent(false); }} style={{ marginTop: 20, background: "none", border: "1px solid #e5e7eb", borderRadius: 8, padding: "8px 20px", fontSize: 12, color: "#6b7280", cursor: "pointer" }}>
                    Close
                  </button>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SIZING QUESTIONNAIRE MODAL */}
      <AnimatePresence>
        {showSizingModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(3, 7, 18, 0.75)",
              backdropFilter: "blur(12px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              zIndex: 9999,
              padding: "20px",
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowSizingModal(false);
                setSizingCompleted(false);
              }
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              style={{
                width: "100%",
                maxWidth: 720,
                borderRadius: 16,
                background: "#080c14",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 10px 10px -5px rgba(0, 0, 0, 0.4)",
                padding: "24px",
                position: "relative",
                display: "flex",
                flexDirection: "column",
                maxHeight: "90vh",
              }}
            >
              <button
                onClick={() => {
                  setShowSizingModal(false);
                  setSizingCompleted(false);
                }}
                style={{
                  position: "absolute",
                  top: 18,
                  right: 18,
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748b",
                  padding: 4,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  zIndex: 10,
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = "#fff"; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = "#64748b"; }}
              >
                <X style={{ width: 20, height: 20 }} />
              </button>

              {!sizingCompleted ? (
                <form onSubmit={handleSizingSubmit} style={{ display: "flex", flexDirection: "column", height: "100%", overflow: "hidden" }}>
                  {/* Header */}
                  <div style={{ marginBottom: 20, paddingRight: 30 }}>
                    <h2 style={{ fontSize: 18, fontWeight: 700, color: "#f8fafc", marginBottom: 4 }}>Cognna Sizing &amp; Infrastructure Assessment</h2>
                    <p style={{ fontSize: 12, color: "#94a3b8" }}>
                      Provide your organization's infrastructure metrics to contact sales and configure custom pricing.
                    </p>
                  </div>

                  {/* Scrollable Form Body */}
                  <div style={{ flex: 1, overflowY: "auto", paddingRight: 8, marginBottom: 20 }}>
                    
                    {/* SECTION 1: COMPANY INFO */}
                    <div style={{ marginBottom: 24 }}>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: "#3d8ef0", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 6, marginBottom: 12 }}>
                        Company Information &amp; Fleet Size
                      </h3>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Company Name *</label>
                          <input
                            type="text"
                            required
                            value={sizingData.companyName}
                            onChange={(e) => setSizingData(prev => ({ ...prev, companyName: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Number of Employees</label>
                          <input
                            type="text"
                            placeholder="e.g. 250"
                            value={sizingData.employeeCount}
                            onChange={(e) => setSizingData(prev => ({ ...prev, employeeCount: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Workstation &amp; Server Endpoints</label>
                          <input
                            type="text"
                            placeholder="e.g. 500"
                            value={sizingData.endpointsCount}
                            onChange={(e) => setSizingData(prev => ({ ...prev, endpointsCount: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Cloud Kubernetes Worker Nodes</label>
                          <input
                            type="text"
                            placeholder="e.g. 45"
                            value={sizingData.workerNodesCount}
                            onChange={(e) => setSizingData(prev => ({ ...prev, workerNodesCount: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* SECTION 2: ENVIRONMENT & CONNECTION */}
                    <div style={{ marginBottom: 24 }}>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: "#3d8ef0", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 6, marginBottom: 12 }}>
                        Environment Specs &amp; Connection
                      </h3>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Environment Scope</label>
                          <select
                            value={sizingData.environmentType}
                            onChange={(e) => setSizingData(prev => ({ ...prev, environmentType: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                          >
                            <option value="On-premises" style={{ background: "#0f172a" }}>On-premises</option>
                            <option value="Cloud" style={{ background: "#0f172a" }}>Cloud</option>
                            <option value="Hybrid" style={{ background: "#0f172a" }}>Hybrid</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>
                            {sizingData.environmentType !== "On-premises" ? "Cloud Providers & Details" : "Environment Details (Optional)"}
                          </label>
                          <input
                            type="text"
                            placeholder={sizingData.environmentType !== "On-premises" ? "e.g. AWS, Azure" : "e.g. HQ datacenter"}
                            value={sizingData.environmentDetails}
                            onChange={(e) => setSizingData(prev => ({ ...prev, environmentDetails: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Connection Type Preference</label>
                          <select
                            value={sizingData.connectionType}
                            onChange={(e) => setSizingData(prev => ({ ...prev, connectionType: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                          >
                            <option value="Secure Internet Connection (TLS)" style={{ background: "#0f172a" }}>Secure Internet Connection (TLS)</option>
                            <option value="Dedicated VPN/IPsec Tunnel" style={{ background: "#0f172a" }}>Dedicated VPN/IPsec Tunnel</option>
                            <option value="Private Cloud Peering" style={{ background: "#0f172a" }}>Private Cloud Peering (if applicable)</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>
                            {sizingData.connectionType === "Dedicated VPN/IPsec Tunnel" ? "No. of IPsec Tunnels Needed *" : "IPsec Tunnels (if applicable)"}
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. 2"
                            required={sizingData.connectionType === "Dedicated VPN/IPsec Tunnel"}
                            value={sizingData.ipsecTunnelsCount}
                            onChange={(e) => setSizingData(prev => ({ ...prev, ipsecTunnelsCount: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Air-Gapped Environment?</label>
                          <select
                            value={sizingData.airGapped}
                            onChange={(e) => setSizingData(prev => ({ ...prev, airGapped: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                          >
                            <option value="No" style={{ background: "#0f172a" }}>No</option>
                            <option value="Yes" style={{ background: "#0f172a" }}>Yes</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Current SIEM / EDR Vendor (Optional)</label>
                          <input
                            type="text"
                            placeholder="e.g. Splunk, Crowdstrike"
                            value={sizingData.currentSiemEdr}
                            onChange={(e) => setSizingData(prev => ({ ...prev, currentSiemEdr: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* SECTION 3: AGENTLESS INTEGRATIONS */}
                    <div style={{ marginBottom: 24, marginTop: 24 }}>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: "#3d8ef0", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 6, marginBottom: 4 }}>
                        Agentless Integrations (Security Log Sources)
                      </h3>
                      <p style={{ fontSize: 11, color: "#64748b", marginBottom: 12 }}>
                        Provide vendor name (e.g. Cisco, Fortinet, F5) for confirmed log sources:
                      </p>
                      
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                        {/* Firewall */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.firewall}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, firewall: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            Firewall
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor name"
                            disabled={!sizingData.integrations.firewall}
                            value={sizingData.integrations.firewall}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, firewall: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.firewall ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.firewall ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* IPS/IDS */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.ipsIds}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, ipsIds: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            IPS/IDS
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor name"
                            disabled={!sizingData.integrations.ipsIds}
                            value={sizingData.integrations.ipsIds}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, ipsIds: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.ipsIds ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.ipsIds ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* Web Apps */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.webApps}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, webApps: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            Web Applications
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor / Framework"
                            disabled={!sizingData.integrations.webApps}
                            value={sizingData.integrations.webApps}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, webApps: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.webApps ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.webApps ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* Database */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.database}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, database: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            Database
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor (e.g. Oracle, MSSQL)"
                            disabled={!sizingData.integrations.database}
                            value={sizingData.integrations.database}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, database: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.database ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.database ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* Domain Controllers */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.domainControllers}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, domainControllers: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            Domain Controllers
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor (e.g. Active Directory)"
                            disabled={!sizingData.integrations.domainControllers}
                            value={sizingData.integrations.domainControllers}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, domainControllers: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.domainControllers ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.domainControllers ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* DNS Server */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.dnsServer}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, dnsServer: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            DNS Server
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor (e.g. Infoblox)"
                            disabled={!sizingData.integrations.dnsServer}
                            value={sizingData.integrations.dnsServer}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, dnsServer: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.dnsServer ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.dnsServer ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* VPN */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.vpn}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, vpn: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            VPN
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor (e.g. FortiClient)"
                            disabled={!sizingData.integrations.vpn}
                            value={sizingData.integrations.vpn}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, vpn: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.vpn ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.vpn ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* WAF */}
                        <div>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.waf}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, waf: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            WAF
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor name"
                            disabled={!sizingData.integrations.waf}
                            value={sizingData.integrations.waf}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, waf: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.waf ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.waf ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>

                        {/* Core Switches / Routers */}
                        <div style={{ gridColumn: "span 2" }}>
                          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 4, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={!!sizingData.integrations.switchesRouters}
                              onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, switchesRouters: e.target.checked ? "Yes" : "" } }))}
                              style={{ accentColor: "#3d8ef0" }}
                            />
                            Core Switches &amp; Routers
                          </label>
                          <input
                            type="text"
                            placeholder="Vendor (e.g. Cisco Nexus, Juniper)"
                            disabled={!sizingData.integrations.switchesRouters}
                            value={sizingData.integrations.switchesRouters}
                            onChange={(e) => setSizingData(prev => ({ ...prev, integrations: { ...prev.integrations, switchesRouters: e.target.value } }))}
                            style={{
                              width: "100%",
                              background: sizingData.integrations.switchesRouters ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.01)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "6px 10px",
                              color: "#fff",
                              fontSize: 12,
                              outline: "none",
                              opacity: sizingData.integrations.switchesRouters ? 1 : 0.4,
                              boxSizing: "border-box",
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* SECTION 4: MONITORING & OPERATIONS REQUIREMENTS */}
                    <div style={{ marginTop: 24 }}>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: "#3d8ef0", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid rgba(255,255,255,0.06)", paddingBottom: 6, marginBottom: 12 }}>
                        Monitoring &amp; Operations Requirements
                      </h3>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Log Retention Period</label>
                          <input
                            type="text"
                            placeholder="e.g. 90 days, 1 year"
                            value={sizingData.retentionPeriod}
                            onChange={(e) => setSizingData(prev => ({ ...prev, retentionPeriod: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Daily Log Ingestion Volume (GB)</label>
                          <input
                            type="text"
                            placeholder="e.g. 150"
                            value={sizingData.dailyIngestionVolume}
                            onChange={(e) => setSizingData(prev => ({ ...prev, dailyIngestionVolume: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Cognna Support Hours Required</label>
                          <input
                            type="text"
                            placeholder="e.g. 24/7 or 8x5"
                            value={sizingData.supportHours}
                            onChange={(e) => setSizingData(prev => ({ ...prev, supportHours: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Cognna EDR Required?</label>
                          <select
                            value={sizingData.edrRequired}
                            onChange={(e) => setSizingData(prev => ({ ...prev, edrRequired: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                          >
                            <option value="No" style={{ background: "#0f172a" }}>No</option>
                            <option value="Yes" style={{ background: "#0f172a" }}>Yes</option>
                          </select>
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Requested DFIR Hours</label>
                          <input
                            type="text"
                            placeholder="e.g. 30 (NCA Min: 30, SAMA: 15)"
                            value={sizingData.dfirHours}
                            onChange={(e) => setSizingData(prev => ({ ...prev, dfirHours: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                            onFocus={(e) => { e.currentTarget.style.borderColor = "#3d8ef0"; }}
                            onBlur={(e) => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.08)"; }}
                          />
                        </div>
                        <div>
                          <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#94a3b8", marginBottom: 6 }}>Log Visibility (Discovery) Required?</label>
                          <select
                            value={sizingData.logVisibilityRequired}
                            onChange={(e) => setSizingData(prev => ({ ...prev, logVisibilityRequired: e.target.value }))}
                            style={{
                              width: "100%",
                              background: "rgba(255,255,255,0.03)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              borderRadius: 6,
                              padding: "8px 12px",
                              color: "#fff",
                              fontSize: 13,
                              outline: "none",
                              boxSizing: "border-box",
                            }}
                          >
                            <option value="No" style={{ background: "#0f172a" }}>No</option>
                            <option value="Yes" style={{ background: "#0f172a" }}>Yes</option>
                          </select>
                        </div>
                      </div>
                    </div>

                  </div>

                  {sizingError && (
                    <div style={{ color: "#ef4444", fontSize: 12, marginBottom: 12, fontWeight: 500 }}>
                      ⚠ {sizingError}
                    </div>
                  )}

                  {/* Form Footer */}
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 12, borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: 16 }}>
                    <button
                      type="button"
                      onClick={() => setShowSizingModal(false)}
                      style={{
                        background: "transparent",
                        border: "1px solid rgba(255,255,255,0.15)",
                        borderRadius: 6,
                        padding: "8px 16px",
                        fontSize: 13,
                        color: "#94a3b8",
                        cursor: "pointer",
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.3)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.15)"; }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={sizingSubmitting}
                      style={{
                        background: "#3d8ef0",
                        border: "none",
                        borderRadius: 6,
                        padding: "8px 20px",
                        fontSize: 13,
                        fontWeight: 600,
                        color: "#fff",
                        cursor: sizingSubmitting ? "default" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                      onMouseEnter={(e) => { if (!sizingSubmitting) e.currentTarget.style.background = "#2563eb"; }}
                      onMouseLeave={(e) => { if (!sizingSubmitting) e.currentTarget.style.background = "#3d8ef0"; }}
                    >
                      {sizingSubmitting ? (
                        <>
                          <svg width="14" height="14" viewBox="0 0 14 14" style={{ animation: "spin 0.7s linear infinite" }}>
                            <circle cx="7" cy="7" r="5" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
                            <path d="M7 2 A5 5 0 0 1 12 7" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                          Submitting…
                        </>
                      ) : (
                        "Submit Sizing Details"
                      )}
                    </button>
                  </div>
                </form>
              ) : (
                /* Success screen */
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ textAlign: "center", padding: "32px 0", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}
                >
                  <div
                    style={{
                      width: 56,
                      height: 56,
                      borderRadius: "50%",
                      background: "rgba(16,185,129,0.1)",
                      border: "1px solid rgba(16,185,129,0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 20,
                    }}
                  >
                    <Check style={{ width: 26, height: 26, color: "#10b981" }} />
                  </div>
                  <h3 style={{ fontSize: 18, fontWeight: 700, color: "#f8fafc", marginBottom: 8 }}>Thank You for Submitting Your Sizing Details!</h3>
                  <p style={{ fontSize: 13, color: "#94a3b8", maxWidth: 460, margin: "0 auto 24px", lineHeight: 1.5 }}>
                    We appreciate you taking the time to share your infrastructure scope with us. Your metrics have been successfully logged in our systems, and a copy has been sent to your inbox. Our sales and engineering teams are already reviewing your requirements and will reach out shortly to design the perfect custom security deployment for your organization!
                  </p>
                  <button
                    onClick={() => {
                      setShowSizingModal(false);
                      setSizingCompleted(false);
                    }}
                    style={{
                      background: "#3d8ef0",
                      border: "none",
                      borderRadius: 6,
                      padding: "10px 24px",
                      fontSize: 13,
                      fontWeight: 600,
                      color: "#fff",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = "#2563eb"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = "#3d8ef0"; }}
                  >
                    Done
                  </button>
                </motion.div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>{/* end CEO dashboard wrapper */}
    </motion.div>
  );
}
