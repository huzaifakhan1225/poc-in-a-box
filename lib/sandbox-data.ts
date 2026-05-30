export type Industry = "Banking" | "Government" | "Healthcare" | "Tech";
export type Persona = "CISO" | "IT Manager" | "Compliance Lead" | "SOC Analyst";
export type CompanySize = "1-100" | "101-500" | "500+";
export type MainChallenge = "Too many alerts" | "NCA/SAMA readiness" | "Slow response";

export interface SandboxProfile {
  email: string;
  persona: Persona;
  industry: Industry;
  companySize: CompanySize;
  mainChallenge: MainChallenge;
}

const industryProfiles: Record<Industry, {
  companyName: string;
  endpoints: number;
  users: number;
  alerts: number;
  complianceScore: number;
  threatLevel: "Critical" | "High" | "Medium";
  incidents: Incident[];
  controls: ComplianceControl[];
}> = {
  Banking: {
    companyName: "Al Noor Bank",
    endpoints: 4820,
    users: 3210,
    alerts: 47,
    complianceScore: 68,
    threatLevel: "High",
    incidents: [
      {
        id: "INC-2847",
        title: "Lateral Movement via Compromised Service Account",
        severity: "Critical",
        status: "Investigating",
        time: "12 min ago",
        affectedAssets: ["DC-PROD-01", "FINAPP-SRV-03"],
        mitre: "T1021 - Remote Services",
        description: "AI correlated 14 events across 3 hosts indicating credential abuse and lateral movement from a service account used by the core banking system.",
      },
      {
        id: "INC-2846",
        title: "Suspicious PowerShell Execution on Finance Workstation",
        severity: "High",
        status: "Triaged",
        time: "43 min ago",
        affectedAssets: ["WS-FIN-0092"],
        mitre: "T1059.001 - PowerShell",
        description: "Encoded PowerShell command detected downloading a remote payload. User account has been temporarily suspended pending investigation.",
      },
      {
        id: "INC-2845",
        title: "Brute Force Against Core Banking API",
        severity: "Medium",
        status: "Contained",
        time: "2h ago",
        affectedAssets: ["API-GW-PROD"],
        mitre: "T1110 - Brute Force",
        description: "1,240 failed authentication attempts from 3 IPs over 8 minutes. Geo-block rule applied. IPs added to blocklist.",
      },
    ],
    controls: [
      { id: "NCA-3.1", name: "Access Control", status: "Compliant", score: 94 },
      { id: "NCA-3.2", name: "Network Security", status: "Partial", score: 71 },
      { id: "SAMA-8", name: "Cybersecurity Operations", status: "Partial", score: 62 },
      { id: "SAMA-12", name: "Vulnerability Management", status: "Non-Compliant", score: 38 },
      { id: "NCA-4.1", name: "Incident Response", status: "Compliant", score: 88 },
      { id: "SAMA-5", name: "Third Party Security", status: "Non-Compliant", score: 29 },
    ],
  },
  Government: {
    companyName: "Ministry of Digital Infrastructure",
    endpoints: 12400,
    users: 8750,
    alerts: 113,
    complianceScore: 74,
    threatLevel: "Critical",
    incidents: [
      {
        id: "INC-9201",
        title: "APT Activity Detected — Persistence via Scheduled Task",
        severity: "Critical",
        status: "Investigating",
        time: "4 min ago",
        affectedAssets: ["GOV-SRV-017", "GOV-SRV-021"],
        mitre: "T1053.005 - Scheduled Task",
        description: "Threat intelligence match to known APT group. Persistence mechanism deployed via scheduled task. Network isolation initiated.",
      },
      {
        id: "INC-9200",
        title: "Data Exfiltration Attempt via DNS Tunneling",
        severity: "High",
        status: "Triaged",
        time: "1h ago",
        affectedAssets: ["DNS-SRV-02"],
        mitre: "T1048 - Exfiltration Over Alternative Protocol",
        description: "Anomalous DNS query volume detected. Pattern analysis indicates possible data exfiltration via DNS tunneling.",
      },
      {
        id: "INC-9199",
        title: "Unauthorized Cloud Storage Access",
        severity: "Medium",
        status: "Contained",
        time: "3h ago",
        affectedAssets: ["Cloud Storage Bucket: GOV-DOCS"],
        mitre: "T1530 - Data from Cloud Storage",
        description: "Access from unrecognized IP to sensitive document storage. Access revoked and audit trail captured.",
      },
    ],
    controls: [
      { id: "NCA-3.1", name: "Access Control", status: "Compliant", score: 91 },
      { id: "NCA-3.2", name: "Network Security", status: "Compliant", score: 85 },
      { id: "NCA-4.1", name: "Incident Response", status: "Partial", score: 67 },
      { id: "NCA-5.2", name: "Vulnerability Management", status: "Partial", score: 54 },
      { id: "NCA-7.1", name: "Cloud Security", status: "Non-Compliant", score: 41 },
      { id: "SAMA-12", name: "Supply Chain Security", status: "Non-Compliant", score: 22 },
    ],
  },
  Healthcare: {
    companyName: "Al Shifa Medical Center",
    endpoints: 2180,
    users: 1640,
    alerts: 29,
    complianceScore: 61,
    threatLevel: "High",
    incidents: [
      {
        id: "INC-4412",
        title: "Ransomware Precursor — Shadow Copy Deletion",
        severity: "Critical",
        status: "Investigating",
        time: "8 min ago",
        affectedAssets: ["MEDREC-SRV-01", "BACKUP-01"],
        mitre: "T1490 - Inhibit System Recovery",
        description: "Shadow copy deletion commands detected — ransomware precursor pattern. Isolation of affected servers initiated.",
      },
      {
        id: "INC-4411",
        title: "PHI Data Accessed from Unusual Location",
        severity: "High",
        status: "Triaged",
        time: "55 min ago",
        affectedAssets: ["EHR-DB-PROD"],
        mitre: "T1078 - Valid Accounts",
        description: "Patient health records accessed from an IP geolocation not matching any registered facility. MFA challenge sent.",
      },
      {
        id: "INC-4410",
        title: "Medical Device Network Anomaly",
        severity: "Medium",
        status: "Contained",
        time: "4h ago",
        affectedAssets: ["IoMT-Segment-B"],
        mitre: "T1046 - Network Service Discovery",
        description: "Unusual scanning activity originating from patient monitoring segment. Network ACL updated.",
      },
    ],
    controls: [
      { id: "NCA-3.1", name: "Access Control", status: "Partial", score: 72 },
      { id: "NCA-3.2", name: "Network Segmentation", status: "Non-Compliant", score: 44 },
      { id: "NCA-4.1", name: "Incident Response", status: "Partial", score: 58 },
      { id: "SAMA-8", name: "Data Protection", status: "Non-Compliant", score: 36 },
      { id: "NCA-5.2", name: "Vulnerability Management", status: "Compliant", score: 82 },
      { id: "NCA-7.1", name: "Medical Device Security", status: "Non-Compliant", score: 31 },
    ],
  },
  Tech: {
    companyName: "Vertex Systems",
    endpoints: 890,
    users: 620,
    alerts: 18,
    complianceScore: 82,
    threatLevel: "Medium",
    incidents: [
      {
        id: "INC-1103",
        title: "CI/CD Pipeline Injection Attempt",
        severity: "Critical",
        status: "Investigating",
        time: "22 min ago",
        affectedAssets: ["GitHub Actions Runner", "Build Server"],
        mitre: "T1195.001 - Compromise Software Dependencies",
        description: "Malicious package dependency detected in build pipeline. Build halted. Dependency hash mismatch confirmed.",
      },
      {
        id: "INC-1102",
        title: "API Key Exposed in Public Repository",
        severity: "High",
        status: "Contained",
        time: "2h ago",
        affectedAssets: ["prod-api-key-gcp"],
        mitre: "T1552.001 - Credentials In Files",
        description: "Hardcoded API key detected in public GitHub repository. Key rotated within 4 minutes of detection.",
      },
      {
        id: "INC-1101",
        title: "Unusual OAuth Token Usage",
        severity: "Medium",
        status: "Triaged",
        time: "5h ago",
        affectedAssets: ["OAuth Service"],
        mitre: "T1550.001 - Application Access Token",
        description: "OAuth token used from 2 geographies within 15 minutes. Token revoked pending user verification.",
      },
    ],
    controls: [
      { id: "NCA-3.1", name: "Access Control", status: "Compliant", score: 96 },
      { id: "NCA-3.2", name: "Network Security", status: "Compliant", score: 89 },
      { id: "SAMA-8", name: "Application Security", status: "Compliant", score: 84 },
      { id: "NCA-5.2", name: "Vulnerability Management", status: "Partial", score: 71 },
      { id: "NCA-7.1", name: "Cloud Security", status: "Partial", score: 68 },
      { id: "SAMA-12", name: "Supply Chain Security", status: "Partial", score: 55 },
    ],
  },
};

export interface Incident {
  id: string;
  title: string;
  severity: "Critical" | "High" | "Medium";
  status: "Investigating" | "Triaged" | "Contained" | "Resolved";
  time: string;
  affectedAssets: string[];
  mitre: string;
  description: string;
}

export interface ComplianceControl {
  id: string;
  name: string;
  status: "Compliant" | "Partial" | "Non-Compliant";
  score: number;
}

export function getSandboxData(profile: SandboxProfile) {
  const industryInput = profile?.industry || "";
  const industryKey = (Object.keys(industryProfiles) as Industry[]).find(
    (key) => key.toLowerCase() === industryInput.toLowerCase()
  ) || "Tech";

  const base = industryProfiles[industryKey];

  const personaInput = profile?.persona || "";
  const mttr = personaInput === "SOC Analyst" ? "18 min" :
    personaInput === "CISO" ? "24 min" : "31 min";

  const riskScore = 100 - base.complianceScore;

  const automationPlaybooks = [
    {
      id: "PB-001",
      name: "Ransomware Containment",
      description: "Isolate affected endpoints, kill suspicious processes, snapshot disks.",
      steps: ["Identify affected hosts", "Isolate from network", "Kill malicious processes", "Snapshot disk state", "Notify SOC team"],
      estimatedTime: "4 min",
      status: "Ready",
    },
    {
      id: "PB-002",
      name: "Credential Compromise Response",
      description: "Revoke sessions, reset passwords, notify user and manager.",
      steps: ["Revoke active sessions", "Force password reset", "Block suspicious IPs", "Alert user & manager", "Generate incident report"],
      estimatedTime: "2 min",
      status: "Ready",
    },
    {
      id: "PB-003",
      name: "Phishing Email Remediation",
      description: "Pull email from all mailboxes, block sender domain, scan attachments.",
      steps: ["Identify email recipients", "Remove from all mailboxes", "Block sender domain", "Scan attachments in sandbox", "Issue user advisory"],
      estimatedTime: "6 min",
      status: "Ready",
    },
  ];

  return {
    ...base,
    mttr,
    riskScore,
    persona: personaInput,
    mainChallenge: profile?.mainChallenge || "",
    automationPlaybooks,
  };
}
