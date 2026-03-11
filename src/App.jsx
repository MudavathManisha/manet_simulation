import { useState, useEffect, useRef, useCallback } from "react";
import { MANETSim } from "./simulation/MANETSim.js";
import NetworkTab from "./components/NetworkTab.jsx";
import PerformanceTab from "./components/PerformanceTab.jsx";
import OutcomesTab from "./components/OutcomesTab.jsx";
import { C } from "./colors.js";


const TABS = [
  { id: "network",     label: "Network Topology",  num: "01" },
  { id: "performance", label: "Performance",        num: "02" },
  { id: "detection",   label: "Expected Outcomes",  num: "03" },
];

export default function App() {
  const [tab, setTab]           = useState("network");
  const [state, setState]       = useState(null);
  const [running, setRunning]   = useState(false);
  const [numNodes, setNumNodes] = useState(12);
  const [numMal, setNumMal]     = useState(2);
  const [started, setStarted]   = useState(false);

  const simRef   = useRef(null);
  const timerRef = useRef(null);

  const initSim = useCallback(() => {
    simRef.current = new MANETSim(numNodes, numMal);
    setState(simRef.current.init());
    setStarted(false);
    setRunning(false);
  }, [numNodes, numMal]);

  useEffect(() => { initSim(); }, [initSim]);

  useEffect(() => {
    if (!running || !simRef.current) return;
    timerRef.current = setInterval(() => {
      const sim = simRef.current;
      sim.activeAnims = sim.activeAnims
        .map(a => ({ ...a, progress: Math.min(1, a.progress + a.speed) }))
        .map(a => ({ ...a, done: a.progress >= 1 }))
        .filter(a => !a.done);
      setState(sim.step(3));
    }, 120);
    return () => clearInterval(timerRef.current);
  }, [running]);

  const handleRun   = () => { setStarted(true); setRunning(r => !r); };
  const handleReset = () => { clearInterval(timerRef.current); initSim(); };

  const tick = state?.tick ?? 0;
  const m    = state?.metrics;

  const statStrip = m ? [
    { label: "PDR (AI Routing)",    value: `${m.pdr}%`,      color: C.green  },
    { label: "PDR Gain vs Baseline",value: `+${m.pdrGain}%`, color: m.pdrGain >= 15 ? C.green : C.yellow },
    { label: "Delivered",           value: m.delivered,      color: C.cyan   },
    { label: "Dropped",             value: m.dropped,        color: C.red    },
    { label: "BH Detected",         value: m.bhDetected,     color: C.orange },
    { label: "BH Isolated",         value: m.isolated,       color: C.red    },
    { label: "Avg Delay",           value: `${m.avgDelay}h`, color: C.yellow },
    { label: "Throughput",          value: `${m.throughput}`, color: C.blue  },
  ] : [];

  return (
    <div style={{ background: C.bg, minHeight: "100vh", fontFamily: "'Courier New', monospace", color: C.textMid }}>

      {/* ══════ HEADER ══════ */}
      <header style={{
        background: C.surface, borderBottom: `1px solid ${C.border}`,
        padding: "0 36px", display: "flex", alignItems: "stretch", justifyContent: "space-between",
      }}>
        {/* Title */}
        <div style={{ padding: "20px 0", paddingRight: 36, borderRight: `1px solid ${C.border}` }}>
          {/* <p style={{ margin: 0, fontSize: 10, color: C.textDim, letterSpacing: 3, textTransform: "uppercase", marginBottom: 6 }}>
            B.Tech Final Year Project · Department of CSE
          </p> */}
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: C.green, letterSpacing: 0.5, lineHeight: 1 }}>
            AI-Based Routing with Black Hole Detection
          </h1>
          <p style={{ margin: 0, fontSize: 11, color: C.textDim, marginTop: 6, letterSpacing: 1 }}>
            Reinforcement Learning · Trust Evaluation · Secure Packet Transmission in MANETs
          </p>
        </div>

        {/* Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: 0 }}>

          {/* Config — only shown before start */}
          {!started && (
            <div style={{ display: "flex", alignItems: "center", gap: 20, padding: "0 28px", borderRight: `1px solid ${C.border}` }}>
              <span style={{ fontSize: 10, color: C.textDim, letterSpacing: 2, textTransform: "uppercase" }}>Simulation Config</span>
              {[
                { label: "Nodes", val: numNodes, set: setNumNodes, opts: [8,10,12,15,20], col: C.green },
                { label: "Attackers", val: numMal, set: setNumMal, opts: [1,2,3,4], col: C.red },
              ].map(({ label, val, set, opts, col }) => (
                <div key={label}>
                  <p style={{ margin: "0 0 4px", fontSize: 10, color: C.textDim, letterSpacing: 1 }}>{label}</p>
                  <select value={val} onChange={e => set(+e.target.value)} style={{
                    background: C.card, border: `1px solid ${C.border2}`, color: col,
                    borderRadius: 5, padding: "6px 12px", fontSize: 13,
                    fontFamily: "inherit", cursor: "pointer", outline: "none",
                  }}>
                    {opts.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}

          {/* Tick */}
          <div style={{ padding: "0 28px", borderRight: `1px solid ${C.border}`, textAlign: "center" }}>
            <p style={{ margin: "0 0 4px", fontSize: 10, color: C.textDim, letterSpacing: 2, textTransform: "uppercase" }}>Tick</p>
            <p style={{ margin: 0, fontSize: 30, fontWeight: 800, color: C.green, lineHeight: 1 }}>{String(tick).padStart(3,"0")}</p>
          </div>

          {/* Status */}
          <div style={{ padding: "0 28px", borderRight: `1px solid ${C.border}`, textAlign: "center" }}>
            <p style={{ margin: "0 0 6px", fontSize: 10, color: C.textDim, letterSpacing: 2, textTransform: "uppercase" }}>Status</p>
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 7,
              padding: "5px 12px", borderRadius: 20,
              background: running ? `${C.green}18` : `${C.textDim}10`,
              border: `1px solid ${running ? C.green + "50" : C.border}`,
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: "50%", display: "inline-block",
                background: running ? C.green : C.textDim,
                boxShadow: running ? `0 0 8px ${C.green}` : "none",
              }} />
              <span style={{ fontSize: 11, color: running ? C.green : C.textDim, letterSpacing: 1 }}>
                {running ? "RUNNING" : started ? "PAUSED" : "READY"}
              </span>
            </div>
          </div>

          {/* Buttons */}
          <div style={{ padding: "0 28px", display: "flex", gap: 10 }}>
            <button onClick={handleRun} style={{
              padding: "10px 28px", borderRadius: 6, cursor: "pointer", fontFamily: "inherit",
              fontWeight: 700, fontSize: 12, letterSpacing: 2, transition: "all 0.2s",
              border: `1px solid ${running ? C.yellow + "60" : C.green + "60"}`,
              background: running ? `${C.yellow}18` : `${C.green}18`,
              color: running ? C.yellow : C.green,
            }}>
              {running ? "⏸  PAUSE" : "▶  RUN"}
            </button>
            <button onClick={handleReset} style={{
              padding: "10px 20px", borderRadius: 6, cursor: "pointer", fontFamily: "inherit",
              fontSize: 12, letterSpacing: 1, transition: "all 0.2s",
              border: `1px solid ${C.border2}`, background: "transparent", color: C.textDim,
            }}>
              ↺ RESET
            </button>
          </div>
        </div>
      </header>

      {/* ══════ STATS STRIP ══════ */}
      {m && (
        <div style={{
          display: "grid", gridTemplateColumns: `repeat(${statStrip.length}, 1fr)`,
          background: C.surface, borderBottom: `1px solid ${C.border}`,
        }}>
          {statStrip.map(({ label, value, color }, i) => (
            <div key={i} style={{
              padding: "14px 20px",
              borderRight: i < statStrip.length - 1 ? `1px solid ${C.border}` : "none",
            }}>
              <p style={{ margin: "0 0 5px", fontSize: 10, color: C.textDim, letterSpacing: 1.5, textTransform: "uppercase" }}>{label}</p>
              <p style={{ margin: 0, fontSize: 22, fontWeight: 800, color, lineHeight: 1 }}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* ══════ TAB BAR ══════ */}
      <nav style={{
        background: C.surface, borderBottom: `1px solid ${C.border}`,
        padding: "0 36px", display: "flex", gap: 0,
      }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: "16px 28px", cursor: "pointer", background: "transparent",
            border: "none", borderBottom: `2px solid ${tab === t.id ? C.green : "transparent"}`,
            color: tab === t.id ? C.green : C.textDim,
            fontFamily: "inherit", fontSize: 11, letterSpacing: 2,
            textTransform: "uppercase", marginBottom: -1, transition: "all 0.2s",
          }}>
            <span style={{ opacity: 0.4, marginRight: 8 }}>{t.num}</span>
            {t.label}
          </button>
        ))}
      </nav>

      {/* ══════ CONTENT ══════ */}
      <main style={{ padding: "28px 36px", display: "flex", flexDirection: "column", gap: 20 }}>
        {tab === "network"     && <NetworkTab     state={state} />}
        {tab === "performance" && <PerformanceTab state={state} />}
        {tab === "detection"   && <OutcomesTab    state={state} />}
      </main>

    </div>
  );
}
