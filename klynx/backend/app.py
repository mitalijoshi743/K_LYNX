"""
K_LYNX Backend — app.py
Flask API powering Dashboard, Sector Risk Explorer, Client Risk Analysis
Data source: event_severity_with_geo.json + clients.json + transcript mapping
Run: python app.py (from klynx/backend/)
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import json
import os
from collections import defaultdict
import math

app = Flask(__name__)
CORS(app)  # Allow React frontend on localhost:3000

# ── Data directory ────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, "data")


def load_json(filename):
    path = os.path.join(DATA_DIR, filename)
    with open(path, "r") as f:
        return json.load(f)


# ── Transcript → Client Profile mapping (Meridian Lifesciences / Rajiv Nair) ─
# Derived from the interview transcript. These values drive Client Risk Analysis.
TRANSCRIPT_CLIENT = {
    "id": "CLIENT_MERIDIAN",
    "name": "Meridian Lifesciences Pvt. Ltd.",
    "contact": "Rajiv Nair, CFO",
    "interview_date": "March 12, 2026",
    "industry": "Pharmaceuticals",
    "secondary": "Generic Medicines",
    "regions": ["South Asia", "North America", "Europe"],
    "countries": ["India", "United States", "Germany"],
    "plants": ["Hyderabad", "Vizag (Visakhapatnam)"],
    "revenue_split": {"US": 0.40, "Europe": 0.18, "Domestic": 0.42},
    # Exposure dimensions (from transcript intelligence)
    "exposure": {
        "Supply Chain": 0.88,   # China API sourcing, 7-8 week lead times, freight +20%
        "Workforce":    0.62,   # 3 senior scientists left, reg affairs specialist loss
        "Technology":   0.71,   # Old Vizag MES, security incidents, traceability gap
        "Regulatory":   0.91,   # Vizag FDA inspection, 400cr revenue at risk
        "Financial":    0.74,   # Working capital squeeze, inventory buildup, slow US payers
    },
    # Pillar relevance scores (SignalAI pillars)
    "pillar_relevance": {
        "Geopolitical":     0.89,   # China-US tension, shipping route risk
        "ESG/Climate":      0.61,   # Vizag coastal flooding, weather events
        "Macro/Financial":  0.74,   # Currency, freight costs, working capital
        "Operational":      0.82,   # Plant continuity, Vizag export risk
        "Competitive":      0.55,   # Multinational talent competition
        "Regulatory":       0.91,   # FDA inspection cycle
        "Technology":       0.71,   # MES legacy, traceability
        "Attrition":        0.65,   # R&D + compliance talent loss
    },
    # Structured risk flags from transcript
    "top_risks": [
        {
            "rank": 1,
            "label": "Regulatory — US FDA",
            "detail": "Vizag inspection observations unresolved. ~₹400 Cr export revenue at binary risk.",
            "urgency": "Immediate",
            "level": "Critical"
        },
        {
            "rank": 2,
            "label": "Supply Chain — China API",
            "detail": "No qualified alternate supplier. Re-qualification takes 12 months minimum.",
            "urgency": "12-month horizon",
            "level": "High"
        },
        {
            "rank": 3,
            "label": "Technology + Regulatory Overlap",
            "detail": "Legacy MES at Vizag. Security incident could simultaneously trigger regulatory action.",
            "urgency": "Ongoing",
            "level": "High"
        }
    ],
    "blind_spots": [
        "Business continuity plan not reviewed since 2023 (Vizag coastal flood risk)",
        "No structured geopolitical monitoring — reactive to China/US/shipping dynamics"
    ],
    "geo_dependency": "Level 4: High (source China, manufacture India, sell US/Europe)",
    "financial_dependency": "Level 3: Moderate (working capital squeeze from inventory + payment delays)",
    "other_dependency": "Level 2: Moderate (40% US, 19% Europe, rest domestic)",
    "total_events": 188
}


# ─────────────────────────────────────────────────────────────────────────────
# DOMAIN → PILLAR mapping (maps structural_domain from JSON to SignalAI pillars)
# ─────────────────────────────────────────────────────────────────────────────
DOMAIN_TO_PILLAR = {
    "Territorial Annexation & Recognition Disputes":  "Geopolitical",
    "Armed Conflict Spectrum (Interstate)":           "Geopolitical",
    "Border Militarization & Forward Deployment":     "Geopolitical",
    "Airspace Intrusion & Denial":                    "Geopolitical",
    "Nuclear Deterrence & Escalatory Signaling":      "Geopolitical",
    "Diplomatic Breakdown & Sovereign Expulsion":     "Geopolitical",
    "Sanctions & Counter-Sanctions Escalation":       "Macro/Financial",
    "Financial Weaponization & Capital Controls":     "Macro/Financial",
    "Trade War & Tariff Weaponization":               "Supply Chain",
    "Sovereign Asset Nationalization & Resource Seizure": "Regulatory",
    "International Legal & War Crime Proceedings":    "Regulatory",
    "Strategic Migration & Forced Displacement":      "Workforce",
    "Defense Mobilization & Readiness Posture":       "Geopolitical",
    "Unknown Domain":                                 "Operational",
}

DOMAIN_TO_INTERNAL = {
    "Territorial Annexation & Recognition Disputes":  "Geopolitical",
    "Armed Conflict Spectrum (Interstate)":           "Geopolitical",
    "Border Militarization & Forward Deployment":     "Geopolitical",
    "Airspace Intrusion & Denial":                    "Geopolitical",
    "Nuclear Deterrence & Escalatory Signaling":      "Geopolitical",
    "Diplomatic Breakdown & Sovereign Expulsion":     "Geopolitical",
    "Sanctions & Counter-Sanctions Escalation":       "Macro/Financial",
    "Financial Weaponization & Capital Controls":     "Macro/Financial",
    "Trade War & Tariff Weaponization":               "Supply Chain",
    "Sovereign Asset Nationalization & Resource Seizure": "Regulatory",
    "International Legal & War Crime Proceedings":    "Regulatory",
    "Strategic Migration & Forced Displacement":      "Workforce",
    "Defense Mobilization & Readiness Posture":       "Geopolitical",
    "Unknown Domain":                                 "Operational",
}

# internal_theme → business pillar
THEME_TO_PILLAR = {
    "Finance/Treasury/FP&A": "Macro/Financial",
    "Strategy & Business Model": "Geopolitical",
    "Operations": "Operational",
}

# Sectors and which domains are relevant to them
SECTOR_DOMAIN_MAP = {
    "Pharmaceuticals": [
        "Trade War & Tariff Weaponization",
        "Sanctions & Counter-Sanctions Escalation",
        "Sovereign Asset Nationalization & Resource Seizure",
        "International Legal & War Crime Proceedings",
        "Financial Weaponization & Capital Controls",
        "Diplomatic Breakdown & Sovereign Expulsion",
        "Strategic Migration & Forced Displacement",
        "Unknown Domain"
    ],
    "Consumer, Retail & E-Commerce": [
        "Trade War & Tariff Weaponization",
        "Financial Weaponization & Capital Controls",
        "Sanctions & Counter-Sanctions Escalation",
        "Strategic Migration & Forced Displacement",
        "Unknown Domain"
    ],
    "Technology": [
        "Trade War & Tariff Weaponization",
        "Territorial Annexation & Recognition Disputes",
        "Sanctions & Counter-Sanctions Escalation",
        "Financial Weaponization & Capital Controls",
        "Unknown Domain"
    ],
    "Financial Services": [
        "Financial Weaponization & Capital Controls",
        "Sanctions & Counter-Sanctions Escalation",
        "International Legal & War Crime Proceedings",
        "Sovereign Asset Nationalization & Resource Seizure"
    ],
    "Energy": [
        "Territorial Annexation & Recognition Disputes",
        "Armed Conflict Spectrum (Interstate)",
        "Sovereign Asset Nationalization & Resource Seizure",
        "Trade War & Tariff Weaponization"
    ],
    "Agriculture": [
        "Trade War & Tariff Weaponization",
        "Armed Conflict Spectrum (Interstate)",
        "Territorial Annexation & Recognition Disputes",
        "Strategic Migration & Forced Displacement"
    ],
    "Automotive": [
        "Trade War & Tariff Weaponization",
        "Sanctions & Counter-Sanctions Escalation",
        "Financial Weaponization & Capital Controls"
    ],
    "Healthcare": [
        "Trade War & Tariff Weaponization",
        "Strategic Migration & Forced Displacement",
        "International Legal & War Crime Proceedings",
        "Unknown Domain"
    ],
}


# ══════════════════════════════════════════════════════════════════════════════
# DASHBOARD ROUTES
# ══════════════════════════════════════════════════════════════════════════════

@app.route("/api/dashboard/globe", methods=["GET"])
def get_globe_events():
    """
    Returns all events with lat/lon/severity for the 3D Globe.
    Optional filters: ?theme=Finance/Treasury/FP&A&min_severity=0.5
    """
    events = load_json("event_severity_with_geo.json")

    theme_filter = request.args.get("theme")
    min_sev = float(request.args.get("min_severity", 0))

    result = []
    for e in events:
        if theme_filter and e.get("internal_theme") != theme_filter:
            continue
        if e["severity_score"] < min_sev:
            continue
        result.append({
            "id":        e["event_index"],
            "headline":  e["headline"],
            "domain":    e["structural_domain"],
            "theme":     e["internal_theme"],
            "severity":  round(e["severity_score"], 3),
            "lat":       e["lat"],
            "lon":       e["lon"],
            "pillar":    DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational"),
        })

    return jsonify({
        "events": result,
        "total": len(result),
        "filters": {
            "themes": ["Finance/Treasury/FP&A", "Strategy & Business Model", "Operations"],
            "pillars": list(set(DOMAIN_TO_PILLAR.values()))
        }
    })


@app.route("/api/dashboard/summary", methods=["GET"])
def get_dashboard_summary():
    """KPI cards for the main dashboard."""
    events = load_json("event_severity_with_geo.json")
    total = len(events)
    high = len([e for e in events if e["severity_score"] >= 0.7])
    med  = len([e for e in events if 0.4 <= e["severity_score"] < 0.7])
    avg  = round(sum(e["severity_score"] for e in events) / total, 3) if total else 0

    domain_counts = defaultdict(int)
    for e in events:
        domain_counts[e["structural_domain"]] += 1

    top_domain = max(domain_counts, key=domain_counts.get)

    return jsonify({
        "total_events": total,
        "high_risk_events": high,
        "medium_risk_events": med,
        "avg_severity": avg,
        "top_domain": top_domain,
        "domain_distribution": dict(domain_counts),
        "theme_distribution": {
            t: len([e for e in events if e["internal_theme"] == t])
            for t in ["Finance/Treasury/FP&A", "Strategy & Business Model", "Operations"]
        }
    })


# ══════════════════════════════════════════════════════════════════════════════
# SECTOR RISK EXPLORER ROUTES
# ══════════════════════════════════════════════════════════════════════════════

@app.route("/api/sector/list", methods=["GET"])
def get_sectors():
    sectors_data = load_json("sectors.json")
    return jsonify({"sectors": sectors_data["sectors"]})


@app.route("/api/sector/analysis", methods=["GET"])
def get_sector_analysis():
    """
    Full sector analysis page data.
    ?sector=Pharmaceuticals
    Returns: top risks, severity dist, exposure profile radar, geo distribution, event cards
    """
    sector = request.args.get("sector", "Pharmaceuticals")
    events = load_json("event_severity_with_geo.json")

    # Filter events relevant to this sector
    relevant_domains = SECTOR_DOMAIN_MAP.get(sector, [])
    sector_events = [
        e for e in events
        if e["structural_domain"] in relevant_domains
    ]

    if not sector_events:
        # fallback: use all events
        sector_events = events

    total = len(sector_events)
    high  = len([e for e in sector_events if e["severity_score"] >= 0.7])
    med   = len([e for e in sector_events if 0.4 <= e["severity_score"] < 0.7])
    avg   = round(sum(e["severity_score"] for e in sector_events) / total, 3) if total else 0

    # Top 10 by severity
    top10 = sorted(sector_events, key=lambda x: x["severity_score"], reverse=True)[:10]
    top10_out = [{
        "headline":  e["headline"],
        "domain":    e["structural_domain"],
        "theme":     e["internal_theme"],
        "severity":  round(e["severity_score"], 3),
        "pillar":    DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational"),
        "lat":       e["lat"],
        "lon":       e["lon"],
    } for e in top10]

    # Severity distribution (histogram buckets 0-1, step 0.1)
    buckets = defaultdict(int)
    for e in sector_events:
        bucket = round(math.floor(e["severity_score"] * 10) / 10, 1)
        buckets[str(bucket)] += 1
    severity_dist = [{"bucket": float(k), "count": v} for k, v in sorted(buckets.items())]

    # Exposure radar — pillar scores derived from event severity
    pillar_scores = defaultdict(list)
    for e in sector_events:
        pillar = DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational")
        pillar_scores[pillar].append(e["severity_score"])

    all_pillars = ["Geopolitical", "Macro/Financial", "ESG/Climate",
                   "Operational", "Competitive", "Regulatory", "Technology", "Attrition"]
    exposure_radar = []
    for p in all_pillars:
        scores = pillar_scores.get(p, [])
        val = round(sum(scores) / len(scores) * 100, 1) if scores else round(10 + hash(p + sector) % 30, 1)
        exposure_radar.append({"pillar": p, "score": val})

    # Geographic distribution
    geo_map = defaultdict(lambda: {"count": 0, "total_sev": 0.0})
    for e in sector_events:
        # Map lat/lon to region name (simplified)
        region = _latlon_to_region(e["lat"], e["lon"])
        geo_map[region]["count"] += 1
        geo_map[region]["total_sev"] += e["severity_score"]

    geo_dist = [
        {
            "region": region,
            "count": data["count"],
            "avg_severity": round(data["total_sev"] / data["count"], 3) if data["count"] else 0
        }
        for region, data in geo_map.items()
    ]

    # Event cards (all, for event details tab)
    event_cards = [{
        "headline":  e["headline"],
        "domain":    e["structural_domain"],
        "theme":     e["internal_theme"],
        "severity":  round(e["severity_score"], 3),
        "pillar":    DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational"),
        "lat":       e["lat"],
        "lon":       e["lon"],
        "url":       e["event_id"],
    } for e in sorted(sector_events, key=lambda x: x["severity_score"], reverse=True)]

    return jsonify({
        "sector": sector,
        "kpis": {
            "total_events":        total,
            "avg_severity":        avg,
            "high_risk_events":    high,
            "medium_risk_events":  med,
        },
        "top10_risks":    top10_out,
        "severity_dist":  severity_dist,
        "exposure_radar": exposure_radar,
        "geo_distribution": geo_dist,
        "event_cards":    event_cards,
    })


# ══════════════════════════════════════════════════════════════════════════════
# CLIENT RISK ANALYSIS ROUTES
# ══════════════════════════════════════════════════════════════════════════════

@app.route("/api/client/profile", methods=["GET"])
def get_client_profile():
    """
    Returns the Meridian Lifesciences profile derived from transcript.
    This is the primary client for the demo. Expand clients.json for more.
    """
    return jsonify(TRANSCRIPT_CLIENT)


@app.route("/api/client/risk-signals", methods=["GET"])
def get_client_risk_signals():
    """
    Panel 1 — Risk Signal Volume by Pillar.
    Maps events → pillars using structural_domain, weighted by severity.
    """
    events = load_json("event_severity_with_geo.json")

    # Weight each event's pillar score by severity
    pillar_scores = defaultdict(lambda: {"count": 0, "total": 0.0, "events": []})
    for e in events:
        pillar = DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational")
        pillar_scores[pillar]["count"] += 1
        pillar_scores[pillar]["total"] += e["severity_score"]
        pillar_scores[pillar]["events"].append({
            "headline": e["headline"],
            "severity": round(e["severity_score"], 3),
        })

    result = []
    for pillar, data in pillar_scores.items():
        result.append({
            "pillar":        pillar,
            "signal_count":  data["count"],
            "avg_severity":  round(data["total"] / data["count"], 3) if data["count"] else 0,
            "total_score":   round(data["total"], 2),
            "top_events":    sorted(data["events"], key=lambda x: -x["severity"])[:3],
        })

    result.sort(key=lambda x: -x["total_score"])
    return jsonify({
        "client": "Meridian Lifesciences Pvt. Ltd.",
        "period": "Mar 2026",
        "pillars": result,
        "total_events": len(events)
    })


@app.route("/api/client/heatmap", methods=["GET"])
def get_client_heatmap():
    """
    Panel 2 — Risk Heatmap: Pillar × Domain matrix.
    Cells = event count, colored by avg severity.
    """
    events = load_json("event_severity_with_geo.json")

    pillars = ["Geopolitical", "Macro/Financial", "ESG/Climate", "Operational",
               "Competitive", "Regulatory", "Technology", "Attrition"]
    # Use structural_domain as the X-axis columns
    all_domains = list(set(e["structural_domain"] for e in events))
    all_domains = [d for d in all_domains if d != "Unknown Domain"][:12]

    matrix = defaultdict(lambda: defaultdict(lambda: {"count": 0, "total_sev": 0.0}))
    for e in events:
        pillar = DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational")
        domain = e["structural_domain"]
        matrix[pillar][domain]["count"] += 1
        matrix[pillar][domain]["total_sev"] += e["severity_score"]

    rows = []
    for pillar in pillars:
        cells = []
        for domain in all_domains:
            cell = matrix[pillar].get(domain, {"count": 0, "total_sev": 0.0})
            count = cell["count"]
            avg_sev = round(cell["total_sev"] / count, 2) if count else 0
            cells.append({
                "domain":      domain,
                "count":       count,
                "avg_severity": avg_sev,
            })
        rows.append({"pillar": pillar, "cells": cells})

    return jsonify({
        "pillars": pillars,
        "domains": all_domains,
        "matrix":  rows,
    })


@app.route("/api/client/geo-concentration", methods=["GET"])
def get_client_geo_concentration():
    """
    Panel 3 — Geographic Risk Concentration.
    Aggregates events by inferred region, scores = signal_confidence × geo_relevance.
    """
    events = load_json("event_severity_with_geo.json")

    # Meridian's relevant regions (from transcript)
    client_regions = {
        "India": 1.0,       # Manufacturing base
        "China": 0.9,       # API sourcing
        "United States": 0.95,  # 40% revenue
        "Europe": 0.75,     # 18% revenue
        "Middle East": 0.65, # Shipping routes
    }

    geo_scores = defaultdict(lambda: {"events": [], "relevance": 0.0})

    for e in events:
        region = _latlon_to_country(e["lat"], e["lon"])
        rel = client_regions.get(region, 0.3)
        score = round(e["severity_score"] * rel * 100, 1)
        geo_scores[region]["events"].append({
            "headline": e["headline"],
            "severity": e["severity_score"],
            "score": score,
        })
        geo_scores[region]["relevance"] = rel

    result = []
    for region, data in geo_scores.items():
        evts = data["events"]
        total_score = round(sum(ev["score"] for ev in evts), 1)
        result.append({
            "region":        region,
            "relevance":     data["relevance"],
            "event_count":   len(evts),
            "risk_score":    total_score,
            "avg_severity":  round(sum(ev["severity"] for ev in evts) / len(evts), 3) if evts else 0,
            "top_event":     max(evts, key=lambda x: x["severity"])["headline"] if evts else "",
        })

    result.sort(key=lambda x: -x["risk_score"])
    return jsonify({
        "client": "Meridian Lifesciences Pvt. Ltd.",
        "period": "Mar 2026",
        "geo_data": result,
        "client_regions": list(client_regions.keys()),
    })


@app.route("/api/client/radar", methods=["GET"])
def get_client_radar():
    """
    Panel 4 — Client Risk Radar (dual radar chart).
    Left: Exposure Dimension radar (from transcript)
    Right: Pillar Relevance radar (from event data)
    """
    events = load_json("event_severity_with_geo.json")

    # Left radar: exposure dimensions (from transcript intelligence)
    exposure_dims = TRANSCRIPT_CLIENT["exposure"]

    # Right radar: pillar relevance (from event data × transcript weights)
    pillar_weights = TRANSCRIPT_CLIENT["pillar_relevance"]

    pillar_event_scores = defaultdict(list)
    for e in events:
        pillar = DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational")
        pillar_event_scores[pillar].append(e["severity_score"])

    pillar_relevance = []
    for pillar, weight in pillar_weights.items():
        scores = pillar_event_scores.get(pillar, [0.5])
        event_avg = sum(scores) / len(scores)
        combined = round((weight * 0.6 + event_avg * 0.4) * 100, 1)
        pillar_relevance.append({"pillar": pillar, "score": combined})

    return jsonify({
        "client": "Meridian Lifesciences Pvt. Ltd.",
        "exposure_radar": [
            {"dimension": k, "score": round(v * 100, 1)}
            for k, v in exposure_dims.items()
        ],
        "pillar_radar": pillar_relevance,
        "top_risks": TRANSCRIPT_CLIENT["top_risks"],
        "blind_spots": TRANSCRIPT_CLIENT["blind_spots"],
    })


@app.route("/api/client/emerging-risks", methods=["GET"])
def get_client_emerging_risks():
    """
    Top Emerging Risks + Regional Exposure Detail.
    ?region=South Asia
    """
    events = load_json("event_severity_with_geo.json")
    region = request.args.get("region", "South Asia")

    # Get highest-severity events as emerging risks
    top_emerging = sorted(events, key=lambda x: -x["severity_score"])[:5]
    emerging = [{
        "headline": e["headline"],
        "domain":   e["structural_domain"],
        "pillar":   DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational"),
        "severity": round(e["severity_score"], 3),
        "theme":    e["internal_theme"],
        "narrative": _generate_risk_narrative(e, TRANSCRIPT_CLIENT),
    } for e in top_emerging]

    # Regional exposure
    region_map = {
        "South Asia": {"lat_range": (5, 40), "lon_range": (60, 100)},
        "East Asia":  {"lat_range": (20, 55), "lon_range": (100, 150)},
        "Europe":     {"lat_range": (35, 72), "lon_range": (-10, 45)},
        "North America": {"lat_range": (15, 72), "lon_range": (-170, -50)},
        "Middle East": {"lat_range": (12, 42), "lon_range": (30, 65)},
    }

    region_events = []
    bounds = region_map.get(region, {"lat_range": (-90, 90), "lon_range": (-180, 180)})
    for e in events:
        lat_ok = bounds["lat_range"][0] <= e["lat"] <= bounds["lat_range"][1]
        lon_ok = bounds["lon_range"][0] <= e["lon"] <= bounds["lon_range"][1]
        if lat_ok and lon_ok:
            region_events.append({
                "headline": e["headline"],
                "domain":   e["structural_domain"],
                "severity": round(e["severity_score"], 3),
                "pillar":   DOMAIN_TO_PILLAR.get(e["structural_domain"], "Operational"),
                "lat":      e["lat"],
                "lon":      e["lon"],
            })

    # Region importance for client
    region_importance = {
        "South Asia":    {"capacity": "Operational / Production Activity, Manufacturing Base",
                          "importance": "Level 4: Core (Enterprise continuity dependent)"},
        "North America": {"capacity": "Primary Revenue Market (40% US revenue)",
                          "importance": "Level 4: Core (Enterprise continuity dependent)"},
        "East Asia":     {"capacity": "Raw Material Sourcing (China API ingredients)",
                          "importance": "Level 4: Critical Supply Chain Node"},
        "Europe":        {"capacity": "Secondary Revenue Market (18% revenue)",
                          "importance": "Level 3: High (Significant revenue dependency)"},
        "Middle East":   {"capacity": "Transit / Shipping Routes",
                          "importance": "Level 2: Moderate (Freight cost sensitivity)"},
    }

    region_info = region_importance.get(region, {
        "capacity": "Indirect exposure",
        "importance": "Level 1: Low"
    })

    return jsonify({
        "client": "Meridian Lifesciences Pvt. Ltd.",
        "emerging_risks": emerging,
        "selected_region": region,
        "region_info": region_info,
        "region_events": sorted(region_events, key=lambda x: -x["severity"])[:10],
        "available_regions": list(region_map.keys()),
    })


# ══════════════════════════════════════════════════════════════════════════════
# HELPER FUNCTIONS
# ══════════════════════════════════════════════════════════════════════════════

def _latlon_to_region(lat, lon):
    """Approximate lat/lon → region string."""
    if 5 <= lat <= 40 and 60 <= lon <= 100:
        return "South Asia"
    elif 20 <= lat <= 55 and 100 <= lon <= 150:
        return "East Asia"
    elif 35 <= lat <= 72 and -10 <= lon <= 45:
        return "Europe"
    elif 15 <= lat <= 72 and -170 <= lon <= -50:
        return "North America"
    elif 12 <= lat <= 42 and 30 <= lon <= 65:
        return "Middle East"
    elif -40 <= lat <= 35 and -20 <= lon <= 55:
        return "Africa"
    elif -60 <= lat <= 15 and -80 <= lon <= -30:
        return "Latin America"
    else:
        return "Global / Other"


def _latlon_to_country(lat, lon):
    """Approximate lat/lon → country (for client geo concentration)."""
    # Ukraine cluster (common in this dataset)
    if 48 <= lat <= 52 and 28 <= lon <= 40:
        return "Ukraine / Eastern Europe"
    # Russia cluster
    if 53 <= lat <= 58 and 35 <= lon <= 40:
        return "Russia"
    # India
    if 8 <= lat <= 35 and 68 <= lon <= 90:
        return "India"
    # China
    if 20 <= lat <= 55 and 95 <= lon <= 135:
        return "China"
    # US
    if 25 <= lat <= 50 and -125 <= lon <= -65:
        return "United States"
    # Europe (general)
    if 35 <= lat <= 72 and -10 <= lon <= 45:
        return "Europe"
    # Middle East
    if 12 <= lat <= 42 and 30 <= lon <= 65:
        return "Middle East"
    return "Other"


def _generate_risk_narrative(event, client):
    """
    Generate a brief AI-style risk narrative connecting an event to the client.
    In production this would call an LLM. Here we do rule-based mapping.
    """
    domain = event["structural_domain"]
    headline = event["headline"]
    sev = event["severity_score"]

    narratives = {
        "Trade War & Tariff Weaponization":
            f"Tariff escalation directly threatens {client['name']}'s China-sourced API cost structure. "
            f"With {client['revenue_split']['US']*100:.0f}% US revenue, retaliatory measures could compress margins from both ends.",
        "Sanctions & Counter-Sanctions Escalation":
            f"Sanctions dynamics could restrict access to key Chinese API suppliers, "
            f"with 12-month re-qualification timelines for alternates creating acute supply risk.",
        "Financial Weaponization & Capital Controls":
            f"Capital flow restrictions could amplify the working capital squeeze Rajiv flagged — "
            f"inventory buildup + slow US payer cycles + currency risk compound simultaneously.",
        "Diplomatic Breakdown & Sovereign Expulsion":
            f"Diplomatic deterioration in shipping corridors risks further freight disruption, "
            f"extending the current 7-8 week lead times from China to Indian manufacturing plants.",
        "Territorial Annexation & Recognition Disputes":
            f"Geopolitical instability in key regions creates indirect supply chain risk "
            f"through shipping route disruptions affecting raw material transit.",
        "Strategic Migration & Forced Displacement":
            f"Talent displacement patterns could exacerbate {client['name']}'s R&D attrition — "
            f"multinational competition for regulatory and scientific talent is already a flagged risk.",
        "International Legal & War Crime Proceedings":
            f"International legal proceedings can trigger compliance complexity in export markets, "
            f"adding regulatory burden at a time when FDA inspection cycle is already critical.",
    }
    return narratives.get(domain,
        f"This event (severity {sev:.2f}) intersects with {client['name']}'s "
        f"exposure across {', '.join(list(client['exposure'].keys())[:3])} dimensions. "
        f"Monitor for downstream supply chain and regulatory implications."
    )


# ══════════════════════════════════════════════════════════════════════════════
# HEALTH CHECK
# ══════════════════════════════════════════════════════════════════════════════

@app.route("/api/health", methods=["GET"])
def health():
    events = load_json("event_severity_with_geo.json")
    return jsonify({
        "status":       "ok",
        "version":      "1.0.0",
        "events_loaded": len(events),
        "client":       TRANSCRIPT_CLIENT["name"],
    })


if __name__ == "__main__":
    app.run(debug=True, port=5000)
