import { AreaChart, Area, YAxis, XAxis, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { C } from "../colors.js";

const SectionTitle = ({ children }) => (
  <p style={{ margin: "0 0 14px", fontSize: 10, color: C.textDim, letterSpacing: 2, textTransform: "uppercase", borderBottom: `1px solid ${C.border}`, paddingBottom: 8 }}>
    {children}
  </p>
);

function MiniChart({ data, dataKey, color, height = 90, domain = ["auto","auto"], secondKey, secondColor, formatter }) {
  if (!data?.length) return <div style={{ height, display: "flex", alignItems: "center", justifyContent: "center", color: C.textDim, fontSize: 11 }}>Waiting for data...</div>;
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={`g${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.25} />
            <stop offset="95%" stopColor={color} stopOpacity={0.02} />
          </linearGradient>
          {secondKey && <linearGradient id={`g${secondKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={secondColor} stopOpacity={0.15} />
            <stop offset="95%" stopColor={secondColor} stopOpacity={0.02} />
          </linearGradient>}
        </defs>
        <YAxis hide domain={domain} />
        <Tooltip
          contentStyle={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 11, fontFamily: "monospace" }}
          formatter={formatter}
        />
        <Area type="monotone" dataKey={dataKey} stroke={color} fill={`url(#g${dataKey})`} strokeWidth={2} dot={false} />
        {secondKey && <Area type="monotone" dataKey={secondKey} stroke={secondColor} fill={`url(#g${secondKey})`} strokeWidth={1.5} strokeDasharray="5 3" dot={false} />}
      </AreaChart>
    </ResponsiveContainer>
  );
}

function MetricCard({ label, value, sub, color, trend }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "18px 20px", position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: 0, left: 0, width: 3, height: "100%", background: color }} />
      <p style={{ margin: "0 0 6px", fontSize: 10, color: C.textDim, letterSpacing: 1.5, textTransform: "uppercase", paddingLeft: 10 }}>{label}</p>
      <p style={{ margin: 0, fontSize: 28, fontWeight: 800, color, lineHeight: 1, fontFamily: "monospace", paddingLeft: 10 }}>{value}</p>
      {sub && <p style={{ margin: "5px 0 0", fontSize: 11, color: C.textDim, paddingLeft: 10 }}>{sub}</p>}
    </div>
  );
}

export default function PerformanceTab({ state }) {
  const m = state?.metrics;
  if (!m) return <div style={{ textAlign: "center", padding: "80px 0", color: C.textDim, fontSize: 13 }}>Press RUN to start</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>

      {/* KPI row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14 }}>
        <MetricCard label="PDR with RL"     value={`${m.pdr}%`}      color={C.green}  sub={`Baseline (no AI): ${m.basePdr}%`} />
        <MetricCard label="PDR Gain"        value={`+${m.pdrGain}%`} color={m.pdrGain >= 20 ? C.green : C.yellow} sub="vs no-AI routing" />
        <MetricCard label="Avg Delay"       value={`${m.avgDelay}`}  color={C.yellow} sub="hops per packet" />
        <MetricCard label="Throughput"      value={`${m.throughput}`}color={C.blue}   sub="packets / tick" />
      </div>

      {/* PDR comparison — full width */}
      <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "20px 24px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <SectionTitle>Packet Delivery Ratio — RL Routing vs No-AI Baseline</SectionTitle>
          <div style={{ display: "flex", gap: 20, fontSize: 11, color: C.textDim, marginTop: -10 }}>
            <span><span style={{ color: C.green, marginRight: 5 }}>●</span>With RL ({m.pdr}%)</span>
            <span><span style={{ color: C.red, marginRight: 5 }}>●</span>No AI ({m.basePdr}%)</span>
            <span style={{ color: m.pdrGain >= 20 ? C.green : C.yellow, fontWeight: 700 }}>+{m.pdrGain}% gain</span>
          </div>
        </div>
        <MiniChart
          data={state.pdrCompare} dataKey="withAI" color={C.green}
          secondKey="noAI" secondColor={C.red} height={140} domain={[0, 100]}
          formatter={(v, n) => [`${v}%`, n === "withAI" ? "With RL" : "No AI"]}
        />
      </div>

      {/* 2-column charts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "20px 24px" }}>
          <SectionTitle>End-to-End Delay (hops)</SectionTitle>
          <MiniChart data={state.delayHist} dataKey="value" color={C.yellow} height={110} formatter={v => [`${v} hops`, "Delay"]} />
        </div>
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "20px 24px" }}>
          <SectionTitle>Throughput (packets / tick)</SectionTitle>
          <MiniChart data={state.throughputHist} dataKey="value" color={C.blue} height={110} formatter={v => [`${v}`, "Throughput"]} />
        </div>
      </div>

      {/* 2-column charts */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "20px 24px" }}>
          <SectionTitle>RL Reward Convergence</SectionTitle>
          <p style={{ margin: "0 0 10px", fontSize: 11, color: C.textDim, lineHeight: 1.6 }}>
            As the agent avoids black holes, average reward converges toward 0 — indicating optimal path selection.
          </p>
          <MiniChart data={state.rewardHist} dataKey="value" color={C.purple} height={100} formatter={v => [v, "Avg Reward"]} />
        </div>
        <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "20px 24px" }}>
          <SectionTitle>Network Average Trust Score</SectionTitle>
          <p style={{ margin: "0 0 10px", fontSize: 11, color: C.textDim, lineHeight: 1.6 }}>
            Trust recovers after black hole isolation — demonstrating system resilience and network self-healing.
          </p>
          <MiniChart data={state.trustHist} dataKey="value" color={C.cyan} height={100} domain={[0,1]} formatter={v => [v, "Avg Trust"]} />
        </div>
      </div>

    </div>
  );
}
