"use client";

import { motion } from "framer-motion";
import { Server, Shield, Cloud, Monitor, Users, Database, Wifi, Lock } from "lucide-react";

interface Node {
  id: string;
  icon: React.ElementType;
  label: string;
  color: string;
  ring: string;
  x: number;
  y: number;
}

interface Edge {
  from: string;
  to: string;
}

const NODES: Node[] = [
  { id: "cloud",    icon: Cloud,    label: "Cloud",       color: "text-sky-400",    ring: "border-sky-500/40 bg-sky-500/10",    x: 175, y: 20  },
  { id: "fw",       icon: Shield,   label: "Firewall",    color: "text-amber-400",  ring: "border-amber-500/40 bg-amber-500/10", x: 175, y: 115 },
  { id: "srv1",     icon: Server,   label: "Server",      color: "text-blue-400",   ring: "border-blue-500/40 bg-blue-500/10",   x: 60,  y: 210 },
  { id: "srv2",     icon: Server,   label: "Server",      color: "text-blue-400",   ring: "border-blue-500/40 bg-blue-500/10",   x: 290, y: 210 },
  { id: "db",       icon: Database, label: "Database",    color: "text-purple-400", ring: "border-purple-500/40 bg-purple-500/10", x: 175, y: 210 },
  { id: "router",   icon: Wifi,     label: "Network",     color: "text-green-400",  ring: "border-green-500/40 bg-green-500/10",  x: 60,  y: 310 },
  { id: "ep",       icon: Monitor,  label: "Endpoint",    color: "text-cyan-400",   ring: "border-cyan-500/40 bg-cyan-500/10",   x: 290, y: 310 },
  { id: "auth",     icon: Lock,     label: "Auth",        color: "text-rose-400",   ring: "border-rose-500/40 bg-rose-500/10",   x: 175, y: 310 },
  { id: "users",    icon: Users,    label: "Users",       color: "text-indigo-400", ring: "border-indigo-500/40 bg-indigo-500/10", x: 175, y: 400 },
];

const EDGES: Edge[] = [
  { from: "cloud",  to: "fw"     },
  { from: "fw",     to: "srv1"   },
  { from: "fw",     to: "db"     },
  { from: "fw",     to: "srv2"   },
  { from: "srv1",   to: "router" },
  { from: "db",     to: "auth"   },
  { from: "srv2",   to: "ep"     },
  { from: "router", to: "users"  },
  { from: "auth",   to: "users"  },
  { from: "ep",     to: "users"  },
];

// How many nodes are visible per step (0-indexed step)
const NODES_PER_STEP = [2, 3, 5, 6, 8, 9];

function getNodeCenter(node: Node) {
  return { cx: node.x + 24, cy: node.y + 24 };
}

export default function InfraViz({ stepIndex }: { stepIndex: number }) {
  const visibleCount = NODES_PER_STEP[Math.min(stepIndex, NODES_PER_STEP.length - 1)];
  const visibleIds = new Set(NODES.slice(0, visibleCount).map((n) => n.id));

  const visibleEdges = EDGES.filter(
    (e) => visibleIds.has(e.from) && visibleIds.has(e.to)
  );

  return (
    <div className="relative w-full h-full flex items-center justify-center select-none">
      {/* Background grid */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            "linear-gradient(rgba(99,179,237,0.15) 1px, transparent 1px), linear-gradient(90deg, rgba(99,179,237,0.15) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* SVG edges */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 400 460"
        preserveAspectRatio="xMidYMid meet"
      >
        {visibleEdges.map((edge) => {
          const fromNode = NODES.find((n) => n.id === edge.from)!;
          const toNode   = NODES.find((n) => n.id === edge.to)!;
          const { cx: x1, cy: y1 } = getNodeCenter(fromNode);
          const { cx: x2, cy: y2 } = getNodeCenter(toNode);
          return (
            <motion.line
              key={`${edge.from}-${edge.to}`}
              x1={x1} y1={y1} x2={x2} y2={y2}
              stroke="rgba(99,179,237,0.25)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          );
        })}
      </svg>

      {/* Nodes */}
      <div className="absolute inset-0">
        <div className="relative" style={{ width: 400, height: 460, margin: "0 auto" }}>
          {NODES.map((node, i) => {
            const visible = visibleIds.has(node.id);
            const Icon = node.icon;
            return (
              <motion.div
                key={node.id}
                style={{ position: "absolute", left: node.x, top: node.y }}
                initial={{ opacity: 0, scale: 0.4 }}
                animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
                transition={{ duration: 0.45, delay: visible ? i * 0.08 : 0, ease: "backOut" }}
              >
                {/* Pulse ring */}
                {visible && (
                  <motion.div
                    className={`absolute inset-0 rounded-xl border ${node.ring}`}
                    animate={{ scale: [1, 1.35, 1], opacity: [0.6, 0, 0.6] }}
                    transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut", delay: i * 0.3 }}
                  />
                )}
                <div className={`w-12 h-12 rounded-xl border flex flex-col items-center justify-center gap-0.5 ${node.ring}`}>
                  <Icon className={`w-5 h-5 ${node.color}`} />
                </div>
                <p className="text-center text-[9px] text-slate-500 mt-1 leading-none">{node.label}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
