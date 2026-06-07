import { ReportType } from "./report-pdf";

export function generateCSV(
  reportType: ReportType,
  period: string,
  orgName = "ACME",
  triggerDownload = true
): string {
  let csvContent = "";

  // Title / Metadata
  csvContent += `COGNNA NEXUS SECURITY REPORT\n`;
  csvContent += `Organization,${orgName}\n`;
  csvContent += `Report Period,${period}\n`;
  csvContent += `Report Type,${reportType}\n`;
  csvContent += `Generated,${new Date().toLocaleDateString("en-GB")}\n\n`;

  // 1. If Vulnerability Management is selected (or Combined), append the full lists!
  if (reportType === "Vulnerability Management" || reportType === "All Reports (Combined)") {
    csvContent += `DISCOVERED VULNERABILITIES LIST\n`;
    csvContent += `CVE ID,Version,Severity,CVE Description,Affected Host,Discovery Time\n`;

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

    realVulnRows.forEach((row) => {
      const escapedDesc = `"${row.desc.replace(/"/g, '""')}"`;
      csvContent += `${row.cve},${row.version},${row.severity},${escapedDesc},${row.host},"${row.time}"\n`;
    });
    csvContent += `\n`;

    // Software List
    csvContent += `DISCOVERED SOFTWARE LIST\n`;
    csvContent += `Software,Version,Vendor,Severity,CVE Count,Host,Discovery Time\n`;

    const realSoftwareRows = [
      { name: "Samba", version: "2.10.0", vendor: "Samba Org", severity: "Critical", cves: 19, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" },
      { name: "Linux Kernel", version: "5.15.0", vendor: "Linux Foundation", severity: "High", cves: 3, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" },
      { name: "OpenSSH", version: "8.9p1", vendor: "OpenBSD", severity: "Low", cves: 1, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" },
      { name: "nginx", version: "1.18.0", vendor: "F5 NGINX", severity: "None", cves: 0, host: "Cognna-PoC", time: "Jun 28, 2025, 04:58 AM" }
    ];

    realSoftwareRows.forEach((row) => {
      csvContent += `${row.name},${row.version},${row.vendor},${row.severity},${row.cves},${row.host},"${row.time}"\n`;
    });
    csvContent += `\n`;
  }

  // 2. Metrics summary
  csvContent += `SUMMARY METRICS\n`;
  csvContent += `Section,Metric,Value\n`;

  const sectionsData = [
    {
      title: "Threat Detections",
      kpis: [
        { label: "Observed Threats", value: "8" },
        { label: "Critical", value: "4" },
        { label: "High", value: "2" },
        { label: "All Closed", value: "8/8" }
      ]
    },
    {
      title: "Threat Intelligence",
      kpis: [
        { label: "IOCs Generated", value: "11" },
        { label: "IOCs Matched", value: "1" },
        { label: "Hunt Scans", value: "56" },
        { label: "Top Tactic", value: "Resource Development" }
      ]
    },
    {
      title: "Endpoint Monitoring",
      kpis: [
        { label: "Monitored Assets", value: "5" },
        { label: "Inactive Assets", value: "12" },
        { label: "Logs Ingested", value: "10.0 GB" },
        { label: "Asset Types", value: "9" }
      ]
    },
    {
      title: "Case Management",
      kpis: [
        { label: "Total Cases", value: "12" },
        { label: "Open", value: "6" },
        { label: "Closed", value: "4" },
        { label: "MTTR", value: "4d 23h" }
      ]
    },
    {
      title: "Vulnerability Management",
      kpis: [
        { label: "CVEs Detected", value: "19" },
        { label: "Affected Host", value: "Cognna-PoC" },
        { label: "Critical Pkgs", value: "1" },
        { label: "Top Severity", value: "Critical" }
      ]
    }
  ];

  sectionsData.forEach((sec) => {
    if (reportType === "All Reports (Combined)" || reportType === sec.title) {
      sec.kpis.forEach((kpi) => {
        csvContent += `"${sec.title}","${kpi.label}","${kpi.value}"\n`;
      });
    }
  });

  // Client-side download trigger
  if (triggerDownload && typeof window !== "undefined") {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const filename = `COGNNA_${reportType.replace(/[^a-zA-Z0-9]/g, "_")}_${period.replace(/\s/g, "_")}.csv`;
    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  // Base64 encoding for API sending
  // We use buffer in Node.js or btoa in browser safely
  if (typeof btoa !== "undefined") {
    return btoa(unescape(encodeURIComponent(csvContent)));
  } else {
    return Buffer.from(csvContent, "utf-8").toString("base64");
  }
}
