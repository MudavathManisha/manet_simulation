import { AreaChart, Area, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { C } from "../colors.js";

const STATUS = {
  achieved: { color: C.green,  label: "✓  ACHIEVED",    bg: `${C.green}12`  },
  progress: { color: C.yellow, label: "⟳  IN PROGRESS", bg: `${C.yellow}10` },
  pending:  { color: "#4a7055", label: "○  PENDING",      bg: "transparent"  },
};

function OutcomeCard({ num, title, desc, accentColor, status, children }) {
  const s = STATUS[status];
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
      {/* Color top bar */}
      <div style={{ height: 3, background: accentColor }} />
      {/* Header */}
      <div style={{ padding: "18px 24px 16px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 10, color: C.textDim, letterSpacing: 2, textTransform: "uppercase" }}>
              Outcome {num}
            </span>
            <div style={{
              padding: "3px 10px", borderRadius: 20,
              background: s.bg, border: `1px solid ${s.color}40`,
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: "50%", display: "inline-block",
                background: s.color,
                boxShadow: status === "achieved" ? `0 0 8px ${s.color}` : "none",
              }} />
              <span style={{ fontSize: 10, color: s.color, fontWeight: 700, letterSpacing: 1 }}>{s.label}</span>
            </div>
          </div>
          <h3 style={{ margin: "0 0 6px", fontSize: 15, fontWeight: 700, color: C.text, lineHeight: 1.3 }}>{title}</h3>
          <p style={{ margin: 0, fontSize: 12, color: C.textDim, lineHeight: 1.6 }}>{desc}</p>
        </div>
      </div>
      {/* Content */}
      <div style={{ padding: "18px 24px" }}>{children}</div>
    </div>
  );
}

function LiveBar({ label, value, max, color, suffix = "" }) {
  const pct = Math.min(100, (value / Math.max(1, max)) * 100);
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 11, color: C.textDim }}>{label}</span>
        <span style={{ fontSize: 11, color, fontWeight: 700 }}>{value}{suffix}</span>
      </div>
      <div style={{ height: 6, background: C.surface, borderRadius: 3 }}>
        <div style={{ height: "100%", width: `${pct}%`, background: `linear-gradient(90deg, ${color}80, ${color})`, borderRadius: 3, transition: "width 0.5s ease" }} />
      </div>
    </div>
  );
}

function MiniChart({ data, dataKey, color, height = 90, domain = ["auto","auto"], secondKey, secondColor, formatter }) {
  if (!data?.length) return null;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`og${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.22} />
            <stop offset="95%" stopColor={color} stopOpacity={0.01} />
          </linearGradient>
          {secondKey && <linearGradient id={`og${secondKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={secondColor} stopOpacity={0.12} />
            <stop offset="95%" stopColor={secondColor} stopOpacity={0.01} />
          </linearGradient>}
        </defs>
        <YAxis hide domain={domain} />
        <Tooltip contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 11, fontFamily: "monospace" }} formatter={formatter} />
        <Area type="monotone" dataKey={dataKey} stroke={color} fill={`url(#og${dataKey})`} strokeWidth={2} dot={false} />
        {secondKey && <Area type="monotone" dataKey={secondKey} stroke={secondColor} fill={`url(#og${secondKey})`} strokeWidth={1.5} strokeDasharray="5 3" dot={false} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}

export default function OutcomesTab({ state }) {
  const m = state?.metrics;
  if (!m) return <div style={{ textAlign: "center", padding: "80px 0", color: C.textDim, fontSize: 13 }}>Press RUN to start</div>;

  const epsPct     = +((1 - m.epsilon / 0.4) * 100).toFixed(0);
  const topoAdapts = Math.floor(state.tick / 7);
  const st = (ok, partial) => ok ? "achieved" : partial ? "progress" : "pending";

  const o1 = st(m.isolated > 0 && m.detectionRate >= 50, m.bhDetected > 0);
  const o2 = st(m.pdrGain >= 20, m.pdrGain > 5);
  const o3 = st(m.epsilon < 0.12, m.epsilon < 0.25);
  const o4 = st(topoAdapts >= 3, topoAdapts >= 1);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

      {/* ── Outcome 1 ── */}
      <OutcomeCard num={1} title="Improved Routing Accuracy" accentColor={C.green} status={o1}
        desc="Expected to effectively detect and avoid black hole nodes, improving packet delivery reliability.">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Node trust bars */}
          <div>
            <p style={{ margin: "0 0 12px", fontSize: 11, color: C.textDim, letterSpacing: 1, textTransform: "uppercase" }}>Live Node Trust Scores</p>
            {state.nodes.slice().sort((a, b) => a.trust - b.trust).map(n => {
              const tc = n.isIsolated ? "#3a3a3a" : n.trust > 0.65 ? C.green : n.trust > 0.35 ? C.yellow : C.red;
              return (
                <div key={n.id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 7 }}>
                  <span style={{ fontSize: 11, color: C.textDim, minWidth: 26 }}>N{n.id}</span>
                  <div style={{ flex: 1, height: 6, background: C.surface, borderRadius: 3 }}>
                    <div style={{ height: "100%", width: `${n.trust * 100}%`, background: tc, borderRadius: 3, transition: "width 0.5s" }} />
                  </div>
                  <span style={{ fontSize: 11, color: tc, minWidth: 34, textAlign: "right", fontWeight: 600 }}>{n.trust.toFixed(2)}</span>
                  <span style={{ fontSize: 12, minWidth: 14 }}>{n.isIsolated ? "☠" : n.role === "suspected" ? "⚠" : ""}</span>
                </div>
              );
            })}
          </div>
          {/* Stats + event feed */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {[
                { l: "BH Detected", v: m.bhDetected, c: C.orange },
                { l: "BH Isolated", v: m.isolated,   c: C.red    },
                { l: "Delivered",   v: m.delivered,  c: C.green  },
                { l: "Dropped",     v: m.dropped,    c: C.red    },
              ].map(({ l, v, c }) => (
                <div key={l} style={{ background: C.surface, borderRadius: 8, padding: "10px 14px", border: `1px solid ${C.border}` }}>
                  <p style={{ margin: "0 0 4px", fontSize: 10, color: C.textDim }}>{l}</p>
                  <p style={{ margin: 0, fontSize: 20, fontWeight: 800, color: c, lineHeight: 1 }}>{v}</p>
                </div>
              ))}
            </div>
            <div>
              <p style={{ margin: "0 0 8px", fontSize: 10, color: C.textDim, textTransform: "uppercase", letterSpacing: 1 }}>Detection Events</p>
              <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 130, overflowY: "auto" }}>
                {!state.detLog?.length
                  ? <p style={{ fontSize: 12, color: C.textDim, margin: 0, lineHeight: 1.8 }}>No events yet. BH nodes blending in — trust eroding with each dropped packet.</p>
                  : [...state.detLog].reverse().map((e, i) => (
                    <div key={i} style={{
                      display: "flex", justifyContent: "space-between",
                      padding: "6px 10px", borderRadius: 6, fontSize: 11,
                      background: e.event === "ISOLATED" ? "rgba(239,68,68,0.08)" : "rgba(249,115,22,0.07)",
                      border: `1px solid ${e.event === "ISOLATED" ? C.red : C.orange}25`,
                    }}>
                      <span style={{ color: e.event === "ISOLATED" ? C.red : C.orange, fontWeight: 700 }}>
                        {e.event === "ISOLATED" ? "☠ ISOLATED" : "⚠ FLAGGED"} — Node {e.node}
                      </span>
                      <span style={{ color: C.textDim }}>T{e.tick} · trust {e.trust}</span>
                    </div>
                  ))
                }
              </div>
            </div>
          </div>
        </div>
      </OutcomeCard>

      {/* ── Outcome 2 ── */}
      <OutcomeCard num={2} title="Enhanced Network Efficiency" accentColor={C.blue} status={o2}
        desc="Expected to increase Packet Delivery Ratio (PDR) by 20–30% and reduce end-to-end delay under attack conditions.">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <p style={{ margin: 0, fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: 1 }}>PDR Comparison</p>
              <span style={{ fontSize: 11, color: m.pdrGain >= 20 ? C.green : C.yellow, fontWeight: 700 }}>
                Gain: +{m.pdrGain}% {m.pdrGain >= 20 ? "✓" : ""}
              </span>
            </div>
            <MiniChart data={state.pdrCompare} dataKey="withAI" color={C.green} secondKey="noAI" secondColor={C.red}
              height={110} domain={[0,100]} formatter={(v,n) => [`${v}%`, n === "withAI" ? "With RL" : "No AI"]} />
            <div style={{ display: "flex", gap: 16, marginTop: 8, fontSize: 11 }}>
              <span style={{ color: C.textDim }}>RL: <span style={{ color: C.green, fontWeight: 700 }}>{m.pdr}%</span></span>
              <span style={{ color: C.textDim }}>No AI: <span style={{ color: C.red }}>{m.basePdr}%</span></span>
            </div>
          </div>
          <div>
            <p style={{ margin: "0 0 10px", fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: 1 }}>Delay & Throughput</p>
            <MiniChart data={state.delayHist} dataKey="value" color={C.yellow} height={90} formatter={v => [`${v} hops`, "Delay"]} />
            <div style={{ marginTop: 14 }}>
              <LiveBar label="Throughput (pkts/tick)" value={m.throughput} max={3} color={C.blue} />
              <LiveBar label="Current PDR" value={m.pdr} max={100} color={m.pdr > 70 ? C.green : C.yellow} suffix="%" />
            </div>
          </div>
        </div>
      </OutcomeCard>

      {/* ── Outcome 3 ── */}
      <OutcomeCard num={3} title="Low Computational Overhead" accentColor={C.purple} status={o3}
        desc="Q-learning–based routing operates with minimal processing cost, suitable for resource-constrained MANET environments.">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div>
            <p style={{ margin: "0 0 10px", fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: 1 }}>ε Decay Over Time</p>
            <MiniChart data={state.overheadHist} dataKey="epsilon" color={C.purple} height={100} domain={[0,40]} formatter={v => [`${v}%`, "ε"]} />
            <p style={{ margin: "10px 0 0", fontSize: 11, color: C.textDim, lineHeight: 1.7 }}>
              High ε = random exploration (overhead). As ε → 0, agent exploits learned routes — minimal computation.
            </p>
          </div>
          <div>
            <p style={{ margin: "0 0 12px", fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: 1 }}>Convergence Status</p>
            <div style={{ background: C.surface, borderRadius: 8, padding: "14px 16px", border: `1px solid ${C.border}`, marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 11 }}>
                <span style={{ color: C.textDim }}>Learning convergence</span>
                <span style={{ color: m.epsilon < 0.12 ? C.green : C.yellow, fontWeight: 700 }}>{epsPct}%</span>
              </div>
              <div style={{ height: 8, background: C.card, borderRadius: 4 }}>
                <div style={{ height: "100%", width: `${epsPct}%`, background: `linear-gradient(90deg, ${C.purple}, ${C.green})`, borderRadius: 4, transition: "width 0.5s" }} />
              </div>
              <p style={{ margin: "8px 0 0", fontSize: 11, color: m.epsilon < 0.1 ? C.green : m.epsilon < 0.2 ? C.yellow : C.orange, fontWeight: 700 }}>
                {m.epsilon < 0.1 ? "✓ Converged — minimal overhead" : m.epsilon < 0.2 ? "Near-optimal routing" : "Active exploration phase"}
              </p>
            </div>
            <LiveBar label="Q-table updates" value={Math.min(m.qSteps, 500)} max={500} color={C.purple} />
            <LiveBar label="Avg reward (0 = optimal)" value={Math.max(0, m.avgReward + 10)} max={10} color={m.avgReward > -2 ? C.green : C.yellow} />
          </div>
        </div>
      </OutcomeCard>

      {/* ── Outcome 4 ── */}
      <OutcomeCard num={4} title="Adaptive & Scalable Performance" accentColor={C.orange} status={o4}
        desc="System dynamically adapts to topology changes and scales efficiently with increasing network size.">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div>
            <p style={{ margin: "0 0 10px", fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: 1 }}>Trust Recovery After Isolation</p>
            <MiniChart data={state.trustHist} dataKey="value" color={C.orange} height={100} domain={[0,1]} formatter={v => [v, "Avg Trust"]} />
            <p style={{ margin: "10px 0 0", fontSize: 11, color: C.textDim, lineHeight: 1.7 }}>
              Trust dips during active attack, then recovers after black hole isolation — demonstrating adaptive resilience.
            </p>
          </div>
          <div>
            <p style={{ margin: "0 0 12px", fontSize: 11, color: C.textDim, textTransform: "uppercase", letterSpacing: 1 }}>Scalability Metrics</p>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
              {[
                { l: "Topology Rebuilds", v: topoAdapts,   c: C.orange, note: "every 7 ticks" },
                { l: "Active Nodes",      v: `${state.nodes.length - m.isolated}/${state.nodes.length}`, c: C.blue, note: "excl. isolated" },
              ].map(({ l, v, c, note }) => (
                <div key={l} style={{ background: C.surface, borderRadius: 8, padding: "12px 14px", border: `1px solid ${C.border}` }}>
                  <p style={{ margin: "0 0 4px", fontSize: 10, color: C.textDim }}>{l}</p>
                  <p style={{ margin: "0 0 2px", fontSize: 22, fontWeight: 800, color: c, lineHeight: 1 }}>{v}</p>
                  <p style={{ margin: 0, fontSize: 10, color: C.textDim }}>{note}</p>
                </div>
              ))}
            </div>
            <LiveBar label="Network avg trust" value={+(m.avgTrust * 100).toFixed(0)} max={100} color={m.avgTrust > 0.7 ? C.green : C.yellow} suffix="%" />
            <LiveBar label="Throughput" value={m.throughput} max={3} color={C.blue} suffix=" p/t" />
            <p style={{ margin: "8px 0 0", fontSize: 11, color: C.textDim, lineHeight: 1.7 }}>
              Node mobility handled every 7 ticks. RL agent re-learns optimal paths automatically after each topology change.
            </p>
          </div>
        </div>
      </OutcomeCard>

    </div>
  );
}
