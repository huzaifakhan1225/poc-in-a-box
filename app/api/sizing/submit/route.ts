import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      email,
      company_name,
      employee_count,
      endpoints_count,
      worker_nodes_count,
      integrations,
      environment_type,
      connection_type,
      retention_period,
      daily_ingestion_volume,
      support_hours,
      edr_required,
      dfir_hours,
      log_visibility_required,
      current_siem_edr,
      air_gapped,
    } = body;

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    // 1. Resolve lead_id using the email
    const { data: lead, error: leadError } = await supabase
      .from("leads")
      .select("id")
      .eq("email", email.toLowerCase())
      .single();

    if (leadError || !lead) {
      console.error("Lead not found for email:", email, leadError);
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    // 2. Insert into sizing_assessments
    const { data: assessment, error: insertError } = await supabase
      .from("sizing_assessments")
      .insert({
        lead_id: lead.id,
        company_name,
        employee_count,
        endpoints_count,
        worker_nodes_count,
        integrations,
        environment_type,
        connection_type,
        retention_period,
        daily_ingestion_volume,
        support_hours,
        edr_required,
        dfir_hours,
        log_visibility_required,
        current_siem_edr,
        air_gapped,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert assessment error:", insertError);
      return NextResponse.json({ error: "Failed to save sizing assessment" }, { status: 500 });
    }

    // 3. Send email via Resend
    // Format a beautiful dark-mode styled HTML table containing the sizing responses for Sales.
    const integrationsList = Array.isArray(integrations) && integrations.length > 0
      ? integrations.join(", ")
      : "None selected";

    const salesHtmlBody = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#080c14;color:#f1f5f9;border-radius:16px;overflow:hidden;border:1px solid #1e293b;">
        <div style="background:#0f172a;padding:32px;border-bottom:2px solid #3d8ef0;">
          <h1 style="font-size:22px;font-weight:700;margin:0 0 6px;color:#f1f5f9;">COGNNA Infrastructure Sizing</h1>
          <p style="margin:0;color:#64748b;font-size:13px;">New sizing questionnaire response submitted</p>
        </div>

        <div style="padding:24px 32px;">
          <h2 style="font-size:14px;color:#3d8ef0;text-transform:uppercase;letter-spacing:0.08em;margin-top:0;margin-bottom:16px;">Client Sizing Request</h2>
          
          <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
            <tbody>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;width:200px;border-bottom:1px solid #1e293b;">Company Name</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${company_name || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Registered Email</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${email}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Employees Count</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${employee_count || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Workstation/Server Endpoints</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${endpoints_count || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Kubernetes Worker Nodes</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${worker_nodes_count || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Environment Type</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${environment_type || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Connection Type</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${connection_type || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Log Retention Period</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${retention_period || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Daily Ingestion Volume</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${daily_ingestion_volume || "—"} GB</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Support Hours Requested</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${support_hours || "—"} hrs</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Cognna EDR Required?</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${edr_required || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Requested DFIR Hours</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${dfir_hours || "—"} hrs</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Log Visibility (Discovery)?</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${log_visibility_required || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Current SIEM/EDR solutions</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${current_siem_edr || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;border-bottom:1px solid #1e293b;">Air-Gapped Environment?</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;border-bottom:1px solid #1e293b;">${air_gapped || "—"}</td>
              </tr>
              <tr>
                <td style="padding:8px 0;font-size:12px;color:#475569;">Agentless Integrations</td>
                <td style="padding:8px 0;font-size:13px;color:#f1f5f9;font-weight:600;">${integrationsList}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div style="padding:20px 32px;background:#0f172a;border-top:1px solid #1e293b;text-align:center;">
          <p style="margin:0;font-size:11px;color:#475569;">This request was filed from the COGNNA compliance onboarding portal.</p>
        </div>
      </div>
    `;

    // Beautiful client thank you email body
    const clientHtmlBody = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;max-width:600px;margin:0 auto;background:#080c14;color:#f1f5f9;border-radius:16px;overflow:hidden;border:1px solid #1e293b;">
        <div style="background:#0f172a;padding:32px;border-bottom:2px solid #3d8ef0;text-align:center;">
          <h1 style="font-size:24px;font-weight:700;margin:0 0 8px;color:#f1f5f9;">Thank You from COGNNA!</h1>
          <p style="margin:0;color:#3d8ef0;font-size:14px;font-weight:600;">Infrastructure Sizing Request Received</p>
        </div>

        <div style="padding:32px;line-height:1.6;font-size:14px;color:#cbd5e1;">
          <p style="margin-top:0;margin-bottom:16px;">Dear Security Leader,</p>
          
          <p style="margin-bottom:16px;">
            A huge thank you for sharing your enterprise architecture and environment metrics with us through the COGNNA Nexus portal! We appreciate your commitment to mapping out a robust alignment for your security operations.
          </p>
          
          <p style="margin-bottom:16px;">
            Our engineering and sales operations desks are already reviewing the technical details of your request. A COGNNA specialist will reach out to you shortly to discuss custom plans, deployment options, and next steps for connecting your environment.
          </p>

          <div style="background:rgba(61,142,240,0.06);border:1px solid rgba(61,142,240,0.18);border-radius:8px;padding:16px;margin:24px 0;">
            <h3 style="margin-top:0;margin-bottom:8px;font-size:13px;color:#3d8ef0;text-transform:uppercase;letter-spacing:0.05em;">Request Summary</h3>
            <ul style="margin:0;padding-left:20px;font-size:13px;color:#94a3b8;line-height:1.7;">
              <li style="margin-bottom:4px;"><strong style="color:#f1f5f9;">Company:</strong> ${company_name || "—"}</li>
              <li style="margin-bottom:4px;"><strong style="color:#f1f5f9;">Endpoints (PCs/Servers):</strong> ${endpoints_count || "—"}</li>
              <li style="margin-bottom:4px;"><strong style="color:#f1f5f9;">Kubernetes Nodes:</strong> ${worker_nodes_count || "—"}</li>
              <li style="margin-bottom:4px;"><strong style="color:#f1f5f9;">Environment Scope:</strong> ${environment_type || "—"}</li>
              <li style="margin-bottom:4px;"><strong style="color:#f1f5f9;">Log Ingestion Volume:</strong> ${daily_ingestion_volume || "—"} GB/day</li>
            </ul>
          </div>

          <p style="margin-bottom:0;">
            If you have any questions in the meantime, feel free to reply directly to this email. We look forward to partnering with you!
          </p>

          <p style="margin-top:24px;margin-bottom:0;color:#94a3b8;">
            Best regards,<br />
            <strong style="color:#f1f5f9;">The COGNNA Operations Team</strong>
          </p>
        </div>

        <div style="padding:20px 32px;background:#0f172a;border-top:1px solid #1e293b;text-align:center;">
          <p style="margin:0;font-size:11px;color:#475569;">You are receiving this because you initiated an environment scoping assessment on the COGNNA platform.</p>
        </div>
      </div>
    `;

    if (process.env.RESEND_API_KEY) {
      const { Resend } = await import("resend");
      const resend = new Resend(process.env.RESEND_API_KEY);

      // Email 1: Send Internal Specs to Sales
      await resend.emails.send({
        from: "COGNNA Operations <noreply@resend.cognna.co>",
        to: ["sales@cognna.co"],
        subject: `[Internal Sizing Spec] COGNNA Assessment Request — ${company_name || email}`,
        html: salesHtmlBody,
      });

      // Email 2: Send Warm Thank You to the Client
      await resend.emails.send({
        from: "COGNNA Team <noreply@resend.cognna.co>",
        to: [email],
        subject: `Thank you for connecting with COGNNA — Scoping Details Received`,
        html: clientHtmlBody,
      });
    } else {
      console.log(`[Sales sizing email] Would send internal spec email to sales@cognna.co:`, salesHtmlBody);
      console.log(`[Client thank you email] Would send thank you email to ${email}:`, clientHtmlBody);
    }

    return NextResponse.json({ success: true, data: assessment });
  } catch (err) {
    console.error("[Submit sizing assessment exception]", err);
    return NextResponse.json({ error: "Failed to submit sizing assessment" }, { status: 500 });
  }
}
