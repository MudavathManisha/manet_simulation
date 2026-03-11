import NetworkCanvas from "./NetworkCanvas.jsx";
import { AreaChart, Area, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { C } from "../colors.js";

const SectionTitle = ({ children }) => (
  <p style={{ margin: "0 0 14px", fontSize: 10, color: "#4a7055", letterSpacing: 2, textTransform: "uppercase", borderBottom: "1px solid #1c2e1f", paddingBottom: 8 }}>
    {children}
  </p>
);

export default function NetworkTab({ state }) {
  const m = state?.metrics;
  if (!m) return (
    <div style={{ textAlign: "center", padding: "80px 0", color: C.textDim, fontSize: 13, letterSpacing: 1 }}>
      Press RUN to start the simulation
    </div>
  );

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 420px", gap: 20, alignItems: "start" }}>

      {/* LEFT — Network canvas */}
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
        <div style={{ padding: "14px 20px", borderBottom: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontSize: 11, color: C.textDim, letterSpacing: 2, textTransform: "uppercase" }}>Live Network Topology</span>
          <div style={{ display: "flex", gap: 16, fontSize: 10, color: C.textDim }}>
            <span><span style={{ color: C.green }}>●</span>  Normal</span>
            <span><span style={{ color: C.orange }}>●</span>  Suspected</span>
            <span><span style={{ color: "#555" }}>●</span>  Isolated</span>
          </div>
        </div>
        <NetworkCanvas state={state} width={700} height={460} />
      </div>

      {/* RIGHT — Panel */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* RL Info */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "18px 20px" }}>
          <SectionTitle>RL Agent Status</SectionTitle>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
            {[
              { label: "Exploration (ε)", value: m.epsilon, color: C.purple },
              { label: "Avg Reward",      value: m.avgReward, color: m.avgReward > -2 ? C.green : C.yellow },
              { label: "Q-Table Steps",   value: m.qSteps,   color: C.blue },
              { label: "Detection Rate",  value: `${m.detectionRate}%`, color: C.orange },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ background: C.surface, borderRadius: 7, padding: "10px 12px", border: `1px solid ${C.border}` }}>
                <p style={{ margin: "0 0 4px", fontSize: 10, color: C.textDim, letterSpacing: 1 }}>{label}</p>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color, lineHeight: 1 }}>{value}</p>
              </div>
            ))}
          </div>
          <p style={{ margin: "0 0 6px", fontSize: 10, color: C.textDim, letterSpacing: 1 }}>ε convergence</p>
          <div style={{ height: 6, background: C.surface, borderRadius: 3 }}>
            <div style={{
              height: "100%", borderRadius: 3, transition: "width 0.5s",
              width: `${Math.max(2, (1 - m.epsilon / 0.4) * 100)}%`,
              background: `linear-gradient(90deg, ${C.purple}, ${C.green})`,
            }} />
          </div>
        </div>

        {/* Drop breakdown */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "18px 20px" }}>
          <SectionTitle>Packet Drop Analysis</SectionTitle>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
            {[
              { label: "Delivered",      value: m.delivered,  color: C.green  },
              { label: "Dropped",        value: m.dropped,    color: C.red    },
              { label: "Before Isolation",value: m.preDrops,  color: C.orange },
              { label: "After Isolation", value: m.postDrops, color: C.yellow },
            ].map(({ label, value, color }) => (
              <div key={label} style={{ background: C.surface, borderRadius: 7, padding: "10px 12px", border: `1px solid ${C.border}` }}>
                <p style={{ margin: "0 0 4px", fontSize: 10, color: C.textDim, letterSpacing: 1 }}>{label}</p>
                <p style={{ margin: 0, fontSize: 18, fontWeight: 800, color, lineHeight: 1 }}>{value}</p>
              </div>
            ))}
          </div>
          <p style={{ margin: "0 0 6px", fontSize: 10, color: C.textDim }}>Before vs After Isolation</p>
          <div style={{ display: "flex", height: 8, borderRadius: 4, overflow: "hidden", gap: 1 }}>
            <div style={{ flex: Math.max(m.preDrops, 1), background: C.orange, opacity: 0.8 }} />
            <div style={{ flex: Math.max(m.postDrops, 0.1), background: C.yellow, opacity: 0.6 }} />
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.textDim, marginTop: 6 }}>
            <span style={{ color: C.orange }}>Before: {m.preDrops}</span>
            <span style={{ color: C.yellow }}>After: {m.postDrops}</span>
          </div>
        </div>

        {/* Routing log */}
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "18px 20px" }}>
          <SectionTitle>Recent Routing Decisions</SectionTitle>
          {!state.recentPaths?.length
            ? <p style={{ fontSize: 12, color: C.textDim, margin: 0 }}>Press RUN to see routing decisions...</p>
            : (
              <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 220, overflowY: "auto" }}>
                {state.recentPaths.map((p, i) => (
                  <div key={i} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "7px 10px", borderRadius: 6, fontSize: 11,
                    background: p.delivered ? "rgba(34,197,94,0.05)" : "rgba(239,68,68,0.06)",
                    border: `1px solid ${p.delivered ? C.green + "20" : C.red + "20"}`,
                  }}>
                    <span style={{ color: C.textDim, minWidth: 28, fontSize: 10 }}>T{p.tick}</span>
                    <div style={{ flex: 1, display: "flex", flexWrap: "wrap", gap: 3, alignItems: "center" }}>
                      {p.hops.map((h, j) => (
                        <span key={j} style={{ display: "flex", alignItems: "center", gap: 2 }}>
                          <span style={{
                            padding: "1px 6px", borderRadius: 3, fontSize: 10,
                            background: p.dropAt === h ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.08)",
                            color: p.dropAt === h ? C.red : "#4a8a5a",
                            border: `1px solid ${p.dropAt === h ? C.red + "40" : C.green + "20"}`,
                            fontWeight: p.dropAt === h ? 700 : 400,
                          }}>{h}</span>
                          {j < p.hops.length - 1 && <span style={{ color: C.border2, fontSize: 10 }}>→</span>}
                        </span>
                      ))}
                    </div>
                    {p.avoidedBH && (
                      <span style={{ fontSize: 10, color: C.blue, background: `${C.blue}15`, padding: "2px 7px", borderRadius: 4, whiteSpace: "nowrap" }}>
                        ↺ BH avoided
                      </span>
                    )}
                    <span style={{ fontWeight: 700, color: p.delivered ? C.green : C.red, fontSize: 11 }}>
                      {p.delivered ? "✓" : "✕"}
                    </span>
                  </div>
                ))}
              </div>
            )
          }
        </div>
      </div>
    </div>
  );
}
