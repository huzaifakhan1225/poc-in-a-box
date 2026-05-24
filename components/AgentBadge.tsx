interface AgentBadgeProps {
  label: string;
  color: string;
  bg: string;
  border: string;
  pulse?: boolean;
}

export default function AgentBadge({ label, color, bg, border, pulse = true }: AgentBadgeProps) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 6,
      fontSize: 11, fontWeight: 500, color,
      background: bg, border: `1px solid ${border}`,
      borderRadius: 20, padding: "3px 10px",
    }}>
      <span style={{
        width: 6, height: 6, borderRadius: "50%", background: color, flexShrink: 0,
        animation: pulse ? "agentPulse 1.4s ease-in-out infinite" : "none",
      }} />
      {label}
    </span>
  );
}
