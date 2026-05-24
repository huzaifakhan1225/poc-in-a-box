# DETECT Agent — Onboarding Simulation Enhancement Plan

## Objective
Enhance Stage 3 ("Analyze Events & Logs") of the AmplitudeFlow onboarding to better reflect the full DETECT product feature set. Currently Stage 3 simulates basic log ingestion and a noise-reduction funnel. This plan closes key gaps: multi-vector threat coverage, MITRE ATT&CK mapping, threat intelligence visualization, Microsoft ecosystem sources, AI-driven automated tuning, and detection rules library context.

**Single file to modify:** `app/onboarding/amplitude/AmplitudeFlow.tsx`

---

## Current State (What Exists — Stage 3)

### Left Panel
- Terminal-style log display with 6 `[DETECT]` lines (Windows auth, DNS, threat intel, correlation, baseline, severity scoring)
- 4 metric cards: Events Collected (12,847), Logs Correlated (3,291), Threats Identified (7), Assets Reporting (328)
- Live Event Feed: 5 timeline events (DNS anomaly, auth spike, firewall block, lateral movement, baseline deviation)
- "Start Threat Analysis" CTA (enabled after 4 log lines appear)

### Right Panel (DetectPanel)
- Header: "Detect agent" · "400+ rules running" · pulsing amber/green status dot
- **Detection layers active:** Behavioral analysis (73%), Rule-based detection (91%), ML anomaly scoring (58%), Threat intel matching (34%)
- **Threat scoring:** CRITICAL (7), HIGH (3), MEDIUM (12)
- **Detection feed:** 6 scrolling alert rows with CRIT/HIGH/MED labels
- **Noise reduction funnel:** 12,847 → 3,291 → 127 → 22 → 7 confirmed threats
- "99.9% noise filtered" callout
- "7 threats confirmed — passing to Investigate agent" callout

---

## DETECT Product Doc — Full Feature List

1. Overview Dashboard
2. High-Fidelity OOTB Detections (curated library, Atomic Red Team validation, continuous testing)
3. Multi-Layered Detection Engine (scenario-based, ML, Behavioral Signature-Based Learning, statistical)
4. Context-Enriched Detection (uses Context Layer to reduce false positives)
5. Integrated Threat Intelligence (global feeds, COGNNA research, **Threat Intelligence Map**)
6. Detection Rules Library & Automated Tuning (AI-driven tuning, false positive pattern analysis)
7. Comprehensive Threat Coverage (endpoint, **cloud**, **identity**, network, **email**)
8. AI-Powered Alert Processing (agentic lifecycle: gather, enrich, validate, score, verdict)

---

## GAP ANALYSIS — Implemented vs. Doc

| Feature | Doc | Implemented | Gap |
|---|---|---|---|
| Multi-layered detection (behavioral, ML, rule-based, threat intel) | ✅ | ✅ | None — well shown |
| Noise reduction / false positive filtering | ✅ | ✅ | None |
| Threat severity scoring (CRIT/HIGH/MED) | ✅ | ✅ | None |
| Agentic processing concept (detect → investigate) | ✅ | ✅ | None |
| **MITRE ATT&CK mapping** | implied | ❌ | No ATT&CK technique tags on any alert or event |
| **Threat Intelligence Map** | ✅ | ❌ | Only a "34% threat intel matching" bar; no geo/IOC visualization |
| **Email threat detection** | ✅ | ❌ | No email source in log lines or detection feed |
| **Cloud threat detection** | ✅ | ❌ | No cloud alert in log lines or event feed (especially after Stage 2 now includes cloud assets) |
| **Identity threat detection** | ✅ | ⚠️ Partial | Auth spike event exists but no identity-specific framing |
| **Microsoft ecosystem sources** | ✅ | ❌ | Sentinel, Defender for Endpoint not referenced anywhere |
| **Detection rules library** | ✅ | ❌ | "400+ rules running" header text only; no rule count breakdown or library context |
| **AI-driven automated tuning** | ✅ | ❌ | Not visualized; a key USP of the product |
| **Validated detections (Atomic Red Team)** | ✅ | ❌ | Not referenced |
| **Comprehensive vector coverage** | ✅ | ⚠️ Partial | Endpoint + network shown; cloud + identity + email absent |

---

## Changes Required

### 1. Update LOG_LINES to Cover All Threat Vectors

**Where:** Replace the `LOG_LINES` constant.

```ts
const LOG_LINES = [
  "[DETECT] Windows authentication logs received — 328 endpoints reporting",
  "[DETECT] Microsoft Defender for Endpoint telemetry ingested",
  "[DETECT] DNS anomalies detected — 3 suspicious queries flagged",
  "[DETECT] Cloud API anomaly — unusual AWS S3 access pattern",
  "[DETECT] Email threat detected — phishing payload in attachment (SHA-256 matched)",
  "[DETECT] Threat intelligence matched — 2 IOCs against global feeds",
  "[DETECT] Correlating suspicious behavior across 4 attack vectors…",
  "[DETECT] Behavioral baseline computed — 7 deviations scored CRITICAL",
];
```

---

### 2. Update EVENT_TIMELINE to Include Cloud, Email, and Identity Events

**Where:** Replace the `EVENT_TIMELINE` constant.

```ts
const EVENT_TIMELINE = [
  { ago: "1 min ago",  text: "DNS anomaly detected on DESKTOP-SRV03",               vector: "Network"  },
  { ago: "3 min ago",  text: "Auth spike — 47 failed logins from 10.0.0.88",         vector: "Identity" },
  { ago: "5 min ago",  text: "Firewall blocked outbound to 185.x.x.x (C2 beacon)",   vector: "Network"  },
  { ago: "7 min ago",  text: "AWS S3 exfil attempt — 2.3 GB unusual egress",         vector: "Cloud"    },
  { ago: "9 min ago",  text: "Phishing email bypassed filter — malicious link opened",vector: "Email"    },
  { ago: "12 min ago", text: "Lateral movement detected — 3 hops across subnet",     vector: "Endpoint" },
];
```

Update the Live Event Feed render in `Stage3`'s left panel to show the vector tag alongside each event:

```tsx
{EVENT_TIMELINE.map((ev, i) => (
  <motion.div
    key={i}
    initial={{ opacity: 0, x: -8 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: i * 0.15 }}
    className="flex items-start gap-3 px-4 py-2.5"
  >
    <span className="text-[10px] text-slate-600 font-mono shrink-0 pt-0.5 w-16">{ev.ago}</span>
    <span className="text-xs text-slate-400 flex-1">{ev.text}</span>
    <span style={{
      fontSize: 9, fontWeight: 600, padding: "1px 5px", borderRadius: 4, flexShrink: 0,
      background: ev.vector === "Cloud" ? "#0e1e30" : ev.vector === "Email" ? "#1a0e30" :
                  ev.vector === "Identity" ? "#2a1d0a" : "rgba(255,255,255,0.05)",
      color: ev.vector === "Cloud" ? "#378ADD" : ev.vector === "Email" ? "#a78bfa" :
             ev.vector === "Identity" ? "#BA7517" : "#6b7280",
    }}>
      {ev.vector}
    </span>
  </motion.div>
))}
```

---

### 3. Add MITRE ATT&CK Data

**Where:** Add a new constant `MITRE_TAGS` after `EVENT_TIMELINE`.

```ts
const MITRE_TAGS = [
  { id: "T1078", name: "Valid Accounts",        tactic: "Initial Access",    count: 3 },
  { id: "T1021", name: "Remote Services",       tactic: "Lateral Movement",  count: 2 },
  { id: "T1071", name: "App Layer Protocol",    tactic: "C2",                count: 2 },
  { id: "T1566", name: "Phishing",              tactic: "Initial Access",    count: 1 },
  { id: "T1537", name: "Cloud Data Transfer",   tactic: "Exfiltration",      count: 1 },
];
```

---

### 4. Add Threat Intelligence Origins Data

**Where:** Add a new constant `THREAT_INTEL_ORIGINS` after `MITRE_TAGS`.

```ts
const THREAT_INTEL_ORIGINS = [
  { country: "Russia",        iocs: 4, type: "C2 Infrastructure" },
  { country: "North Korea",   iocs: 2, type: "APT Group (Lazarus)" },
  { country: "China",         iocs: 1, type: "Spear Phishing Campaign" },
  { country: "Iran",          iocs: 1, type: "Ransomware Infrastructure" },
];
```

---

### 5. Update DETECT_FEED to Include MITRE Tags and Vector Labels

**Where:** Replace the `DETECT_FEED` constant.

```ts
const DETECT_FEED = [
  { sev: "CRIT", text: "Lateral movement — DESKTOP-SRV03",   ago: "just now", mitre: "T1021", vector: "Endpoint" },
  { sev: "HIGH", text: "Brute force attempt — 47 failures",  ago: "12s ago",  mitre: "T1078", vector: "Identity" },
  { sev: "CRIT", text: "IOC match — known C2 beacon",        ago: "28s ago",  mitre: "T1071", vector: "Network"  },
  { sev: "MED",  text: "Unusual S3 egress — 2.3 GB",         ago: "41s ago",  mitre: "T1537", vector: "Cloud"    },
  { sev: "HIGH", text: "Phishing link opened — user at risk", ago: "55s ago",  mitre: "T1566", vector: "Email"    },
  { sev: "MED",  text: "DNS tunneling pattern detected",      ago: "2m ago",   mitre: "T1071", vector: "Network"  },
];
```

Update the detection feed render inside `DetectPanel` to show the MITRE tag:

```tsx
{[...DETECT_FEED, ...DETECT_FEED].map((ev, i) => {
  const s = SEV_STYLES[ev.sev];
  return (
    <motion.div key={i}
      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: (i % DETECT_FEED.length) * 0.9 }}
      style={{ display: "flex", alignItems: "center", gap: 6,
        padding: "5px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}
    >
      <span style={{ fontSize: 10, fontWeight: 600, padding: "1px 5px",
        borderRadius: 4, background: s.bg, color: s.color, flexShrink: 0 }}>
        {ev.sev}
      </span>
      <span style={{ fontSize: 11, color: "#9ca3af", flex: 1 }}>{ev.text}</span>
      <span style={{ fontSize: 9, color: "#4b5563", fontFamily: "monospace", flexShrink: 0 }}>{ev.mitre}</span>
    </motion.div>
  );
})}
```

---

### 6. Update DetectPanel Header to Show Rules Context and Tuning Stat

**Where:** Replace the header block at the top of `DetectPanel`.

```tsx
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
  <span style={{ fontSize: 12, fontWeight: 500, color: "#BA7517" }}>Detect agent</span>
  <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11,
    color: isComplete ? "#1D9E75" : "#BA7517" }}>
    <span style={{ width: 6, height: 6, borderRadius: "50%",
      background: isComplete ? "#1D9E75" : "#BA7517",
      animation: isComplete ? "none" : "agentPulse 1.4s ease-in-out infinite" }} />
    {isComplete ? "Complete" : "Scanning"}
  </span>
</div>
{/* NEW: rules + tuning line */}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
  <span style={{ fontSize: 10, color: "#4b5563" }}>412 rules active · 99.2% validated</span>
  <span style={{ fontSize: 10, color: "#1D9E75" }}>3 auto-tuned</span>
</div>
```

---

### 7. Add Threat Coverage Section to DetectPanel

**Where:** Inside `DetectPanel`, add a new section after the detection layers section (after `showSection1` block, before the first divider for `showSection2`).

This section shows which attack vectors are being monitored.

```tsx
<AnimatePresence>
  {showSection1 && (
    <motion.div key="coverage-vectors"
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      style={{ marginBottom: 10 }}>
      <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
        letterSpacing: "0.06em", marginBottom: 8 }}>Threat vectors covered</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
        {[
          { label: "Endpoint", color: "#60a5fa" },
          { label: "Cloud",    color: "#378ADD" },
          { label: "Identity", color: "#BA7517" },
          { label: "Network",  color: "#4ade80" },
          { label: "Email",    color: "#a78bfa" },
        ].map((v) => (
          <span key={v.label} style={{
            fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20,
            border: `1px solid ${v.color}40`, background: `${v.color}15`, color: v.color,
          }}>
            {v.label}
          </span>
        ))}
      </div>
    </motion.div>
  )}
</AnimatePresence>
```

---

### 8. Add MITRE ATT&CK Section to DetectPanel

**Where:** Inside `DetectPanel`, add after the threat scoring section (`showSection2` block), before the detection feed.

```tsx
<AnimatePresence>
  {showSection2 && (
    <motion.div key="mitre"
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}>
      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
      <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
        letterSpacing: "0.06em", marginBottom: 8 }}>MITRE ATT&CK techniques</p>
      {MITRE_TAGS.map((t) => (
        <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 6,
          padding: "3px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
          <span style={{ fontSize: 10, fontFamily: "monospace", color: "#BA7517",
            background: "#2a1d0a", padding: "1px 5px", borderRadius: 4, flexShrink: 0 }}>
            {t.id}
          </span>
          <span style={{ fontSize: 10, color: "#9ca3af", flex: 1 }}>{t.name}</span>
          <span style={{ fontSize: 10, color: "#6b7280", flexShrink: 0 }}>{t.tactic}</span>
          <span style={{ fontSize: 10, color: "#fff", fontWeight: 500, minWidth: 12,
            textAlign: "right", flexShrink: 0 }}>{t.count}</span>
        </div>
      ))}
    </motion.div>
  )}
</AnimatePresence>
```

---

### 9. Add Threat Intelligence Origins Section to DetectPanel

**Where:** Inside `DetectPanel`, add after the MITRE section (still gated on `showSection2`).

```tsx
<AnimatePresence>
  {showSection2 && (
    <motion.div key="intel-origins"
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.4 }}>
      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
      <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
        letterSpacing: "0.06em", marginBottom: 8 }}>Threat intelligence origins</p>
      {THREAT_INTEL_ORIGINS.map((origin) => (
        <div key={origin.country} style={{ display: "flex", justifyContent: "space-between",
          alignItems: "center", padding: "4px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
          <span style={{ fontSize: 11, color: "#9ca3af" }}>{origin.country}</span>
          <span style={{ fontSize: 10, color: "#6b7280", flex: 1, textAlign: "center" }}>{origin.type}</span>
          <span style={{ fontSize: 11, fontWeight: 500, color: "#E24B4A",
            background: "#2d1212", padding: "1px 6px", borderRadius: 4 }}>
            {origin.iocs} IOC{origin.iocs > 1 ? "s" : ""}
          </span>
        </div>
      ))}
      <p style={{ fontSize: 10, color: "#4b5563", marginTop: 6 }}>
        Sourced from COGNNA research + 3 global threat feeds
      </p>
    </motion.div>
  )}
</AnimatePresence>
```

---

### 10. Add AI Auto-Tuning Callout to DetectPanel (after noise funnel)

**Where:** Inside `DetectPanel`, after the `showNoiseStat` callout at the bottom of `showSection4`.

```tsx
<AnimatePresence>
  {showNoiseStat && (
    <motion.div key="autotuning"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      transition={{ duration: 0.3, delay: 0.4 }}
      style={{ marginTop: 8, padding: "6px 10px", borderRadius: 8,
        border: "1px solid rgba(29,158,117,0.25)", background: "rgba(29,158,117,0.06)",
        fontSize: 11, color: "#1D9E75" }}>
      <span style={{ fontWeight: 600 }}>AI auto-tuning active</span>
      {" — "}3 rules adjusted this session · false positive rate ↓ 14%
    </motion.div>
  )}
</AnimatePresence>
```

---

### 11. Update Left Panel LOG_LINES Trigger Timing

The left panel currently shows 6 log lines with state triggers at lines 3 and 5. With 8 lines now, update the trigger indices in `Stage3`'s `useEffect`:

```ts
useEffect(() => {
  let i = 0;
  const id = setInterval(() => {
    if (i < LOG_LINES.length) {
      setLines((prev) => [...prev, LOG_LINES[i]]);
      if (i === 4) setShowMetrics(true);         // was: i === 3
      if (i === 7) {                              // was: i === 5
        setTimeout(() => setShowPassingLine(true), 300);
        setTimeout(() => setShowTimeline(true), 600);
      }
      i++;
    } else {
      clearInterval(id);
    }
  }, 600);
  return () => clearInterval(id);
}, []);
```

Also update the CTA readiness gate:
```ts
const ctaReady = lines.length >= 5;   // was: >= 4
```

---

## Summary of All Changes

| # | What | Where in file |
|---|------|---------------|
| 1 | Add cloud, email, identity to `LOG_LINES` (8 lines) | `LOG_LINES` constant |
| 2 | Add vector tags to `EVENT_TIMELINE` (6 events) | `EVENT_TIMELINE` constant |
| 3 | Render vector tag badges in left panel event feed | `Stage3` Live Event Feed render |
| 4 | Add `MITRE_TAGS` constant | New constant after `EVENT_TIMELINE` |
| 5 | Add `THREAT_INTEL_ORIGINS` constant | New constant after `MITRE_TAGS` |
| 6 | Add MITRE tags + vector field to `DETECT_FEED` | `DETECT_FEED` constant |
| 7 | Render MITRE tag in detection feed rows | Inside `DetectPanel` detection feed render |
| 8 | Update DetectPanel header to show rules count, validated %, auto-tuned count | Top of `DetectPanel` JSX |
| 9 | Add "Threat vectors covered" pill row | Inside `DetectPanel` after detection layers |
| 10 | Add MITRE ATT&CK section | Inside `DetectPanel` after threat scoring |
| 11 | Add Threat Intelligence Origins section | Inside `DetectPanel` after MITRE section |
| 12 | Add AI Auto-Tuning callout | Inside `DetectPanel` after noise funnel |
| 13 | Update `useEffect` trigger indices for 8 log lines | `Stage3` component |
| 14 | Update `ctaReady` gate threshold | `Stage3` component |

---

## Verification Steps

1. Run `npm run dev`
2. Navigate to the onboarding flow and advance to Stage 3 ("Analyze Events & Logs")
3. Confirm the terminal shows 8 log lines including cloud API anomaly and phishing email entries
4. Confirm the Live Event Feed shows 6 events with vector tags (Cloud, Email, Identity, Network, Endpoint) in colored badges
5. Confirm the right panel (DetectPanel) header shows "412 rules active · 99.2% validated" and "3 auto-tuned"
6. Confirm the "Threat vectors covered" pill row appears (Endpoint, Cloud, Identity, Network, Email)
7. Confirm MITRE ATT&CK section appears with 5 technique rows including T1021, T1078, T1566, T1537
8. Confirm Threat Intelligence Origins section shows 4 country rows with IOC counts
9. Confirm detection feed rows show the MITRE technique ID (e.g., T1021) on the right
10. Confirm AI auto-tuning callout appears below the noise funnel
11. Run `npx tsc --noEmit` — must return zero errors
