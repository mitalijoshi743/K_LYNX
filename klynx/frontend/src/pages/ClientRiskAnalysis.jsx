// src/pages/ClientRiskAnalysis.jsx
import { useEffect, useState } from "react";
import {
  getClientProfile, getClientRiskSignals, getClientHeatmap,
  getClientGeoConcentration, getClientRadar, getClientEmergingRisks
} from "../services/api";

const SEV_COLOR = s =>
  s >= 0.7 ? "#ef4444" : s >= 0.5 ? "#f97316" : s >= 0.3 ? "#eab308" : "#22c55e";

// ── Dual Radar ────────────────────────────────────────────────────────────
function RadarChart({ data, size = 200, color = "#ef4444", label = "" }) {
  if (!data || data.length === 0) return null;
  const cx = size / 2, cy = size / 2, r = size * 0.36;
  const n = data.length;
  const angle = i => (Math.PI * 2 * i) / n - Math.PI / 2;
  const outer = data.map((_, i) => ({ x: cx + r * Math.cos(angle(i)), y: cy + r * Math.sin(angle(i)) }));
  const inner = data.map((d, i) => ({
    x: cx + (r * ((d.score || d.value || 0) / 100)) * Math.cos(angle(i)),
    y: cy + (r * ((d.score || d.value || 0) / 100)) * Math.sin(angle(i)),
  }));

  return (
    <div style={{ textAlign: "center" }}>
      {label && <div style={{ fontSize: 11, color: "#64748b", marginBottom: 8 }}>{label}</div>}
      <svg width={size} height={size} style={{ overflow: "visible" }}>
        {[0.25, 0.5, 0.75, 1].map(s => (
          <polygon key={s}
            points={outer.map(p => `${cx+(p.x-cx)*s},${cy+(p.y-cy)*s}`).join(" ")}
            fill="none" stroke="#1e293b" strokeWidth={0.8}
          />
        ))}
        {outer.map((p, i) => <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} stroke="#1e293b" strokeWidth={0.8} />)}
        <polygon points={inner.map(p => `${p.x},${p.y}`).join(" ")}
          fill={`${color}33`} stroke={color} strokeWidth={1.8} />
        {data.map((d, i) => {
          const lx = cx + (r + 20) * Math.cos(angle(i));
          const ly = cy + (r + 20) * Math.sin(angle(i));
          return (
            <text key={i} x={lx} y={ly} textAnchor="middle" dominantBaseline="middle"
              fontSize={8.5} fill="#94a3b8">
              {d.dimension || d.pillar || d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

// ── Heat cell ─────────────────────────────────────────────────────────────
function HeatCell({ count, avgSeverity }) {
  if (count === 0) return (
    <td style={{ padding: "6px 8px", textAlign: "center", fontSize: 10, color: "#334155" }}>0</td>
  );
  const intensity = Math.min(avgSeverity, 1);
  const r = Math.round(239 * intensity + 30 * (1 - intensity));
  const g = Math.round(68 * intensity + 41 * (1 - intensity));
  const b = Math.round(68 * intensity + 61 * (1 - intensity));
  return (
    <td style={{
      padding: "6px 8px", textAlign: "center", fontSize: 11, fontWeight: 700,
      background: `rgba(${r},${g},${b},${0.3 + intensity * 0.5})`,
      color: intensity > 0.5 ? "#fff" : "#cbd5e1", cursor: "default",
    }}>
      {count}
    </td>
  );
}

export default function ClientRiskAnalysis() {
  const [profile, setProfile]   = useState(null);
  const [signals, setSignals]   = useState(null);
  const [heatmap, setHeatmap]   = useState(null);
  const [geo, setGeo]           = useState(null);
  const [radar, setRadar]       = useState(null);
  const [emerging, setEmerging] = useState(null);
  const [region, setRegion]     = useState("South Asia");
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    Promise.all([
      getClientProfile(), getClientRiskSignals(), getClientHeatmap(),
      getClientGeoConcentration(), getClientRadar(), getClientEmergingRisks("South Asia")
    ]).then(([p, s, h, g, r, e]) => {
      setProfile(p); setSignals(s); setHeatmap(h);
      setGeo(g); setRadar(r); setEmerging(e);
      setLoading(false);
    }).catch(console.error);
  }, []);

  useEffect(() => {
    getClientEmergingRisks(region).then(setEmerging).catch(console.error);
  }, [region]);

  if (loading) return (
    <div style={{ padding: 28, color: "#64748b", fontFamily: "Space Grotesk, sans-serif" }}>
      Loading client intelligence…
    </div>
  );

  // Limit heatmap domains to 12 for readability
  const hmDomains = heatmap?.domains?.slice(0, 10) || [];

  return (
    <div style={{ padding: "24px 28px", color: "#e2e8f0",
      fontFamily: "'Space Grotesk', sans-serif" }}>

      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#f1f5f9", margin: 0 }}>
          Client Risk Analysis
        </h1>
        <p style={{ fontSize: 12, color: "#64748b", margin: "4px 0 0" }}>
          Signal AI-style client specific risk intelligence — {profile?.total_events} events
        </p>
      </div>

      {/* Client summary banner */}
      <div style={{ background: "#0f172a", border: "1px solid #1e293b",
        borderRadius: 12, padding: "16px 20px", marginBottom: 20,
        display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
        <div>
          <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase",
            letterSpacing: "0.1em" }}>Industry</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#f1f5f9", marginTop: 4 }}>
            {profile?.industry?.slice(0, 12)}…
          </div>
          <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>
            {profile?.geo_dependency}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase",
            letterSpacing: "0.1em" }}>Secondary</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#f1f5f9", marginTop: 4 }}>
            {profile?.secondary?.slice(0, 12)}…
          </div>
          <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>
            {profile?.financial_dependency}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase",
            letterSpacing: "0.1em" }}>Regions</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#f1f5f9", marginTop: 4 }}>
            {profile?.regions?.join(", ")?.slice(0, 18)}…
          </div>
          <div style={{ fontSize: 10, color: "#64748b", marginTop: 4 }}>
            {profile?.other_dependency}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 10, color: "#475569", textTransform: "uppercase",
            letterSpacing: "0.1em" }}>Events</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#ef4444", marginTop: 4 }}>
            {profile?.total_events}
          </div>
        </div>
      </div>

      {/* ── Panel 1: Risk Signal Volume by Pillar ── */}
      <PanelCard title="Panel 1 — Risk Signal Volume by Pillar (Client-Relevant Only)"
        subtitle={`Showing ${signals?.total_events} client-relevant events`}>
        <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10 }}>
          Risk Signal Volume by Pillar (Mar 2026)
        </div>
        {signals?.pillars?.map(p => (
          <div key={p.pillar} style={{ marginBottom: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between",
              fontSize: 12, color: "#cbd5e1", marginBottom: 4 }}>
              <span>{p.pillar}</span>
              <span style={{ color: "#94a3b8", fontSize: 11 }}>
                {p.signal_count} signals · avg {p.avg_severity.toFixed(2)}
              </span>
            </div>
            <div style={{ display: "flex", gap: 4 }}>
              {/* signal count bar */}
              <div style={{ flex: 3, height: 10, background: "#1e293b", borderRadius: 3, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 3,
                  width: `${Math.min((p.signal_count / (signals?.total_events || 1)) * 100 * 4, 100)}%`,
                  background: "#ef4444", transition: "width 0.5s"
                }} />
              </div>
              {/* severity bar */}
              <div style={{ flex: 2, height: 10, background: "#1e293b", borderRadius: 3, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 3,
                  width: `${p.avg_severity * 100}%`,
                  background: "#3b82f6", transition: "width 0.5s"
                }} />
              </div>
            </div>
          </div>
        ))}
        <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 12, height: 6, background: "#ef4444", borderRadius: 2 }} />
            <span style={{ fontSize: 10, color: "#64748b" }}>Signal Count</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 12, height: 6, background: "#3b82f6", borderRadius: 2 }} />
            <span style={{ fontSize: 10, color: "#64748b" }}>Avg Severity</span>
          </div>
        </div>
      </PanelCard>

      {/* ── Panel 2: Risk Heatmap ── */}
      <PanelCard title="Panel 2 — Risk Signal Heatmap (Pillar × Domain)"
        subtitle="Cell value = event count · color = avg severity">
        <div style={{ overflowX: "auto" }}>
          <table style={{ borderCollapse: "collapse", fontSize: 10, width: "100%" }}>
            <thead>
              <tr>
                <th style={{ padding: "4px 8px", textAlign: "left",
                  color: "#475569", fontWeight: 600, fontSize: 9,
                  borderBottom: "1px solid #1e293b" }}>PILLAR</th>
                {hmDomains.map(d => (
                  <th key={d} style={{
                    padding: "4px 6px", color: "#475569", fontWeight: 600,
                    fontSize: 8, borderBottom: "1px solid #1e293b",
                    maxWidth: 70, wordWrap: "break-word", textAlign: "center",
                    writingMode: "vertical-lr", transform: "rotate(180deg)", height: 80,
                  }}>{d.length > 22 ? d.slice(0, 22) + "…" : d}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {heatmap?.matrix?.map(row => (
                <tr key={row.pillar}>
                  <td style={{ padding: "5px 8px", fontSize: 10, color: "#94a3b8",
                    fontWeight: 600, borderBottom: "1px solid #0f172a",
                    whiteSpace: "nowrap" }}>{row.pillar}</td>
                  {hmDomains.map(domain => {
                    const cell = row.cells.find(c => c.domain === domain) ||
                      { count: 0, avg_severity: 0 };
                    return <HeatCell key={domain} count={cell.count}
                      avgSeverity={cell.avg_severity} />;
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 10, color: "#475569" }}>Low</span>
          <div style={{ width: 120, height: 8, borderRadius: 4,
            background: "linear-gradient(to right, #1e3a3a, #f97316, #ef4444)" }} />
          <span style={{ fontSize: 10, color: "#475569" }}>High</span>
        </div>
      </PanelCard>

      {/* ── Panel 3: Geographic Risk Concentration ── */}
      <PanelCard title="Panel 3 — Geographic Risk Concentration (Client-Relevant Only)"
        subtitle="Score = Signal confidence × geo relevance — from relevant events">
        <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10 }}>
          Geographic Risk Concentration (Mar 2026)
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
          {geo?.geo_data?.slice(0, 6).map(g => (
            <div key={g.region} style={{
              background: "#0a0f1e", border: `1px solid ${SEV_COLOR(g.avg_severity)}33`,
              borderRadius: 8, padding: "12px 14px"
            }}>
              <div style={{ display: "flex", justifyContent: "space-between",
                alignItems: "flex-start", marginBottom: 6 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#f1f5f9" }}>
                  {g.region}
                </div>
                <div style={{ fontSize: 11, fontWeight: 800,
                  color: SEV_COLOR(g.avg_severity) }}>
                  {g.risk_score}
                </div>
              </div>
              <div style={{ fontSize: 10, color: "#64748b", marginBottom: 8 }}>
                {g.event_count} events · relevance {(g.relevance * 100).toFixed(0)}%
              </div>
              <div style={{ height: 6, background: "#1e293b", borderRadius: 3 }}>
                <div style={{
                  height: "100%", borderRadius: 3,
                  width: `${Math.min((g.risk_score / 50), 1) * 100}%`,
                  background: SEV_COLOR(g.avg_severity),
                }} />
              </div>
              {g.top_event && (
                <div style={{ fontSize: 9, color: "#475569", marginTop: 6,
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  ↑ {g.top_event.slice(0, 48)}…
                </div>
              )}
            </div>
          ))}
        </div>
      </PanelCard>

      {/* ── Panel 4: Client Risk Radar ── */}
      <PanelCard title="Panel 4 — Client Risk Radar"
        subtitle="Client-personalised exposure — your company's risk profile across Signal AI pillars">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, alignItems: "start" }}>
          <div>
            <RadarChart
              data={radar?.exposure_radar}
              size={220}
              color="#ef4444"
              label="Exposure Dimension Radar"
            />
          </div>
          <div>
            <RadarChart
              data={radar?.pillar_radar}
              size={220}
              color="#3b82f6"
              label="Client Risk Radar — Pillar Relevance"
            />
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8",
              textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>
              Top Risks
            </div>
            {radar?.top_risks?.map(r => (
              <div key={r.rank} style={{
                background: "#0a0f1e", border: `1px solid ${r.level === "Critical" ? "#ef4444" : "#f97316"}44`,
                borderRadius: 8, padding: "10px 12px", marginBottom: 10
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700,
                    color: r.level === "Critical" ? "#ef4444" : "#f97316" }}>
                    #{r.rank} {r.label}
                  </span>
                  <span style={{
                    fontSize: 9, padding: "2px 6px", borderRadius: 10,
                    background: r.level === "Critical" ? "#ef444433" : "#f9731633",
                    color: r.level === "Critical" ? "#ef4444" : "#f97316",
                    fontWeight: 700
                  }}>{r.level}</span>
                </div>
                <div style={{ fontSize: 10, color: "#64748b", lineHeight: 1.5 }}>{r.detail}</div>
                <div style={{ fontSize: 9, color: "#475569", marginTop: 4 }}>
                  Urgency: {r.urgency}
                </div>
              </div>
            ))}
            <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8",
              textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8, marginTop: 12 }}>
              Blind Spots
            </div>
            {radar?.blind_spots?.map((b, i) => (
              <div key={i} style={{ fontSize: 10, color: "#64748b",
                padding: "6px 10px", background: "#1e293b",
                borderRadius: 6, marginBottom: 6, lineHeight: 1.5 }}>
                ⚠ {b}
              </div>
            ))}
          </div>
        </div>
      </PanelCard>

      {/* ── Emerging Risks + Regional Exposure ── */}
      <PanelCard title="Top Emerging Risks for Your Company"
        subtitle="AI-generated intelligence narratives — how global events impact your business">
        <div style={{
          background: "#172554", border: "1px solid #1d4ed8",
          borderRadius: 8, padding: "10px 14px", marginBottom: 16, fontSize: 12, color: "#93c5fd"
        }}>
          Risk system generated risk narratives — click here to generate AI Risk narratives for your client.
        </div>

        {emerging?.emerging_risks?.map((r, i) => (
          <div key={i} style={{
            background: "#0a0f1e", border: `1px solid ${SEV_COLOR(r.severity)}33`,
            borderRadius: 8, padding: "12px 16px", marginBottom: 10
          }}>
            <div style={{ display: "flex", justifyContent: "space-between",
              alignItems: "flex-start", marginBottom: 6 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#f1f5f9",
                flex: 1, lineHeight: 1.4 }}>{r.headline}</div>
              <div style={{ fontSize: 16, fontWeight: 800,
                color: SEV_COLOR(r.severity), marginLeft: 12 }}>
                {r.severity.toFixed(2)}
              </div>
            </div>
            <div style={{ fontSize: 11, color: "#64748b", lineHeight: 1.6 }}>
              {r.narrative}
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
              <span style={{ fontSize: 9, background: "#1e293b", color: "#94a3b8",
                padding: "2px 8px", borderRadius: 10 }}>{r.domain}</span>
              <span style={{ fontSize: 9, background: "#1e293b", color: "#94a3b8",
                padding: "2px 8px", borderRadius: 10 }}>{r.theme}</span>
            </div>
          </div>
        ))}

        {/* Regional Exposure Detail */}
        <div style={{ marginTop: 24, borderTop: "1px solid #1e293b", paddingTop: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between",
            alignItems: "center", marginBottom: 14 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>
              Regional Exposure Detail
            </div>
            <select value={region}
              onChange={e => setRegion(e.target.value)}
              style={{
                background: "#0f172a", color: "#e2e8f0",
                border: "1px solid #334155", borderRadius: 6,
                padding: "6px 10px", fontSize: 12, cursor: "pointer"
              }}>
              {emerging?.available_regions?.map(r => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {emerging?.region_info && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr",
              gap: 12, marginBottom: 16 }}>
              <div style={{ background: "#0a0f1e", borderRadius: 8, padding: "10px 14px" }}>
                <div style={{ fontSize: 9, color: "#475569", textTransform: "uppercase",
                  letterSpacing: "0.1em", marginBottom: 4 }}>Capacity</div>
                <div style={{ fontSize: 12, color: "#e2e8f0" }}>
                  {emerging.region_info.capacity}
                </div>
              </div>
              <div style={{ background: "#0a0f1e", borderRadius: 8, padding: "10px 14px" }}>
                <div style={{ fontSize: 9, color: "#475569", textTransform: "uppercase",
                  letterSpacing: "0.1em", marginBottom: 4 }}>Importance</div>
                <div style={{ fontSize: 12, color: "#3b82f6", fontWeight: 700 }}>
                  {emerging.region_info.importance}
                </div>
              </div>
            </div>
          )}

          <div style={{ fontSize: 11, color: "#64748b", marginBottom: 10 }}>
            Events in {region} ({emerging?.region_events?.length} total, showing top 10):
          </div>
          <div style={{ display: "grid",
            gridTemplateColumns: "1fr auto auto auto",
            gap: "6px 16px", fontSize: 11 }}>
            <div style={{ color: "#475569", fontWeight: 700, borderBottom: "1px solid #1e293b", paddingBottom: 6 }}>Headline</div>
            <div style={{ color: "#475569", fontWeight: 700, borderBottom: "1px solid #1e293b", paddingBottom: 6 }}>Filter</div>
            <div style={{ color: "#475569", fontWeight: 700, borderBottom: "1px solid #1e293b", paddingBottom: 6 }}>Domain</div>
            <div style={{ color: "#475569", fontWeight: 700, borderBottom: "1px solid #1e293b", paddingBottom: 6 }}>Relevance</div>
            {emerging?.region_events?.slice(0, 10).map((evt, i) => (
              <>
                <div key={`h${i}`} style={{ color: "#cbd5e1", padding: "5px 0",
                  borderBottom: "1px solid #0f172a",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                  maxWidth: 300 }}>
                  {evt.headline.slice(0, 60)}…
                </div>
                <div key={`f${i}`} style={{ color: "#475569", padding: "5px 0",
                  borderBottom: "1px solid #0f172a" }}>—</div>
                <div key={`d${i}`} style={{ color: "#64748b", padding: "5px 0",
                  borderBottom: "1px solid #0f172a", fontSize: 10 }}>
                  {evt.domain?.slice(0, 24)}…
                </div>
                <div key={`r${i}`} style={{ color: SEV_COLOR(evt.severity),
                  fontWeight: 700, padding: "5px 0", borderBottom: "1px solid #0f172a" }}>
                  {evt.severity.toFixed(2)}
                </div>
              </>
            ))}
          </div>
        </div>
      </PanelCard>
    </div>
  );
}

// ── Reusable panel wrapper ─────────────────────────────────────────────────
function PanelCard({ title, subtitle, children }) {
  return (
    <div style={{
      background: "#0f172a", border: "1px solid #1e293b",
      borderRadius: 12, padding: "20px 22px", marginBottom: 20
    }}>
      <div style={{ marginBottom: 14 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: "#f1f5f9" }}>{title}</div>
        {subtitle && <div style={{ fontSize: 11, color: "#475569", marginTop: 3 }}>{subtitle}</div>}
      </div>
      {children}
    </div>
  );
}
