# INVESTIGATE Agent — Onboarding Simulation Enhancement Plan

## Objective
Enhance Stage 4 ("Simulate Incident Response") of the AmplitudeFlow onboarding to better reflect the full INVESTIGATE product feature set. Currently Stage 4 simulates a basic 7-step pipeline and a small evidence table. This plan closes key gaps: attack visual storyline, threat clustering, MITRE-mapped attack timeline reconstruction, multi-layer artifact analysis (cloud/memory/email), and graph-based correlation context.

**Single file to modify:** `app/onboarding/amplitude/AmplitudeFlow.tsx`

---

## Current State (What Exists — Stage 4)

### Left Panel
- **Incident pipeline** — 7 animated steps split into two agent groups:
  - Investigate agent (0–3): Alert Generated, AI Correlation, Threat Validation, Case Created
  - Respond agent (4–6): Asset Isolated, Root Cause Analysis, Resolution
- **Handoff message:** "Investigate → Respond: 7 incidents escalated, 3 closed as false positives"
- **Outcome cards** (appear at step 4): False Positives (3), Real Incidents (7)
- **Expandable "Incident Details":** Compromised Asset, Lateral Movement, IOC Scan, Recommendation, footer attribution line
- "View My Security Operations Center" CTA

### Right Panel (`AgentActivityPanel`)
- Investigate agent header (Running → Complete at step 4)
- Case building log (4 steps with ✓ checkmarks)
- Evidence collected table (5 rows: Source IP, File hash, Process, Lateral hops, MITRE tactic)
- Handoff banner "Case #IR-2024-0147 → Respond agent"
- Respond agent: 5 containment/remediation actions + "Incident resolved · MTTR: 4m 12s"

---

## INVESTIGATE Product Doc — Full Feature List

1. Overview Dashboard
2. Proactive & Automated Threat Hunting (hypothesis-driven, scheduled/real-time, NCA/SAMA compliance)
3. Comprehensive Post-Incident Forensics (root cause, scope determination)
4. Log Investigation Interface (powerful search, NLP via Cena)
5. Multi-Layer Artifact Analysis (logs, memory, cloud, email, network, endpoints, sandbox)
6. Advanced Investigation Tools:
   - **Attack Visual Storylines**
   - **Graph-Based Correlation**
   - **Process Tree Map Analysis**
   - Clear linkage to supporting evidence (explainability)
7. **Threat Clustering** (groups related alerts into campaigns)
8. **Automated Attack Timeline Reconstruction** (MITRE ATT&CK mapped)

---

## GAP ANALYSIS — Implemented vs. Doc

| Feature | Doc | Implemented | Gap |
|---|---|---|---|
| Case building / AI correlation | ✅ | ✅ | None |
| Evidence collection (endpoint) | ✅ | ✅ | None |
| Incident pipeline visualization | ✅ | ✅ | None |
| Handoff to Respond agent | ✅ | ✅ | None |
| False positive differentiation | ✅ | ✅ | None |
| Root cause analysis | ✅ | ✅ | None |
| MTTR metric | ✅ | ✅ | None |
| **Attack Visual Storyline** | ✅ | ❌ | No attack path visualization; a named USP |
| **Threat Clustering** | ✅ | ❌ | No grouping of related alerts into campaigns |
| **MITRE-mapped Attack Timeline** | ✅ | ❌ | Pipeline shows process steps, not chronological attack stages mapped to MITRE |
| **Multi-layer artifacts** (cloud, memory, email, sandbox) | ✅ | ⚠️ Partial | Evidence table is endpoint-only (5 rows); cloud, memory, email, sandbox absent |
| **Graph-Based Correlation** | ✅ | ❌ | No entity relationship graph shown |
| **Process Tree Map** | ✅ | ❌ | No process tree visualization |
| **Threat Hunting** concept | ✅ | ❌ | Investigation is purely reactive; no hunting shown |
| **Explainability / evidence linkage** | ✅ | ⚠️ Partial | Expandable details exist but no explicit "why" reasoning trail |

---

## Changes Required

### 1. Add Attack Storyline Data

**Where:** Add a new constant `ATTACK_STORYLINE` before `AgentActivityPanel`.

```ts
const ATTACK_STORYLINE = [
  { phase: "Initial Access",   detail: "Phishing email → credential harvest",  color: "#a78bfa", mitre: "T1566" },
  { phase: "Execution",        detail: "Malicious macro launched svchost.exe",  color: "#f87171", mitre: "T1059" },
  { phase: "Lateral Movement", detail: "Pass-the-hash — 3 hops to SRV-PAYROLL",color: "#fbbf24", mitre: "T1021" },
  { phase: "C2",               detail: "Beaconing to 185.x.x.x every 60s",     color: "#f97316", mitre: "T1071" },
  { phase: "Exfiltration",     detail: "2.3 GB staged to cloud storage",        color: "#E24B4A", mitre: "T1537" },
];
```

---

### 2. Add Threat Clustering Data

**Where:** Add a new constant `THREAT_CLUSTERS` after `ATTACK_STORYLINE`.

```ts
const THREAT_CLUSTERS = [
  { id: "CLU-001", label: "Credential Theft Campaign", alerts: 4, assets: ["DESKTOP-SRV03", "SRV-PAYROLL"], severity: "CRITICAL" },
  { id: "CLU-002", label: "C2 Beacon Activity",        alerts: 2, assets: ["DESKTOP-SRV03"],               severity: "HIGH"     },
  { id: "CLU-003", label: "Data Staging",              alerts: 1, assets: ["AWS S3"],                      severity: "HIGH"     },
];
```

---

### 3. Expand Multi-Layer Evidence Items

**Where:** Replace the `EVIDENCE_ITEMS` constant with an expanded version covering all artifact layers.

```ts
const EVIDENCE_ITEMS = [
  // Endpoint
  { label: "Source IP",       value: "10.0.0.88",           step: 1, layer: "Endpoint" },
  { label: "File hash",       value: "d41d8cd98f00b204…",   step: 1, layer: "Endpoint" },
  { label: "Process",         value: "svchost.exe (PID 4)", step: 2, layer: "Endpoint" },
  { label: "Lateral hops",    value: "3 hops detected",     step: 2, layer: "Network"  },
  { label: "MITRE tactic",    value: "T1021 — Lateral Mvmt",step: 3, layer: "Endpoint" },
  // NEW — Cloud, Memory, Email, Sandbox
  { label: "Cloud artifact",  value: "S3 PUT — 2.3 GB egress",step: 2, layer: "Cloud"  },
  { label: "Memory artifact", value: "Injected DLL in lsass",  step: 3, layer: "Memory" },
  { label: "Email artifact",  value: "Phishing lure (SHA match)",step: 1, layer: "Email" },
  { label: "Sandbox verdict", value: "MALICIOUS — score 94/100", step: 3, layer: "Sandbox"},
];
```

Update the evidence render inside `AgentActivityPanel` to show the layer badge alongside each row:

```tsx
{EVIDENCE_ITEMS.filter((e) => activeStep >= e.step).map((ev) => (
  <motion.div key={ev.label}
    initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "3px 0" }}
  >
    <span style={{ fontSize: 10, color: "#6b7280" }}>{ev.label}</span>
    <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
      <span style={{
        fontSize: 9, padding: "1px 4px", borderRadius: 3, fontWeight: 600,
        color: ev.layer === "Cloud" ? "#378ADD" : ev.layer === "Memory" ? "#a78bfa" :
               ev.layer === "Email" ? "#c084fc" : ev.layer === "Sandbox" ? "#f97316" :
               ev.layer === "Network" ? "#4ade80" : "#6b7280",
        background: ev.layer === "Cloud" ? "#0e1e30" : ev.layer === "Memory" ? "#1a0e30" :
                    ev.layer === "Email" ? "#1a0e30" : ev.layer === "Sandbox" ? "#1c1007" :
                    ev.layer === "Network" ? "#0d2010" : "rgba(255,255,255,0.05)",
      }}>
        {ev.layer}
      </span>
      <span style={{ fontSize: 10, fontFamily: "monospace", color: "#9ca3af" }}>{ev.value}</span>
    </div>
  </motion.div>
))}
```

---

### 4. Add Attack Visual Storyline to `AgentActivityPanel`

**Where:** After the evidence section and before the handoff banner in `AgentActivityPanel`.

This is the key USP — a linear attack path showing the 5 phases with MITRE tags.

```tsx
<AnimatePresence>
  {activeStep >= 3 && (
    <motion.div key="storyline" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}>
      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
      <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase",
        letterSpacing: "0.06em", marginBottom: 10 }}>Attack visual storyline</p>
      <div style={{ position: "relative" }}>
        {ATTACK_STORYLINE.map((stage, i) => (
          <div key={stage.phase} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 8 }}>
            {/* Connector line */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: stage.color, flexShrink: 0 }} />
              {i < ATTACK_STORYLINE.length - 1 && (
                <div style={{ width: 1, height: 16, background: "rgba(255,255,255,0.08)", margin: "2px 0" }} />
              )}
            </div>
            <div style={{ flex: 1, paddingBottom: i < ATTACK_STORYLINE.length - 1 ? 0 : 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 11, fontWeight: 600, color: stage.color }}>{stage.phase}</span>
                <span style={{ fontSize: 9, fontFamily: "monospace", color: "#4b5563" }}>{stage.mitre}</span>
              </div>
              <span style={{ fontSize: 10, color: "#6b7280" }}>{stage.detail}</span>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  )}
</AnimatePresence>
```

---

### 5. Add Threat Clustering Section to `AgentActivityPanel`

**Where:** After the attack storyline section, still before the handoff banner.

```tsx
<AnimatePresence>
  {activeStep >= 3 && (
    <motion.div key="clusters" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}>
      <div style={{ height: 1, background: "rgba(255,255,255,0.06)", margin: "10px 0" }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          Threat clustering
        </p>
        <span style={{ fontSize: 10, color: "#1D9E75" }}>7 alerts → 3 clusters</span>
      </div>
      {THREAT_CLUSTERS.map((cluster) => (
        <div key={cluster.id} style={{ padding: "5px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: 11, color: "#9ca3af" }}>{cluster.label}</span>
            <span style={{
              fontSize: 10, fontWeight: 600, padding: "1px 5px", borderRadius: 4,
              color: cluster.severity === "CRITICAL" ? "#E24B4A" : "#BA7517",
              background: cluster.severity === "CRITICAL" ? "#2d1212" : "#2a1d0a",
            }}>
              {cluster.severity}
            </span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
            <span style={{ fontSize: 9, color: "#4b5563" }}>{cluster.assets.join(", ")}</span>
            <span style={{ fontSize: 9, color: "#4b5563" }}>{cluster.alerts} alerts</span>
          </div>
        </div>
      ))}
    </motion.div>
  )}
</AnimatePresence>
```

---

### 6. Update Left Panel Expandable Incident Details to Show MITRE-Mapped Timeline

**Where:** Replace the expandable `motion.div` content inside Stage4's "Investigate toggle" section.

**Current content:** 4 monospace lines (Compromised Asset, Lateral Movement, IOC Scan, Recommendation) + attribution footer.

**Replace with** a richer view that includes the MITRE-mapped attack timeline + artifact counts + reasoning trail:

```tsx
<div className="mt-3 p-4 rounded-xl bg-red-500/5 border border-red-500/15 space-y-3 text-xs font-mono">

  {/* Attack timeline with MITRE */}
  <p className="text-slate-400 font-sans font-semibold text-[11px] uppercase tracking-wide mb-1">
    Attack Timeline (MITRE ATT&amp;CK)
  </p>
  {ATTACK_STORYLINE.map((s) => (
    <div key={s.phase} className="flex items-start gap-2">
      <span style={{ fontSize: 9, fontWeight: 600, padding: "1px 5px", borderRadius: 4,
        color: s.color, background: `${s.color}20`, flexShrink: 0, marginTop: 1 }}>
        {s.mitre}
      </span>
      <div>
        <span style={{ color: s.color, fontSize: 11, fontWeight: 600 }}>{s.phase}: </span>
        <span className="text-white">{s.detail}</span>
      </div>
    </div>
  ))}

  <div className="border-t border-white/5 pt-3 space-y-1">
    <p className="text-red-300">Compromised Asset: <span className="text-white">DESKTOP-SRV03</span></p>
    <p className="text-amber-300">Scope: <span className="text-white">3 assets affected, 1 campaign identified</span></p>
    <p className="text-blue-300">Artifacts: <span className="text-white">Endpoint · Cloud · Memory · Email · Sandbox</span></p>
    <p className="text-green-300">Root Cause: <span className="text-white">CVE-2024-1234 exploited via phishing lure</span></p>
  </div>

  <p style={{ fontSize: 11, color: "#999", marginTop: 12, borderTop: "0.5px solid #333", paddingTop: 8 }}>
    Case built by Investigate agent in 87s · 9 artifacts correlated · evidence trail attached
  </p>
</div>
```

---

### 7. Add Threat Hunting Flavor to the Left Panel Header

**Where:** In `Stage4`'s left panel, update the step label for the Investigate agent group header from "Investigate agent" to add a hunting context note.

Replace:
```tsx
<p style={{
  fontSize: 11, fontWeight: 500, marginBottom: 8, transition: "color 0.3s",
  color: activeStep < 4 ? "#D85A30" : "#666",
}}>
  Investigate agent
</p>
```

With:
```tsx
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
  <p style={{ fontSize: 11, fontWeight: 500, transition: "color 0.3s",
    color: activeStep < 4 ? "#D85A30" : "#666" }}>
    Investigate agent
  </p>
  {activeStep < 4 && (
    <span style={{ fontSize: 9, color: "#D85A30", fontFamily: "monospace" }}>
      hunting active
    </span>
  )}
</div>
```

---

## Summary of All Changes

| # | What | Where in file |
|---|------|---------------|
| 1 | Add `ATTACK_STORYLINE` constant (5 MITRE-mapped attack phases) | New constant before `AgentActivityPanel` |
| 2 | Add `THREAT_CLUSTERS` constant (3 alert clusters) | New constant after `ATTACK_STORYLINE` |
| 3 | Expand `EVIDENCE_ITEMS` to 9 rows covering Endpoint, Network, Cloud, Memory, Email, Sandbox | `EVIDENCE_ITEMS` constant |
| 4 | Render layer badge (Cloud/Memory/Email/Sandbox) on each evidence row | Inside `AgentActivityPanel` evidence render |
| 5 | Add "Attack Visual Storyline" section to `AgentActivityPanel` (revealed at step 3) | Inside `AgentActivityPanel` JSX, after evidence |
| 6 | Add "Threat Clustering" section to `AgentActivityPanel` (revealed at step 3) | Inside `AgentActivityPanel` JSX, after storyline |
| 7 | Replace expandable Incident Details with MITRE-mapped timeline + artifact list | Inside `Stage4` expandable toggle JSX |
| 8 | Add "hunting active" tag next to Investigate agent group header | Inside `Stage4` left panel group header |

---

## Verification Steps

1. Run `npm run dev`
2. Navigate to the onboarding flow and advance to Stage 4 ("Simulate Incident Response")
3. Wait for the pipeline to reach step 3 (Case Created) — confirm the right panel shows:
   - Evidence table with 9 rows and layer badges (Cloud, Memory, Email, Sandbox visible)
   - "Attack visual storyline" section with 5 phases connected by a vertical line, MITRE tags on the right
   - "Threat clustering" section with 3 cluster rows (CLU-001/002/003) and severity badges
4. Confirm the Investigate agent group header shows "hunting active" in mono text while steps 0–3 are in progress
5. Click "Investigate Incident Details" — confirm the expandable section shows the full MITRE-mapped timeline (T1566, T1059, T1021, T1071, T1537) and artifact line (Endpoint · Cloud · Memory · Email · Sandbox)
6. Wait for pipeline to complete — confirm the handoff banner and Respond agent section still appear correctly
7. Run `npx tsc --noEmit` — must return zero errors
