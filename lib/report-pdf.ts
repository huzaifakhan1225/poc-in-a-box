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
      { label: "Closed",           value: "8/8", highlight: false },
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
      { label: "Asset Types",      value: "9 total" },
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
      { label: "CVEs Detected",  value: "Active scan" },
      { label: "Affected Host",  value: "Cognna-PoC"  },
      { label: "Critical Pkgs",  value: "4"            },
      { label: "Top Severity",   value: "High"         },
    ],
    pills: [
      { label: "linux-kernel", color: [240, 74, 74] },
      { label: "libc6",        color: [249, 115, 22] },
      { label: "chromium",     color: [251, 191, 36] },
      { label: "grub2",        color: [155, 123, 255] },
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
  orgName = "Mamlaka_Corp"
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
  doc.save(filename);

  return doc.output("datauristring");
}
