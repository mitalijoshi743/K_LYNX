// src/services/api.js
// Central API layer — all backend calls go through here
// Base URL points to Flask on port 5000

const BASE = "http://localhost:5000/api";

async function get(path, params = {}) {
  const query = new URLSearchParams(params).toString();
  const url = query ? `${BASE}${path}?${query}` : `${BASE}${path}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error ${res.status} on ${path}`);
  return res.json();
}

// ── Dashboard ──────────────────────────────────────────────────────────────
export const getDashboardSummary = () => get("/dashboard/summary");
export const getGlobeEvents = (params = {}) => get("/dashboard/globe", params);
// params: { theme, min_severity }

// ── Sector Risk Explorer ───────────────────────────────────────────────────
export const getSectorList = () => get("/sector/list");
export const getSectorAnalysis = (sector) => get("/sector/analysis", { sector });

// ── Client Risk Analysis ───────────────────────────────────────────────────
export const getClientProfile    = () => get("/client/profile");
export const getClientRiskSignals = () => get("/client/risk-signals");
export const getClientHeatmap    = () => get("/client/heatmap");
export const getClientGeoConcentration = () => get("/client/geo-concentration");
export const getClientRadar      = () => get("/client/radar");
export const getClientEmergingRisks = (region = "South Asia") =>
  get("/client/emerging-risks", { region });
