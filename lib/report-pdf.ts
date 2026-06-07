// Client-side PDF generator for COGNNA security reports.
// All jsPDF calls are async (dynamic import) so this never touches SSR.

export type ReportType =
  | "All Reports (Combined)"
  | "Threat Detections"
  | "Threat Intelligence"
  | "Endpoint Monitoring"
  | "Case Management"
  | "Vulnerability Management";

interface ReportSection {
  title: string;
  sub: string;
  color: [number, number, number];
  kpis: { label: string; value: string; highlight?: boolean }[];
  pills: { label: string; color: [number, number, number] }[];
  lastGen: string;
}

const SECTIONS: ReportSection[] = [
  {
    title: "Threat Detections",
    sub: "Threats detection summary report",
    color: [240, 74, 74],
    kpis: [
      { label: "Observed Threats", value: "8",   highlight: true },
      { label: "Critical",         value: "4",   highlight: true },
      { label: "High",             value: "2"   },
      { label: "All Closed",       value: "8/8", highlight: false },
    ],
    pills: [
      { label: "Critical 50%", color: [240, 74, 74] },
      { label: "High 25%",     color: [249, 115, 22] },
      { label: "Medium 12%",   color: [251, 191, 36] },
      { label: "Low 12%",      color: [107, 114, 128] },
    ],
    lastGen: "Jun 30, 2025",
  },
  {
    title: "Threat Intelligence",
    sub: "IOC hunting summary report",
    color: [155, 123, 255],
    kpis: [
      { label: "IOCs Generated",  value: "11" },
      { label: "IOCs Matched",    value: "1"  },
      { label: "Hunt Scans",      value: "56" },
      { label: "Top Tactic",      value: "Resource Development" },
    ],
    pills: [
      { label: "Resource Development", color: [155, 123, 255] },
      { label: "Credential Access",    color: [240, 74, 74] },
      { label: "Defense Evasion",      color: [61, 142, 240] },
    ],
    lastGen: "Dec 31, 2024",
  },
  {
    title: "Endpoint Monitoring",
    sub: "Asset & log monitoring summary",
    color: [61, 142, 240],
    kpis: [
      { label: "Monitored Assets", value: "5",       highlight: true },
      { label: "Inactive Assets",  value: "12"      },
      { label: "Logs Ingested",    value: "10.0 GB" },
      { label: "Asset Types",      value: "9"       },
    ],
    pills: [
      { label: "Linux 4",       color: [249, 115, 22] },
      { label: "Windows 2",     color: [61, 142, 240] },
      { label: "Workstation 3", color: [155, 123, 255] },
    ],
    lastGen: "Jun 30, 2025",
  },
  {
    title: "Case Management",
    sub: "Incident case summary report",
    color: [245, 200, 66],
    kpis: [
      { label: "Total Cases", value: "12"     },
      { label: "Open",        value: "6",      highlight: true },
      { label: "Closed",      value: "4"      },
      { label: "MTTR",        value: "4d 23h" },
    ],
    pills: [
      { label: "Critical 0", color: [240, 74, 74] },
      { label: "High 3",     color: [249, 115, 22] },
      { label: "Medium 2",   color: [251, 191, 36] },
      { label: "Low 1",      color: [107, 114, 128] },
    ],
    lastGen: "Apr 30, 2026",
  },
  {
    title: "Vulnerability Management",
    sub: "CVE & software risk summary",
    color: [248, 124, 61],
    kpis: [
      { label: "CVEs Detected",  value: "19" },
      { label: "Affected Host",  value: "Cognna-PoC"  },
      { label: "Critical Pkgs",  value: "1"            },
      { label: "Top Severity",   value: "Critical"     },
    ],
    pills: [
      { label: "samba",        color: [240, 74, 74] },
      { label: "linux-kernel", color: [249, 115, 22] },
      { label: "openssh",      color: [34, 217, 138] },
      { label: "nginx",        color: [107, 114, 128] },
    ],
    lastGen: "Jun 30, 2025",
  },
];

function sectionsForType(type: ReportType): ReportSection[] {
  if (type === "All Reports (Combined)") return SECTIONS;
  return SECTIONS.filter((s) => s.title === type);
}

export async function generatePDF(
  reportType: ReportType,
  period: string,
  orgName = "ACME",
  triggerDownload = true
): Promise<string> {
  const { jsPDF } = await import("jspdf");

  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const W = 210;
  const margin = 16;
  const contentW = W - margin * 2;

  // ── helpers ─────────────────────────────────────────────────────────────────

  function hex2rgb(hex: string): [number, number, number] {
    const h = hex.replace("#", "");
    return [
      parseInt(h.substring(0, 2), 16),
      parseInt(h.substring(2, 4), 16),
      parseInt(h.substring(4, 6), 16),
    ];
  }
  void hex2rgb;

  function fillRect(
    x: number, y: number, w: number, h: number,
    r: number, g: number, b: number
  ) {
    doc.setFillColor(r, g, b);
    doc.rect(x, y, w, h, "F");
  }

  function txt(
    text: string, x: number, y: number,
    size: number, r: number, g: number, b: number,
    style: "normal" | "bold" = "normal",
    align: "left" | "center" | "right" = "left"
  ) {
    doc.setFontSize(size);
    doc.setTextColor(r, g, b);
    doc.setFont("helvetica", style);
    doc.text(text, x, y, { align });
  }

  function addPageFooter(pageNum: number, total: number) {
    const y = 290;
    doc.setDrawColor(220, 225, 235);
    doc.setLineWidth(0.3);
    doc.line(margin, y - 2, W - margin, y - 2);
    txt("CONFIDENTIAL  ·  COGNNA NEXUS  ·  AI Security Operations", W / 2, y + 3, 7, 150, 155, 165, "normal", "center");
    txt(`Page ${pageNum} of ${total}`, W - margin, y + 3, 7, 150, 155, 165, "normal", "right");
  }

  // ── COVER PAGE ───────────────────────────────────────────────────────────────

  // Header strip
  fillRect(0, 0, W, 52, 10, 18, 36);
  // Accent line
  fillRect(0, 52, W, 1.5, 59, 130, 246);

  // Hex logo
  const hx = 16, hy = 14;
  doc.setFillColor(59, 130, 246);
  doc.circle(hx, hy + 12, 8, "F");
  doc.setFillColor(30, 58, 138);
  doc.circle(hx, hy + 12, 5, "F");
  txt("CN", hx, hy + 13.5, 7, 255, 255, 255, "bold", "center");

  txt("COGNNA NEXUS", 30, hy + 10, 14, 255, 255, 255, "bold");
  txt("AI Security Operations Platform", 30, hy + 17, 8, 148, 163, 184, "normal");

  // Report title area
  txt(reportType, margin, 85, 22, 15, 23, 42, "bold");
  doc.setDrawColor(59, 130, 246);
  doc.setLineWidth(0.6);
  doc.line(margin, 89, margin + 60, 89);

  txt("Security Operations Report", margin, 97, 11, 100, 116, 139, "normal");

  // Meta info box
  fillRect(margin, 108, contentW, 38, 247, 248, 252);
  doc.setDrawColor(220, 226, 240);
  doc.setLineWidth(0.3);
  doc.rect(margin, 108, contentW, 38);

  const metaRows = [
    ["Organization",  orgName],
    ["Report Period", period],
    ["Report Type",   reportType],
    ["Generated",     new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })],
  ];
  metaRows.forEach(([label, value], i) => {
    const y = 118 + i * 7;
    txt(label, margin + 6, y, 8, 100, 116, 139, "normal");
    txt(value, margin + 50, y, 8, 15, 23, 42, "bold");
  });

  // Sections included
  if (reportType === "All Reports (Combined)") {
    txt("Sections included:", margin, 156, 8, 100, 116, 139);
    const colors: [number, number, number][] = [
      [240, 74, 74], [155, 123, 255], [61, 142, 240], [245, 200, 66], [248, 124, 61],
    ];
    const labels = ["Threat Detections", "Threat Intelligence", "Endpoint Monitoring", "Case Management", "Vulnerability Mgmt"];
    labels.forEach((l, i) => {
      const x = margin + i * 36;
      doc.setFillColor(...colors[i]);
      doc.circle(x + 2, 162, 2, "F");
      txt(l, x + 6, 163.5, 6.5, 50, 60, 80, "normal");
    });
  }

  // Cover page decorative element
  fillRect(W - 6, 0, 6, 297, 59, 130, 246);

  // ── CONTENT PAGES ────────────────────────────────────────────────────────────

  const sections = sectionsForType(reportType);
  const PER_PAGE = 2;
  let sIdx = 0;
  let pageCount = 1;

  while (sIdx < sections.length) {
    doc.addPage();
    pageCount++;
    let cursor = 20;

    // Page title bar
    fillRect(0, 0, W, 12, 240, 244, 252);
    txt(reportType + " — " + period, margin, 8, 8, 60, 70, 90, "normal");
    // right side decorative strip
    fillRect(W - 6, 0, 6, 297, 59, 130, 246);

    for (let p = 0; p < PER_PAGE && sIdx < sections.length; p++, sIdx++) {
      const sec = sections[sIdx];
      const [cr, cg, cb] = sec.color;
      const secH = 110;

      // Card background
      fillRect(margin, cursor, contentW, secH, 252, 253, 255);
      doc.setDrawColor(220, 226, 240);
      doc.setLineWidth(0.3);
      doc.rect(margin, cursor, contentW, secH);

      // Accent left strip
      fillRect(margin, cursor, 4, secH, cr, cg, cb);

      // Section header
      const hY = cursor + 10;
      txt(sec.title, margin + 10, hY, 12, 15, 23, 42, "bold");
      txt(sec.sub, margin + 10, hY + 6, 7.5, 100, 116, 139, "normal");

      // Last generated tag
      const tag = `Last: ${sec.lastGen}`;
      const tagW = doc.getTextWidth(tag) + 8;
      fillRect(W - margin - tagW - 2, cursor + 6, tagW + 2, 8, 240, 244, 252);
      txt(tag, W - margin - tagW + 2, cursor + 11.5, 6.5, 80, 96, 120, "normal");

      // KPI grid (2×2)
      const gridY = cursor + 22;
      const cellW = (contentW - 4) / 4;
      sec.kpis.forEach((kpi, ki) => {
        const cx = margin + 4 + ki * cellW;
        fillRect(cx + 1, gridY, cellW - 2, 24, 244, 246, 250);
        doc.setDrawColor(215, 220, 235);
        doc.setLineWidth(0.2);
        doc.rect(cx + 1, gridY, cellW - 2, 24);
        txt(kpi.label, cx + cellW / 2, gridY + 7, 6.5, 100, 116, 139, "normal", "center");
        const valColor: [number, number, number] = kpi.highlight ? [cr, cg, cb] : [15, 23, 42];
        txt(kpi.value, cx + cellW / 2, gridY + 17, 10, ...valColor, "bold", "center");
      });

      // Separator
      const sepY = gridY + 28;
      doc.setDrawColor(230, 234, 244);
      doc.setLineWidth(0.2);
      doc.line(margin + 8, sepY, W - margin - 4, sepY);

      // Pills
      const pillY = sepY + 6;
      let pillX = margin + 10;
      sec.pills.forEach((pill) => {
        const pw = doc.getTextWidth(pill.label) + 10;
        const [pr, pg, pb] = pill.color;
        // pill background (tinted)
        doc.setFillColor(pr, pg, pb);
        doc.roundedRect(pillX, pillY - 3, pw, 7, 1.5, 1.5, "F");
        doc.setFillColor(255, 255, 255);
        doc.roundedRect(pillX + 0.3, pillY - 2.7, pw - 0.6, 6.4, 1.3, 1.3, "F");
        txt(pill.label, pillX + pw / 2, pillY + 1.5, 6.5, pr, pg, pb, "normal", "center");
        pillX += pw + 5;
      });

      // Score bar (simulated) for Threat / Endpoint
      const barY = pillY + 12;
      txt("Compliance Score", margin + 10, barY, 7, 100, 116, 139);
      const barW = contentW - 28;
      fillRect(margin + 10, barY + 3, barW, 4, 226, 232, 244);
      const pct = sec.title === "Threat Detections" ? 0.74
        : sec.title === "Threat Intelligence" ? 0.60
        : sec.title === "Endpoint Monitoring" ? 0.85
        : sec.title === "Case Management"      ? 0.79
        : 0.68;
      fillRect(margin + 10, barY + 3, barW * pct, 4, cr, cg, cb);
      txt(`${Math.round(pct * 100)}%`, W - margin - 14, barY + 6.5, 7, cr, cg, cb, "bold");

      cursor += secH + 8;
    }

    addPageFooter(pageCount, pageCount); // will fix total later
  }

  if (reportType === "Vulnerability Management" || reportType === "All Reports (Combined)") {
    // ── PAGE: DISCOVERED SOFTWARE LIST ──────────────────────────────────────────
    doc.addPage();
    pageCount++;
    
    // Page title bar
    fillRect(0, 0, W, 12, 240, 244, 252);
    txt("Vulnerability Management — Software List", margin, 8, 8, 60, 70, 90, "normal");
    // right side decorative strip
    fillRect(W - 6, 0, 6, 297, 59, 130, 246);

    txt("Discovered Software List", margin, 24, 12, 15, 23, 42, "bold");
    txt("All software packages scanned and identified on the host system.", margin, 29, 8, 100, 116, 139, "normal");

    // Table Headers
    const swHeaders = ["Software", "Version", "Vendor", "Severity", "CVE Count", "Host"];
    const swColWidths = [32, 20, 32, 30, 24, 30]; // Sum: 168 mm (fits within contentW = 178 mm)
    let curX = margin;
    const swY = 38;

    // Draw header background
    fillRect(margin, swY, contentW, 7, 240, 244, 252);
    doc.setDrawColor(215, 220, 235);
    doc.setLineWidth(0.2);
    doc.rect(margin, swY, contentW, 7);

    swHeaders.forEach((h, hi) => {
      txt(h, curX + 3, swY + 5, 7.5, 60, 70, 90, "bold");
      curX += swColWidths[hi];
    });

    const realSoftwareRows = [
      { name: "Samba", version: "2.10.0", vendor: "Samba Org", severity: "Critical", cves: 19, host: "Cognna-PoC" },
      { name: "Linux Kernel", version: "5.15.0", vendor: "Linux Foundation", severity: "High", cves: 3, host: "Cognna-PoC" },
      { name: "OpenSSH", version: "8.9p1", vendor: "OpenBSD", severity: "Low", cves: 1, host: "Cognna-PoC" },
      { name: "nginx", version: "1.18.0", vendor: "F5 NGINX", severity: "None", cves: 0, host: "Cognna-PoC" }
    ];

    realSoftwareRows.forEach((row, ri) => {
      const rowY = swY + 7 + ri * 8;
      // alternate background row
      if (ri % 2 === 1) {
        fillRect(margin, rowY, contentW, 8, 248, 250, 254);
      }
      doc.setDrawColor(230, 234, 244);
      doc.line(margin, rowY + 8, W - margin, rowY + 8);

      let colX = margin;
      
      // Col 1: Software
      txt(row.name, colX + 3, rowY + 5.5, 8, 15, 23, 42, "bold");
      colX += swColWidths[0];

      // Col 2: Version
      txt(row.version, colX + 3, rowY + 5.5, 8, 60, 70, 90, "normal");
      colX += swColWidths[1];

      // Col 3: Vendor
      txt(row.vendor, colX + 3, rowY + 5.5, 8, 100, 116, 139, "normal");
      colX += swColWidths[2];

      // Col 4: Severity Badge
      const sev = row.severity;
      const mColors: Record<string, [number, number, number]> = {
        Critical: [240, 74, 74],
        High:     [248, 124, 61],
        Medium:   [245, 200, 66],
        Low:      [34, 217, 138],
        None:     [107, 114, 128],
      };
      const [r, g, b] = mColors[sev] ?? [100, 110, 120];
      doc.setFillColor(r, g, b);
      doc.roundedRect(colX + 3, rowY + 2, 22, 4.5, 1, 1, "F");
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(colX + 3.2, rowY + 2.2, 21.6, 4.1, 0.9, 0.9, "F");
      txt(sev !== "None" ? `~ ${sev}` : sev, colX + 14, rowY + 5.2, 6.5, r, g, b, "bold", "center");
      colX += swColWidths[3];

      // Col 5: CVE Count
      txt(row.cves.toString(), colX + 3, rowY + 5.5, 8, 60, 70, 90, "normal");
      colX += swColWidths[4];

      // Col 6: Host
      txt(row.host, colX + 3, rowY + 5.5, 8, 60, 70, 90, "normal");
    });

    addPageFooter(pageCount, pageCount);

    // ── PAGE: DISCOVERED VULNERABILITIES ──────────────────────────────────────
    doc.addPage();
    pageCount++;

    fillRect(0, 0, W, 12, 240, 244, 252);
    txt("Vulnerability Management — Discovered Vulnerabilities", margin, 8, 8, 60, 70, 90, "normal");
    fillRect(W - 6, 0, 6, 297, 59, 130, 246);

    txt("Discovered Vulnerabilities list", margin, 24, 12, 15, 23, 42, "bold");
    txt("List of identified CVEs affecting the system configurations.", margin, 29, 8, 100, 116, 139, "normal");

    const vulnHeaders = ["CVE ID", "Version", "Severity", "CVE Description", "Affected Host", "Discovery Time"];
    const vulnColWidths = [24, 16, 22, 60, 26, 30]; // Sum: 178 mm = contentW
    const vulnY = 38;

    // Draw header background
    fillRect(margin, vulnY, contentW, 7, 240, 244, 252);
    doc.setDrawColor(215, 220, 235);
    doc.setLineWidth(0.2);
    doc.rect(margin, vulnY, contentW, 7);

    let vCurX = margin;
    vulnHeaders.forEach((h, hi) => {
      txt(h, vCurX + 2, vulnY + 5, 7.5, 60, 70, 90, "bold");
      vCurX += vulnColWidths[hi];
    });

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

    let rowY = vulnY + 7;
    const rowH = 12;

    realVulnRows.forEach((row, ri) => {
      // If we go near the bottom, create a new page!
      if (rowY > 270) {
        addPageFooter(pageCount, pageCount);
        
        doc.addPage();
        pageCount++;

        fillRect(0, 0, W, 12, 240, 244, 252);
        txt("Vulnerability Management — Discovered Vulnerabilities (Cont.)", margin, 8, 8, 60, 70, 90, "normal");
        fillRect(W - 6, 0, 6, 297, 59, 130, 246);

        // Header background
        fillRect(margin, vulnY, contentW, 7, 240, 244, 252);
        doc.setDrawColor(215, 220, 235);
        doc.setLineWidth(0.2);
        doc.rect(margin, vulnY, contentW, 7);

        let vCurX2 = margin;
        vulnHeaders.forEach((h, hi) => {
          txt(h, vCurX2 + 2, vulnY + 5, 7.5, 60, 70, 90, "bold");
          vCurX2 += vulnColWidths[hi];
        });

        rowY = vulnY + 7;
      }

      // Draw row background / separator line
      if (ri % 2 === 1) {
        fillRect(margin, rowY, contentW, rowH, 248, 250, 254);
      }
      doc.setDrawColor(230, 234, 244);
      doc.line(margin, rowY + rowH, W - margin, rowY + rowH);

      let colX = margin;

      // Col 1: CVE ID
      txt(row.cve, colX + 2, rowY + 8, 8, 15, 23, 42, "bold");
      colX += vulnColWidths[0];

      // Col 2: Version
      txt(row.version, colX + 2, rowY + 8, 8, 60, 70, 90, "normal");
      colX += vulnColWidths[1];

      // Col 3: Severity Badge
      const sev = row.severity;
      const mColors: Record<string, [number, number, number]> = {
        Critical: [240, 74, 74],
        High:     [248, 124, 61],
        Medium:   [245, 200, 66],
        Low:      [34, 217, 138],
        None:     [107, 114, 128],
      };
      const [r, g, b] = mColors[sev] ?? [100, 110, 120];
      doc.setFillColor(r, g, b);
      doc.roundedRect(colX + 2, rowY + 4.5, 18, 4.5, 1, 1, "F");
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(colX + 2.2, rowY + 4.7, 17.6, 4.1, 0.9, 0.9, "F");
      txt(sev !== "None" ? `~ ${sev}` : sev, colX + 11, rowY + 7.7, 6.5, r, g, b, "bold", "center");
      colX += vulnColWidths[2];

      // Col 4: Description (wrapped or truncated)
      let descText = row.desc || "—";
      const lines = doc.splitTextToSize(descText, vulnColWidths[3] - 4);
      const displayLines = lines.slice(0, 2);
      if (lines.length > 2) {
        displayLines[1] = displayLines[1].substring(0, displayLines[1].length - 3) + "...";
      }
      displayLines.forEach((ln: string, li: number) => {
        txt(ln, colX + 2, rowY + 5 + li * 3.5, 7, 100, 116, 139, "normal");
      });
      colX += vulnColWidths[3];

      // Col 5: Host
      txt(row.host, colX + 2, rowY + 8, 8, 60, 70, 90, "normal");
      colX += vulnColWidths[4];

      // Col 6: Time
      txt(row.time, colX + 2, rowY + 8, 7.5, 60, 70, 90, "normal");

      rowY += rowH;
    });

    addPageFooter(pageCount, pageCount);
  }

  // Fix page footers with correct total
  const total = pageCount;
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    if (p === 1) continue; // cover has no footer
    // clear old footer text by drawing white over it
    fillRect(margin, 288, contentW, 12, 255, 255, 255);
    addPageFooter(p, total);
  }

  const filename = `COGNNA_${reportType.replace(/[^a-zA-Z0-9]/g, "_")}_${period.replace(/\s/g, "_")}.pdf`;
  if (triggerDownload) {
    doc.save(filename);
  }

  return doc.output("datauristring");
}
