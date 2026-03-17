// src/pages/Dashboard.jsx
import { useEffect, useState, useRef } from "react";
import { getDashboardSummary, getGlobeEvents } from "../services/api";

const THEME_COLORS = {
  "Finance/Treasury/FP&A":    "#ef4444",
  "Strategy & Business Model": "#f97316",
  "Operations":                "#22c55e",
};

const PILLAR_COLORS = {
  Geopolitical:    "#ef4444",
  "Macro/Financial": "#f97316",
  Operational:     "#eab308",
  Regulatory:      "#3b82f6",
  "Supply Chain":  "#a855f7",
  Workforce:       "#06b6d4",
};

// ── Severity → color ──────────────────────────────────────────────────────
function sevColor(s) {
  if (s >= 0.7) return "#ef4444";
  if (s >= 0.5) return "#f97316";
  if (s >= 0.3) return "#eab308";
  return "#22c55e";
}

export default function Dashboard() {
  const [summary, setSummary]     = useState(null);
  const [events, setEvents]       = useState([]);
  const [filters, setFilters]     = useState({ theme: "", min_severity: 0 });
  const [hovered, setHovered]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const canvasRef                 = useRef(null);
  const animRef                   = useRef(null);
  const rotRef                    = useRef({ lon: 20, dragging: false, lastX: 0 });

  // Load data
  useEffect(() => {
    Promise.all([getDashboardSummary(), getGlobeEvents()])
      .then(([s, e]) => {
        setSummary(s);
        setEvents(e.events);
        setLoading(false);
      })
      .catch(console.error);
  }, []);

  // Re-fetch globe when filters change
  useEffect(() => {
    const params = {};
    if (filters.theme) params.theme = filters.theme;
    if (filters.min_severity > 0) params.min_severity = filters.min_severity;
    getGlobeEvents(params).then(e => setEvents(e.events)).catch(console.error);
  }, [filters]);

  // Draw globe on canvas
  useEffect(() => {
    if (!canvasRef.current || events.length === 0) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height;
    const cx = W / 2, cy = H / 2;
    const R = Math.min(W, H) * 0.38;

    let lon = rotRef.current.lon;

    function project(lat, lng) {
      const phi = (lat * Math.PI) / 180;
      const lam = ((lng - lon) * Math.PI) / 180;
      const x = cx + R * Math.cos(phi) * Math.sin(lam);
      const y = cy - R * Math.sin(phi);
      const z = Math.cos(phi) * Math.cos(lam);
      return { x, y, visible: z > 0 };
    }

    function draw() {
      ctx.clearRect(0, 0, W, H);

      // Globe background
      const grd = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
      grd.addColorStop(0, "#1e3a5f");
      grd.addColorStop(1, "#0a1628");
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fillStyle = grd;
      ctx.fill();

      // Atmosphere glow
      const atm = ctx.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.15);
      atm.addColorStop(0, "rgba(30,100,200,0.3)");
      atm.addColorStop(1, "rgba(30,100,200,0)");
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
      ctx.fillStyle = atm;
      ctx.fill();

      // Grid lines
      ctx.strokeStyle = "rgba(255,255,255,0.07)";
      ctx.lineWidth = 0.5;
      for (let lat = -80; lat <= 80; lat += 20) {
        ctx.beginPath();
        let first = true;
        for (let lng = -180; lng <= 180; lng += 3) {
          const p = project(lat, lng);
          if (!p.visible) { first = true; continue; }
          if (first) { ctx.moveTo(p.x, p.y); first = false; }
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      for (let lng = -180; lng <= 180; lng += 30) {
        ctx.beginPath();
        let first = true;
        for (let lat = -90; lat <= 90; lat += 3) {
          const p = project(lat, lng);
          if (!p.visible) { first = true; continue; }
          if (first) { ctx.moveTo(p.x, p.y); first = false; }
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }

      // Globe border
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(100,180,255,0.25)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Event dots
      events.forEach(evt => {
        const p = project(evt.lat, evt.lon);
        if (!p.visible) return;
        const color = sevColor(evt.severity);
        const radius = 3 + evt.severity * 8;

        // Pulse ring
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius * 1.6, 0, Math.PI * 2);
        ctx.fillStyle = color.replace(")", ",0.15)").replace("rgb", "rgba").replace("#", "rgba(").replace("ef4444,0.15)", "239,68,68,0.15)").replace("f97316,0.15)", "249,115,22,0.15)").replace("eab308,0.15)", "234,179,8,0.15)").replace("22c55e,0.15)", "34,197,94,0.15)");
        ctx.fillStyle = `${color}22`;
        ctx.fill();

        // Core dot
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      });

      // Tooltip
      if (hovered) {
        const p = project(hovered.lat, hovered.lon);
        if (p.visible) {
          const tw = 240, th = 52;
          let tx = p.x + 12, ty = p.y - 30;
          if (tx + tw > W) tx = p.x - tw - 12;
          if (ty < 0) ty = p.y + 12;
          ctx.fillStyle = "rgba(15,20,40,0.95)";
          ctx.strokeStyle = sevColor(hovered.severity);
          ctx.lineWidth = 1;
          roundRect(ctx, tx, ty, tw, th, 6);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#fff";
          ctx.font = "bold 11px 'Space Grotesk', monospace";
          ctx.fillText(sevColor(hovered.severity) === "#ef4444" ? "HIGH" :
            sevColor(hovered.severity) === "#f97316" ? "MED-HIGH" : "MEDIUM", tx + 8, ty + 16);
          ctx.fillStyle = "#ccc";
          ctx.font = "10px sans-serif";
          const line = hovered.headline.length > 38 ? hovered.headline.slice(0, 38) + "…" : hovered.headline;
          ctx.fillText(line, tx + 8, ty + 34);
        }
      }

      lon += 0.12;
      rotRef.current.lon = lon;
      animRef.current = requestAnimationFrame(draw);
    }

    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [events, hovered]);

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  // Mouse hover detection
  function handleMouseMove(e) {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const W = canvasRef.current.width, H = canvasRef.current.height;
    const cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.38;
    const lon = rotRef.current.lon;

    let closest = null, minDist = 20;
    events.forEach(evt => {
      const phi = (evt.lat * Math.PI) / 180;
      const lam = ((evt.lon - lon) * Math.PI) / 180;
      const x = cx + R * Math.cos(phi) * Math.sin(lam);
      const y = cy - R * Math.sin(phi);
      const z = Math.cos(phi) * Math.cos(lam);
      if (z <= 0) return;
      const d = Math.hypot(mx - x, my - y);
      if (d < minDist) { minDist = d; closest = evt; }
    });
    setHovered(closest);
  }

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center",
      height: "100%", color: "#64748b", fontSize: 14 }}>
      Loading risk intelligence…
    </div>
  );

  const themes = summary ? Object.keys(summary.theme_distribution) : [];
  const domains = summary ? Object.entries(summary.domain_distribution)
    .sort((a, b) => b[1] - a[1]).slice(0, 5) : [];

  return (
    <div style={{ padding: "24px 28px", color: "#e2e8f0", fontFamily: "'Space Grotesk', sans-serif" }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>
          Global Risk Monitor
        </h1>
        <p style={{ fontSize: 12, color: "#64748b", margin: "4px 0 0" }}>
          Real-time global event risk intelligence
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 20 }}>
        {[
          { label: "Total Events",        value: summary?.total_events,        color: "#3b82f6" },
          { label: "Avg Severity",         value: summary?.avg_severity,        color: "#f97316" },
          { label: "High Risk Events",     value: summary?.high_risk_events,    color: "#ef4444" },
          { label: "Medium Risk Events",   value: summary?.medium_risk_events,  color: "#eab308" },
        ].map(kpi => (
          <div key={kpi.label} style={{
            background: "#0f172a", border: `1px solid ${kpi.color}33`,
            borderRadius: 10, padding: "14px 18px"
          }}>
            <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase",
              letterSpacing: "0.08em", marginBottom: 6 }}>{kpi.label}</div>
            <div style={{ fontSize: 28, fontWeight: 700, color: kpi.color }}>
              {kpi.value ?? "—"}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
        <div style={{ fontSize: 12, color: "#64748b", alignSelf: "center" }}>
          Business Area (Internal Theme):
        </div>
        {themes.map(t => (
          <button key={t} onClick={() => setFilters(f => ({
            ...f, theme: f.theme === t ? "" : t
          }))} style={{
            padding: "5px 12px", borderRadius: 20, fontSize: 11, cursor: "pointer",
            border: `1px solid ${THEME_COLORS[t] || "#475569"}`,
            background: filters.theme === t ? (THEME_COLORS[t] || "#475569") : "transparent",
            color: filters.theme === t ? "#fff" : (THEME_COLORS[t] || "#94a3b8"),
            fontWeight: 600,
          }}>{t} ×</button>
        ))}
        <div style={{ fontSize: 11, color: "#475569", alignSelf: "center" }}>
          Selected: {filters.theme || "All"} themes
        </div>
      </div>

      {/* Globe + Sidebar */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 16 }}>
        <div style={{
          background: "#0a0f1e", borderRadius: 12, border: "1px solid #1e293b",
          overflow: "hidden", position: "relative"
        }}>
          <div style={{ padding: "12px 16px", borderBottom: "1px solid #1e293b",
            display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9" }}>
                Global Risk Globe
              </div>
              <div style={{ fontSize: 11, color: "#475569" }}>
                Global Event Risk Distribution (hover reveals one event at a time)
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <div style={{ fontSize: 11, color: "#475569" }}>Severity</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                {[["≥0.7", "#ef4444"], ["0.5-0.7", "#f97316"], ["0.3-0.5", "#eab308"], ["<0.3", "#22c55e"]].map(([l, c]) => (
                  <div key={l} style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: c }} />
                    <span style={{ fontSize: 10, color: "#64748b" }}>{l}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <canvas
            ref={canvasRef}
            width={720} height={460}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHovered(null)}
            style={{ display: "block", width: "100%", height: "auto", cursor: "crosshair" }}
          />
        </div>

        {/* Right panel: Top domains + domain distribution */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: "#0f172a", borderRadius: 10, border: "1px solid #1e293b", padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8",
              textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
              Top Risk Domains
            </div>
            {domains.map(([domain, count]) => (
              <div key={domain} style={{ marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between",
                  fontSize: 11, color: "#cbd5e1", marginBottom: 4 }}>
                  <span style={{ maxWidth: 170, overflow: "hidden", textOverflow: "ellipsis",
                    whiteSpace: "nowrap" }}>{domain}</span>
                  <span style={{ color: "#ef4444", fontWeight: 700 }}>{count}</span>
                </div>
                <div style={{ height: 4, background: "#1e293b", borderRadius: 2 }}>
                  <div style={{
                    height: "100%", borderRadius: 2, background: "#ef4444",
                    width: `${Math.min((count / (summary?.total_events || 1)) * 100 * 3, 100)}%`,
                    transition: "width 0.6s ease"
                  }} />
                </div>
              </div>
            ))}
          </div>

          <div style={{ background: "#0f172a", borderRadius: 10, border: "1px solid #1e293b", padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: "#94a3b8",
              textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
              Theme Distribution
            </div>
            {summary && Object.entries(summary.theme_distribution).map(([theme, count]) => (
              <div key={theme} style={{ display: "flex", justifyContent: "space-between",
                alignItems: "center", marginBottom: 10 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: "50%",
                    background: THEME_COLORS[theme] || "#475569", flexShrink: 0 }} />
                  <span style={{ fontSize: 11, color: "#cbd5e1" }}>{theme}</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700,
                  color: THEME_COLORS[theme] || "#94a3b8" }}>{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
