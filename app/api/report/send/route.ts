import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const { email, reportType, period, orgName, pdfBase64, csvBase64 } = await req.json();

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email required" }, { status: 400 });
  }

  const sectionColors: Record<string, string> = {
    "Threat Detections":    "#f04a4a",
    "Threat Intelligence":  "#9b7bff",
    "Endpoint Monitoring":  "#3d8ef0",
    "Case Management":      "#f5c842",
    "Vulnerability Management": "#f87c3d",
  };

  const accentColor = sectionColors[reportType] ?? "#3b82f6";
  const isCombined  = reportType === "All Reports (Combined)";
  const org         = orgName ?? "ACME";

  const kpiTableRows = isCombined
    ? `
      <tr><td style="padding:10px 16px;border-bottom:1px solid #1e293b;color:#94a3b8;font-size:13px">Threat Detections</td>
          <td style="padding:10px 16px;border-bottom:1px solid #1e293b;font-weight:700;color:#f04a4a;font-size:13px">8 observed · 4 critical · 2 high · All closed</td></tr>
      <tr><td style="padding:10px 16px;border-bottom:1px solid #1e293b;color:#94a3b8;font-size:13px">Threat Intelligence</td>
          <td style="padding:10px 16px;border-bottom:1px solid #1e293b;font-weight:700;color:#9b7bff;font-size:13px">11 IOCs · 1 matched · 56 scans</td></tr>
      <tr><td style="padding:10px 16px;border-bottom:1px solid #1e293b;color:#94a3b8;font-size:13px">Endpoint Monitoring</td>
          <td style="padding:10px 16px;border-bottom:1px solid #1e293b;font-weight:700;color:#3d8ef0;font-size:13px">5 assets · 12 inactive · 10.0 GB ingested</td></tr>
      <tr><td style="padding:10px 16px;border-bottom:1px solid #1e293b;color:#94a3b8;font-size:13px">Case Management</td>
          <td style="padding:10px 16px;border-bottom:1px solid #1e293b;font-weight:700;color:#f5c842;font-size:13px">12 cases · 6 open · 4 closed · MTTR 4d 23h</td></tr>
      <tr><td style="padding:10px 16px;color:#94a3b8;font-size:13px">Vulnerability Management</td>
          <td style="padding:10px 16px;font-weight:700;color:#f87c3d;font-size:13px">19 CVEs · Host: Cognna-PoC · Critical Top Severity</td></tr>
    `
    : `<tr><td colspan="2" style="padding:14px 16px;color:#e2e8f0;font-size:13px">See attached ${pdfBase64 ? "PDF" : "CSV"} for full ${reportType} details.</td></tr>`;

  const htmlEmail = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:560px;margin:0 auto;background:#080c14;color:#f1f5f9;border-radius:16px;overflow:hidden;">

      <!-- Header -->
      <div style="background:#0f172a;padding:32px 36px 24px;border-bottom:2px solid ${accentColor};">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:20px;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <polygon points="12,2 22,7 22,17 12,22 2,17 2,7" fill="${accentColor}"/>
            <text x="12" y="14.5" text-anchor="middle" fill="white" font-size="6" font-weight="700" font-family="monospace">CN</text>
          </svg>
          <span style="font-size:16px;font-weight:700;letter-spacing:0.08em;color:#f1f5f9;">COGNNA NEXUS</span>
        </div>
        <h1 style="font-size:20px;font-weight:700;margin:0 0 6px;color:#f1f5f9;">${reportType}</h1>
        <p style="margin:0;color:#64748b;font-size:13px;">Security Operations Report · ${period}</p>
      </div>

      <!-- Meta row -->
      <div style="display:flex;gap:0;border-bottom:1px solid #1e293b;">
        ${[["Organization", org], ["Period", period], ["Generated", new Date().toLocaleDateString("en-GB",{day:"2-digit",month:"short",year:"numeric"})]].map(([k,v]) => `
          <div style="flex:1;padding:14px 18px;border-right:1px solid #1e293b;">
            <p style="margin:0 0 3px;font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:0.07em;">${k}</p>
            <p style="margin:0;font-size:13px;font-weight:600;color:#e2e8f0;">${v}</p>
          </div>
        `).join("")}
      </div>

      <!-- KPI table -->
      <div style="padding:24px 28px 8px;">
        <p style="margin:0 0 12px;font-size:10px;color:#475569;text-transform:uppercase;letter-spacing:0.08em;">Report Summary</p>
        <table style="width:100%;border-collapse:collapse;background:#0f172a;border-radius:10px;overflow:hidden;border:1px solid #1e293b;">
          <tbody>${kpiTableRows}</tbody>
        </table>
      </div>

      <!-- Attachment note -->
      ${pdfBase64 || csvBase64 ? `
      <div style="margin:16px 28px;padding:12px 16px;background:rgba(59,130,246,0.08);border:1px solid rgba(59,130,246,0.25);border-radius:8px;display:flex;align-items:center;gap:10px;">
        <span style="font-size:18px;">📎</span>
        <div>
          <p style="margin:0 0 2px;font-size:12px;font-weight:600;color:#93c5fd;">
            ${(pdfBase64 && csvBase64) ? "PDF & CSV Reports Attached" : pdfBase64 ? "PDF Report Attached" : "CSV Report Attached"}
          </p>
          <p style="margin:0;font-size:11px;color:#64748b;">
            ${(pdfBase64 && csvBase64) ? `The formatted PDF report and spreadsheet CSV are attached to this email.` : `Full ${reportType} report (${period}) is attached to this email.`}
          </p>
        </div>
      </div>` : ""}

      <!-- Footer -->
      <div style="padding:20px 28px 28px;border-top:1px solid #1e293b;margin-top:12px;">
        <p style="margin:0;font-size:11px;color:#334155;line-height:1.6;">
          This report was generated automatically by COGNNA NEXUS AI Security Operations Platform.
          It contains confidential security data — do not forward to unauthorized parties.
        </p>
      </div>
    </div>
  `;

  if (!process.env.RESEND_API_KEY) {
    console.log(`[Report email] Would send ${reportType} to ${email}`);
    return NextResponse.json({ success: true, dev: true });
  }

  try {
    const { Resend } = await import("resend");
    const resend = new Resend(process.env.RESEND_API_KEY);

    const attachments = [];
    if (pdfBase64) {
      const purePdfBase64 = pdfBase64.includes(",") ? pdfBase64.split(",")[1] : pdfBase64;
      attachments.push({
        filename: `COGNNA_${reportType.replace(/[^a-zA-Z0-9]/g, "_")}_Report.pdf`,
        content: Buffer.from(purePdfBase64, "base64"),
      });
    }
    if (csvBase64) {
      const pureCsvBase64 = csvBase64.includes(",") ? csvBase64.split(",")[1] : csvBase64;
      attachments.push({
        filename: `COGNNA_${reportType.replace(/[^a-zA-Z0-9]/g, "_")}_Report.csv`,
        content: Buffer.from(pureCsvBase64, "base64"),
      });
    }

    const { error } = await resend.emails.send({
      from: "COGNNA <noreply@resend.cognna.co>",
      to: email,
      subject: `${reportType} Report — ${period} · ${org}`,
      html: htmlEmail,
      attachments,
    });

    if (error) {
      console.error("[Resend error]", error);
      return NextResponse.json({ error: (error as { message?: string }).message ?? "Send failed" }, { status: 500 });
    }
  } catch (err) {
    console.error("[Resend exception]", err);
    return NextResponse.json({ error: "Failed to send email" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
