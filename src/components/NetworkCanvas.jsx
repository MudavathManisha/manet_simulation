import { useEffect, useRef } from "react";

export default function NetworkCanvas({ state, width = 540, height = 480 }) {
  const cvs = useRef(null);
  const raf = useRef(null);

  useEffect(() => {
    if (!cvs.current || !state) return;
    const ctx = cvs.current.getContext("2d");
    const { nodes, adj, activeAnims, dropEvents } = state;

    const px = n => (n.x / 520) * width;
    const py = n => (n.y / 520) * height;

    const draw = () => {
      const now = performance.now();
      ctx.clearRect(0, 0, width, height);

      // Background
      ctx.fillStyle = "#0a0f0b";
      ctx.fillRect(0, 0, width, height);

      // Subtle dot grid
      ctx.fillStyle = "rgba(34,197,94,0.04)";
      for (let x = 20; x < width; x += 30) {
        for (let y = 20; y < height; y += 30) {
          ctx.beginPath(); ctx.arc(x, y, 1, 0, Math.PI * 2); ctx.fill();
        }
      }

      // Links
      if (adj) {
        for (let i = 0; i < nodes.length; i++) {
          for (const j of (adj[i] || [])) {
            if (j <= i) continue;
            const a = nodes[i], b = nodes[j];
            if (!a || !b) continue;
            const avgTrust = (a.trust + b.trust) / 2;
            if (a.isIsolated || b.isIsolated) {
              ctx.strokeStyle = "rgba(50,50,50,0.3)";
            } else if (a.role === "suspected" || b.role === "suspected") {
              ctx.strokeStyle = `rgba(249,115,22,${0.08 + avgTrust * 0.12})`;
            } else {
              ctx.strokeStyle = `rgba(34,197,94,${0.05 + avgTrust * 0.12})`;
            }
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(px(a), py(a));
            ctx.lineTo(px(b), py(b));
            ctx.stroke();
          }
        }
      }

      // Drop burst
      for (const e of (dropEvents || [])) {
        const age = (now - e.tick * 16) / 700;
        if (age > 1 || age < 0) continue;
        const ex = (e.x / 520) * width, ey = (e.y / 520) * height;
        ctx.beginPath();
        ctx.arc(ex, ey, 6 + age * 20, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(239,68,68,${0.6 - age * 0.6})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Packet animations
      for (const anim of (activeAnims || [])) {
        if (anim.done || anim.hops.length < 2) continue;
        const totalSegs = anim.hops.length - 1;
        const seg = Math.min(totalSegs - 1, Math.floor(anim.progress * totalSegs));
        const segP = (anim.progress * totalSegs) - seg;
        const fn = nodes[anim.hops[seg]], tn = nodes[anim.hops[seg + 1]];
        if (!fn || !tn) continue;
        const x = px(fn) + (px(tn) - px(fn)) * segP;
        const y = py(fn) + (py(tn) - py(fn)) * segP;
        const dropping = !anim.delivered && seg === totalSegs - 1;
        const col = dropping ? "#ef4444" : "#facc15";
        ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.shadowColor = col; ctx.shadowBlur = 12;
        ctx.fill(); ctx.shadowBlur = 0;
      }

      // Nodes
      for (const n of nodes) {
        const x = px(n), y = py(n), r = 14;
        const t = n.trust;

        let fillColor, glowColor, strokeColor;
        if (n.isIsolated) {
          fillColor = "#1a1a1a"; glowColor = "#333"; strokeColor = "#383838";
        } else if (n.role === "suspected") {
          fillColor = "#2a1400"; glowColor = "#f97316"; strokeColor = "#f97316";
        } else {
          const hue = t * 140 + 10;
          fillColor = `hsl(${hue},50%,${14 + t * 14}%)`;
          glowColor = `hsl(${hue},80%,${50 + t * 12}%)`;
          strokeColor = `hsl(${hue},70%,${35 + t * 10}%)`;
        }

        // Suspect pulse ring
        if (n.role === "suspected") {
          const p = (Math.sin(now / 300 + n.id) + 1) / 2;
          ctx.beginPath(); ctx.arc(x, y, r + 8 + p * 7, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(249,115,22,${0.2 + p * 0.3})`;
          ctx.lineWidth = 1.5; ctx.stroke();
        }

        // Node fill
        const grad = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, r);
        grad.addColorStop(0, n.isIsolated ? "#2a2a2a" : glowColor);
        grad.addColorStop(1, fillColor);
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.shadowColor = glowColor; ctx.shadowBlur = n.isIsolated ? 2 : 18;
        ctx.fill();
        ctx.strokeStyle = strokeColor; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.shadowBlur = 0;

        // Node ID
        ctx.fillStyle = n.isIsolated ? "#555" : "#fff";
        ctx.font = "bold 10px 'Courier New'";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(n.id, x, y);

        // Trust bar below node
        if (!n.isIsolated) {
          const bw = 30, bx = x - bw / 2, by = y + r + 5;
          ctx.fillStyle = "#0d1510";
          ctx.beginPath(); ctx.roundRect(bx, by, bw, 3, 2); ctx.fill();
          const barColor = t > 0.65 ? "#22c55e" : t > 0.35 ? "#eab308" : "#ef4444";
          ctx.fillStyle = barColor;
          ctx.beginPath(); ctx.roundRect(bx, by, bw * t, 3, 2); ctx.fill();
        }

        // Label after detection
        ctx.font = "bold 9px 'Courier New'";
        ctx.textAlign = "center";
        if (n.role === "suspected") {
          ctx.fillStyle = "#f97316";
          ctx.fillText("⚠ SUSPECT", x, y + r + 14);
        }
        if (n.isIsolated) {
          ctx.fillStyle = "#ef444490";
          ctx.fillText("☠ ISOLATED", x, y + r + 14);
          ctx.strokeStyle = "#ef444460"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x - 9, y - 9); ctx.lineTo(x + 9, y + 9); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + 9, y - 9); ctx.lineTo(x - 9, y + 9); ctx.stroke();
        }
      }

      raf.current = requestAnimationFrame(draw);
    };

    raf.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf.current);
  }, [state, width, height]);

  return <canvas ref={cvs} width={width} height={height} style={{ display: "block", width: "100%", height: "auto" }} />;
}
