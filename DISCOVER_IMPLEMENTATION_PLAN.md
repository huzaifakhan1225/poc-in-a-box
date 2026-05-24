# DISCOVER Agent — Onboarding Simulation Enhancement Plan

## Objective
Enhance the Stage 2 ("Connect Assets") section of the AmplitudeFlow onboarding to better reflect the full DISCOVER product feature set. Currently, Stage 2 only simulates basic on-premises asset connection. This plan closes the key gaps: cloud assets, asset criticality classification, vulnerability intelligence, user identity visibility, and shadow IT discovery.

**Single file to modify:** `app/onboarding/amplitude/AmplitudeFlow.tsx`

---

## Current State (What Exists)

Stage 2 has:
- `ASSET_GROUPS` — 2 groups, 8 assets (Endpoint Assets + Security Infrastructure)
- `SCAN_SOURCES` — 6 scanning sources
- `ASSET_ROWS` — 4 count rows in the panel
- `TOPO_NODES` / `TOPO_EDGES` — SVG topology with 9 nodes
- `DiscoverPanel` — right panel showing scanning sources, asset counts, topology
- `Stage2` — two-column layout with asset selection on left, DiscoverPanel on right

---

## Changes Required

### 1. Add Cloud Infrastructure Asset Group

**Where:** Append to the `ASSET_GROUPS` constant.

```ts
const ASSET_GROUPS = [
  {
    label: "Endpoint Assets",
    items: [
      { id: "windows", label: "Windows Workstations", detail: "328 endpoints discovered" },
      { id: "linux",   label: "Linux Servers",        detail: "14 servers connected" },
      { id: "mac",     label: "Mac Devices",          detail: "47 devices detected" },
      { id: "dc",      label: "Domain Controllers",   detail: "3 controllers linked" },
    ],
  },
  {
    label: "Security Infrastructure",
    items: [
      { id: "firewall", label: "Firewall / WAF",   detail: "Firewall logs streaming" },
      { id: "ids",      label: "IDS / IPS",        detail: "Intrusion rules loaded" },
      { id: "dns",      label: "DNS",              detail: "DNS traffic captured" },
      { id: "ad",       label: "Active Directory", detail: "7,241 objects synced" },
    ],
  },
  // NEW GROUP:
  {
    label: "Cloud Infrastructure",
    items: [
      { id: "aws",   label: "AWS EC2 / S3",   detail: "12 instances + 8 buckets found" },
      { id: "azure", label: "Azure VMs",      detail: "6 virtual machines discovered" },
      { id: "saas",  label: "SaaS / Shadow IT", detail: "7 unmanaged apps detected" },
    ],
  },
];
```

---

### 2. Update SCAN_SOURCES to Include Cloud and Shadow IT

**Where:** Update the `SCAN_SOURCES` constant.

```ts
const SCAN_SOURCES = [
  { key: "endpoint",   label: "Endpoint logs",    assetIds: ["windows", "mac"] },
  { key: "iam",        label: "IAM / Identity",   assetIds: ["dc"] },
  { key: "network",    label: "Network traffic",  assetIds: ["dns", "firewall"] },
  { key: "intrusion",  label: "Intrusion data",   assetIds: ["ids"] },
  { key: "server",     label: "Server telemetry", assetIds: ["linux"] },
  { key: "directory",  label: "Directory objects",assetIds: ["ad"] },
  // NEW:
  { key: "cloud",      label: "Cloud APIs",       assetIds: ["aws", "azure"] },
  { key: "shadowit",   label: "Shadow IT scan",   assetIds: ["saas"] },
];
```

---

### 3. Update ASSET_ROWS to Include Cloud Counts

**Where:** Update the `ASSET_ROWS` constant.

```ts
const ASSET_ROWS: { ids: string[]; label: string; totals: Record<string, number> }[] = [
  { ids: ["windows", "mac"], label: "endpoints",           totals: { windows: 328, mac: 47 } },
  { ids: ["linux"],          label: "servers",             totals: { linux: 14 } },
  { ids: ["ad"],             label: "directory objects",   totals: { ad: 7241 } },
  { ids: ["dc"],             label: "domain controllers",  totals: { dc: 3 } },
  // NEW:
  { ids: ["aws"],            label: "cloud instances",     totals: { aws: 20 } },
  { ids: ["azure"],          label: "virtual machines",    totals: { azure: 6 } },
  { ids: ["saas"],           label: "unmanaged SaaS apps", totals: { saas: 7 } },
];
```

---

### 4. Update TOPO_NODES and TOPO_EDGES to Include Cloud Node

**Where:** Update `TOPO_NODES` and `TOPO_EDGES`.

Add a cloud-platform node (distinct from the existing generic "cloud" entry point node) and connect it:

```ts
const TOPO_NODES = [
  { id: "cloud",  cx: 140, cy: 18,  color: "#38bdf8", label: "CL", assetTrigger: null as string | null       },
  { id: "fw",     cx: 140, cy: 58,  color: "#fbbf24", label: "FW", assetTrigger: "firewall" as string | null },
  { id: "srv1",   cx:  60, cy: 100, color: "#2dd4bf", label: "SV", assetTrigger: "linux"   as string | null },
  { id: "srv2",   cx: 220, cy: 100, color: "#2dd4bf", label: "SV", assetTrigger: "linux"   as string | null },
  { id: "db",     cx: 140, cy: 100, color: "#a78bfa", label: "DB", assetTrigger: "ad"      as string | null },
  { id: "net",    cx:  60, cy: 145, color: "#4ade80", label: "NT", assetTrigger: "dns"     as string | null },
  { id: "auth",   cx: 140, cy: 145, color: "#f87171", label: "AU", assetTrigger: "dc"      as string | null },
  { id: "ep",     cx: 220, cy: 145, color: "#60a5fa", label: "EP", assetTrigger: "windows" as string | null },
  // NEW:
  { id: "awsnode",cx: 260, cy: 58,  color: "#f97316", label: "AW", assetTrigger: "aws"     as string | null },
];

const TOPO_EDGES = [
  { from: "cloud",   to: "fw"      },
  { from: "fw",      to: "srv1"    },
  { from: "fw",      to: "db"      },
  { from: "fw",      to: "srv2"    },
  { from: "srv1",    to: "net"     },
  { from: "db",      to: "auth"    },
  { from: "srv2",    to: "ep"      },
  // NEW:
  { from: "cloud",   to: "awsnode" },
];
```

---

### 5. Add Asset Criticality Data

**Where:** Add a new constant `ASSET_CRITICALITY` after `TOPO_EDGES`.

```ts
const ASSET_CRITICALITY: Record<string, { level: "CRITICAL" | "HIGH" | "MEDIUM"; color: string; bg: string }> = {
  windows:  { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  linux:    { level: "CRITICAL", color: "#E24B4A", bg: "#2d1212" },
  mac:      { level: "MEDIUM",   color: "#378ADD", bg: "#0e1e30" },
  dc:       { level: "CRITICAL", color: "#E24B4A", bg: "#2d1212" },
  firewall: { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  ids:      { level: "MEDIUM",   color: "#378ADD", bg: "#0e1e30" },
  dns:      { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  ad:       { level: "CRITICAL", color: "#E24B4A", bg: "#2d1212" },
  aws:      { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
  azure:    { level: "MEDIUM",   color: "#378ADD", bg: "#0e1e30" },
  saas:     { level: "HIGH",     color: "#BA7517", bg: "#2a1d0a" },
};
```

---

### 6. Add Vulnerability Intelligence Data

**Where:** Add a new constant `TOP_VULNERABILITIES` after `ASSET_CRITICALITY`.

```ts
const TOP_VULNERABILITIES = [
  { cve: "CVE-2024-1234", asset: "DESKTOP-SRV03",  severity: "CRITICAL", score: "9.8" },
  { cve: "CVE-2024-5678", asset: "linux-srv-02",   severity: "HIGH",     score: "7.5" },
  { cve: "CVE-2023-9101", asset: "AWS EC2 i-04f",  severity: "HIGH",     score: "7.2" },
];
```

---

### 7. Update Asset Cards to Show Criticality Badge After Selection

**Where:** Inside `Stage2`'s asset card render loop (the `group.items.map` block).

After a card is selected (`sel === true`), show the criticality badge below the green detail text.

**Change this section:**
```tsx
{sel && !connecting && <p className="text-xs text-green-400 mt-1 font-mono">✓ {asset.detail}</p>}
```

**Replace with:**
```tsx
{sel && !connecting && (
  <>
    <p className="text-xs text-green-400 mt-1 font-mono">✓ {asset.detail}</p>
    {ASSET_CRITICALITY[asset.id] && (
      <span style={{
        display: "inline-block", marginTop: 4, fontSize: 10, fontWeight: 600,
        padding: "1px 6px", borderRadius: 4,
        color: ASSET_CRITICALITY[asset.id].color,
        background: ASSET_CRITICALITY[asset.id].bg,
      }}>
        {ASSET_CRITICALITY[asset.id].level}
      </span>
    )}
  </>
)}
```

---

### 8. Update DiscoverPanel to Show Vulnerability Intelligence, User Identity, and Shadow IT Sections

**Where:** Inside the `DiscoverPanel` component, after the topology section.

Add three new sections at the bottom of the panel, each revealed progressively based on the number of selected assets:

#### 8a. User Identity Section (show when `ad` or `dc` is in `selected`)

```tsx
{/* User Identity */}
{(selected.includes("ad") || selected.includes("dc")) && (
  <motion.div
    key="identity"
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    style={{ marginTop: 12 }}
  >
    <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />
    <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
      User identity
    </p>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
      <span style={{ fontSize: 11, color: "#9ca3af" }}>User accounts</span>
      <span style={{ fontSize: 11, fontWeight: 500, color: "#fff" }}>1,204</span>
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
      <span style={{ fontSize: 11, color: "#9ca3af" }}>Privileged accounts</span>
      <span style={{ fontSize: 11, fontWeight: 500, color: "#E24B4A" }}>43</span>
    </div>
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <span style={{ fontSize: 11, color: "#9ca3af" }}>Stale accounts (&gt;90d)</span>
      <span style={{ fontSize: 11, fontWeight: 500, color: "#BA7517" }}>17</span>
    </div>
  </motion.div>
)}
```

#### 8b. Shadow IT Section (show when `saas` is in `selected`)

```tsx
{/* Shadow IT */}
{selected.includes("saas") && (
  <motion.div
    key="shadowit"
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    style={{ marginTop: 12 }}
  >
    <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />
    <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
      Shadow IT detected
    </p>
    {[
      { name: "Dropbox (Personal)", risk: "Data Exfiltration" },
      { name: "Slack (Free Tier)",  risk: "Data Retention Gap" },
      { name: "Notion (Unmanaged)", risk: "IP Exposure" },
    ].map((app) => (
      <div key={app.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "4px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
        <span style={{ fontSize: 11, color: "#9ca3af" }}>{app.name}</span>
        <span style={{ fontSize: 10, color: "#BA7517", fontFamily: "monospace" }}>{app.risk}</span>
      </div>
    ))}
    <p style={{ fontSize: 10, color: "#6b7280", marginTop: 6 }}>
      +4 more unmanaged apps identified
    </p>
  </motion.div>
)}
```

#### 8c. Top Vulnerabilities Section (show when `selected.length >= 3`)

```tsx
{/* Vulnerability Intelligence */}
{selected.length >= 3 && (
  <motion.div
    key="vulns"
    initial={{ opacity: 0, y: 8 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.4 }}
    style={{ marginTop: 12 }}
  >
    <div style={{ height: 1, background: "rgba(255,255,255,0.06)", marginBottom: 12 }} />
    <p style={{ fontSize: 10, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>
      Top vulnerabilities found
    </p>
    {TOP_VULNERABILITIES.map((v) => (
      <div key={v.cve} style={{ display: "flex", alignItems: "center", gap: 6,
        padding: "4px 0", borderBottom: "0.5px solid rgba(255,255,255,0.04)" }}>
        <span style={{
          fontSize: 10, fontWeight: 600, padding: "1px 5px", borderRadius: 4, flexShrink: 0,
          color:       v.severity === "CRITICAL" ? "#E24B4A" : "#BA7517",
          background:  v.severity === "CRITICAL" ? "#2d1212"  : "#2a1d0a",
        }}>
          {v.severity}
        </span>
        <span style={{ fontSize: 10, fontFamily: "monospace", color: "#6b7280", flexShrink: 0 }}>{v.cve}</span>
        <span style={{ fontSize: 10, color: "#9ca3af", flex: 1, textAlign: "right", overflow: "hidden",
          textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{v.asset}</span>
      </div>
    ))}
    <p style={{ fontSize: 10, color: "#6b7280", marginTop: 6 }}>
      CVSS scored · 2 critical require immediate attention
    </p>
  </motion.div>
)}
```

---

### 9. Update the "Initializing asset discovery…" Toast Copy

**Where:** Inside `Stage2` component — the `scanning` AnimatePresence block.

**Change:**
```tsx
Initializing asset discovery…
```
**To:**
```tsx
Scanning internal network and external attack surface…
```

---

### 10. Update Coverage Cap Comment / Logic

The current coverage score is artificially capped at 61% when `selected.length >= 4`. With 11 total assets now (8 original + 3 cloud), keep the cap but update the display logic to cap at `selected.length >= 6` to feel proportional to the larger set.

**Where:** Two places in `Stage2`:
1. The coverage bar: `selected.length >= 4 ? "61%"` → `selected.length >= 6 ? "61%"`
2. The `DiscoverPanel` call: `selected.length >= 4 ? 61 : coverage` → `selected.length >= 6 ? 61 : coverage`

---

## Summary of All Changes

| # | What | Where in file |
|---|------|---------------|
| 1 | Add Cloud Infrastructure group to `ASSET_GROUPS` | `ASSET_GROUPS` constant |
| 2 | Add `cloud` + `shadowit` to `SCAN_SOURCES` | `SCAN_SOURCES` constant |
| 3 | Add cloud count rows to `ASSET_ROWS` | `ASSET_ROWS` constant |
| 4 | Add `awsnode` to `TOPO_NODES`, add edge to `TOPO_EDGES` | `TOPO_NODES` / `TOPO_EDGES` |
| 5 | Add `ASSET_CRITICALITY` constant | New constant after `TOPO_EDGES` |
| 6 | Add `TOP_VULNERABILITIES` constant | New constant after `ASSET_CRITICALITY` |
| 7 | Show criticality badge on selected asset cards | Inside `Stage2` asset card render |
| 8a | Add User Identity section to `DiscoverPanel` | Bottom of `DiscoverPanel` JSX |
| 8b | Add Shadow IT section to `DiscoverPanel` | Bottom of `DiscoverPanel` JSX |
| 8c | Add Top Vulnerabilities section to `DiscoverPanel` | Bottom of `DiscoverPanel` JSX |
| 9 | Update scanning toast copy | `Stage2` scanning toast |
| 10 | Update coverage cap threshold from 4 to 6 | Two places in `Stage2` |

---

## Verification Steps

1. Run `npm run dev`
2. Navigate to the onboarding flow — go to Stage 2 ("Connect Assets")
3. Confirm a third asset group "Cloud Infrastructure" appears with AWS, Azure, SaaS cards
4. Select any asset — confirm a criticality badge (CRITICAL/HIGH/MEDIUM) appears under the green detail text
5. Select `Active Directory` or `Domain Controllers` — confirm "User identity" section appears in right panel with account counts
6. Select `SaaS / Shadow IT` — confirm "Shadow IT detected" section appears with 3 app rows
7. Select 3+ assets — confirm "Top vulnerabilities found" section appears with CVE rows
8. Confirm DiscoverPanel scanning sources now show "Cloud APIs" and "Shadow IT scan" entries
9. Run `npx tsc --noEmit` — must return zero errors
