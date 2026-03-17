// src/pages/SectorRiskExplorer.jsx
import { useEffect, useState, useRef } from "react";
import { getSectorList, getSectorAnalysis } from "../services/api";

const SEV_COLOR = s =>
  s >= 0.7 ? "#ef4444" : s >= 0.5 ? "#f97316" : s >= 0.3 ? "#eab308" : "#22c55e";

const PILLAR_COLORS = {
  Geopolitical:    "#ef4444",
  "Macro/Financial": "#f97316",
  Operational:     "#eab308",
  Regulatory:      "#3b82f6",
  "Supply Chain":  "#a855f7",
  Workforce:       "#06b6d4",
  Technology:      "#10b981",
  Attrition:       "#8b5cf6",
};

// ── Radar Chart (SVG) ─────────────────────────────────────────────────────
function RadarChart({ data, size = 200, color = "#3b82f6" }) {
  if (!data || data.length === 0) return null;
  const cx = size / 2, cy = size / 2, r = size * 0.38;
  const n = data.length;
  const angle = (i) => (Math.PI * 2 * i) / n - Math.PI / 2;

  const outerPoints = data.map((_, i) => ({
    x: cx + r * Math.cos(angle(i)),
    y: cy + r * Math.sin(angle(i)),
  }));

  const dataPoints = data.map((d, i) => ({
    x: cx + (r * (d.score / 100)) * Math.cos(angle(i)),
    y: cy + (r * (d.score / 100)) * Math.sin(angle(i)),
  }));

  const polyOuter = outerPoints.map(p => `${p.x},${p.y}`).join(" ");
  const polyData  = dataPoints.map(p => `${p.x},${p.y}`).join(" ");

  return (
    <svg width={size} height={size} style={{ overflow: "visible" }}>
      {/* Grid rings */}
      {[0.25, 0.5, 0.75, 1].map(scale => (
        <polygon key={scale}
          points={outerPoints.map(p => `${cx + (p.x - cx) * scale},${cy + (p.y - cy) * scale}`).join(" ")}
          fill="none" stroke="#1e293b" strokeWidth={1}
        />
      ))}
      {/* Spokes */}
      {outerPoints.map((p, i) => (
        <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y}
          stroke="#1e293b" strokeWidth={1} />
      ))}
      {/* Data area */}
      <polygon points={polyData}
        fill={`${color}33`} stroke={color} strokeWidth={2} />
      {/* Labels */}
      {data.map((d, i) => {
        const lx = cx + (r + 18) * Math.cos(angle(i));
        const ly = cy + (r + 18) * Math.sin(angle(i));
        return (
          <text key={i} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
            fontSize={9} fill="#94a3b8">{d.pillar || d.label}</text>
        );
      })}
    </svg>
  );
}

// ── Horizontal bar ────────────────────────────────────────────────────────
function SeverityBar({ value, max = 1 }) {
  const pct = Math.min((value / max) * 100, 100);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      <div style={{ flex: 1, height: 8, background: "#1e293b", borderRadius: 4, overflow: "hidden" }}>
        <div style={{
          height: "100%", borderRadius: 4, width: `${pct}%`,
          background: SEV_COLOR(value), transition: "width 0.5s ease"
        }} />
      </div>
      <span style={{ fontSize: 11, color: SEV_COLOR(value), fontWeight: 700, minWidth: 32 }}>
        {value.toFixed(2)}
      </span>
    </div>
  );
}

export default function SectorRiskExplorer() {
  const [sectors, setSectors]   = useState([]);
  const [sector, setSector]     = useState("Pharmaceuticals");
  const [data, setData]         = useState(null);
  const [tab, setTab]           = useState("overview"); // overview | geo | events
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    getSectorList().then(r => setSectors(r.sectors)).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    getSectorAnalysis(sector)
      .then(d => { setData(d); setLoading(false); })
      .catch(console.error);
  }, [sector]);

  const kpis = data?.kpis;
  const radarData = data?.exposure_radar?.map(r => ({ ...r, label: r.pillar }));

  return (
    <div style={{ padding: "24px 28px", color: "#e2e8f0",
      fontFamily: "'Space Grotesk', sans-serif", minHeight: "100vh" }}>

      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>
          Sector Risk Explorer
        </h1>
        <p style={{ fontSize: 12, color: "#64748b", margin: "4px 0 0" }}>
          Select a sector to review top 10 risks, geo mapping, and event cards.
        </p>
        <label style={{ display: "flex", alignItems: "center", gap: 6,
          fontSize: 11, color: "#64748b", marginTop: 8 }}>
          <input type="checkbox" defaultChecked style={{ accentColor: "#3b82f6" }} />
          Demo Mode: Showing curated sector-relevant events with realistic theme distributions.
        </label>
      </div>

      {/* Sector selector */}
      <div style={{ marginBottom: 20 }}>
        <label style={{ fontSize: 11, color: "#64748b", display: "block", marginBottom: 6 }}>
          Select Sector
        </label>
        <select value={sector} onChange={e => setSector(e.target.value)} style={{
          background: "#0f172a", color: "#e2e8f0", border: "1px solid #334155",
          borderRadius: 8, padding: "8px 12px", fontSize: 13, minWidth: 260, cursor: "pointer"
        }}>
          {sectors.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ color: "#64748b", fontSize: 14 }}>Loading sector data…</div>
      ) : (
        <>
          {/* KPI row */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 20 }}>
            {[
              { label: "Sector Events",       value: kpis?.total_events,       color: "#3b82f6" },
              { label: "Avg Severity",         value: kpis?.avg_severity,       color: "#f97316" },
              { label: "High Risk Events",     value: kpis?.high_risk_events,   color: "#ef4444" },
              { label: "Medium Risk Events",   value: kpis?.medium_risk_events, color: "#eab308" },
            ].map(k => (
              <div key={k.label} style={{
                background: "#0f172a", border: `1px solid ${k.color}33`,
                borderRadius: 10, padding: "14px 18px"
              }}>
                <div style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase",
                  letterSpacing: "0.08em", marginBottom: 6 }}>{k.label}</div>
                <div style={{ fontSize: 28, fontWeight: 700, color: k.color }}>{k.value ?? "—"}</div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, marginBottom: 18 }}>
            {[["overview", "Risk Overview"], ["geo", "Geographic Distribution"], ["events", "Event Details"]].map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} style={{
                padding: "6px 16px", borderRadius: 6, fontSize: 12, cursor: "pointer",
                border: "none",
                background: tab === id ? "#3b82f6" : "#1e293b",
                color: tab === id ? "#fff" : "#64748b", fontWeight: 600,
              }}>{label}</button>
            ))}
          </div>

          {/* Overview tab */}
          {tab === "overview" && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              {/* Top 10 */}
              <div style={{ background: "#0f172a", borderRadius: 12,
                border: "1px solid #1e293b", padding: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9", marginBottom: 14 }}>
                  Top 10 Risks by Severity
                </div>
                {data?.top10_risks?.map((evt, i) => (
                  <div key={i} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 4,
                      display: "-webkit-box", WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                      {evt.headline}
                    </div>
                    <SeverityBar value={evt.severity} />
                  </div>
                ))}
              </div>

              {/* Radar + severity dist */}
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div style={{ background: "#0f172a", borderRadius: 12,
                  border: "1px solid #1e293b", padding: 18 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9", marginBottom: 12 }}>
                    Sector Risk Exposure Profile
                  </div>
                  <div style={{ display: "flex", justifyContent: "center" }}>
                    <RadarChart data={radarData} size={220} color="#3b82f6" />
                  </div>
                </div>

                <div style={{ background: "#0f172a", borderRadius: 12,
                  border: "1px solid #1e293b", padding: 18 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9", marginBottom: 12 }}>
                    Severity Score Distribution
                  </div>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 80 }}>
                    {data?.severity_dist?.map(b => {
                      const maxCount = Math.max(...(data.severity_dist.map(x => x.count)));
                      const pct = maxCount > 0 ? (b.count / maxCount) * 100 : 0;
                      return (
                        <div key={b.bucket} style={{ flex: 1, display: "flex",
                          flexDirection: "column", alignItems: "center" }}>
                          <div style={{
                            width: "100%", borderRadius: "3px 3px 0 0",
                            height: `${pct}%`, minHeight: b.count > 0 ? 4 : 0,
                            background: SEV_COLOR(b.bucket),
                          }} />
                          <div style={{ fontSize: 8, color: "#475569", marginTop: 3 }}>
                            {b.bucket.toFixed(1)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 10, color: "#475569", textAlign: "center", marginTop: 4 }}>
                    Severity Score
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Geo tab */}
          {tab === "geo" && (
            <div style={{ background: "#0f172a", borderRadius: 12,
              border: "1px solid #1e293b", padding: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9", marginBottom: 14 }}>
                Geographic Risk Distribution — {sector}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
                {data?.geo_distribution?.map(g => (
                  <div key={g.region} style={{
                    background: "#0a0f1e", border: "1px solid #1e293b",
                    borderRadius: 8, padding: "12px 14px"
                  }}>
                    <div style={{ fontSize: 12, color: "#f1f5f9", fontWeight: 700, marginBottom: 4 }}>
                      {g.region}
                    </div>
                    <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>
                      {g.count} events
                    </div>
                    <SeverityBar value={g.avg_severity} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Events tab */}
          {tab === "events" && (
            <div style={{ background: "#0f172a", borderRadius: 12,
              border: "1px solid #1e293b", padding: 18 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#f1f5f9", marginBottom: 14 }}>
                Event Details — {data?.event_cards?.length} events
              </div>
              <div style={{ display: "grid", gap: 10 }}>
                {data?.event_cards?.slice(0, 20).map((evt, i) => (
                  <div key={i} style={{
                    background: "#0a0f1e", borderRadius: 8, padding: "12px 16px",
                    border: `1px solid ${SEV_COLOR(evt.severity)}33`,
                    display: "grid", gridTemplateColumns: "1fr auto"
                  }}>
                    <div>
                      <div style={{ fontSize: 12, color: "#e2e8f0", marginBottom: 6, lineHeight: 1.4 }}>
                        {evt.headline}
                      </div>
                      <div style={{ display: "flex", gap: 8 }}>
                        <span style={{ fontSize: 10, background: "#1e293b", color: "#94a3b8",
                          padding: "2px 8px", borderRadius: 10 }}>{evt.domain}</span>
                        <span style={{ fontSize: 10,
                          color: PILLAR_COLORS[evt.pillar] || "#94a3b8",
                          background: `${PILLAR_COLORS[evt.pillar] || "#475569"}22`,
                          padding: "2px 8px", borderRadius: 10 }}>{evt.pillar}</span>
                      </div>
                    </div>
                    <div style={{
                      fontSize: 16, fontWeight: 800, color: SEV_COLOR(evt.severity),
                      alignSelf: "center", marginLeft: 16
                    }}>
                      {evt.severity.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
