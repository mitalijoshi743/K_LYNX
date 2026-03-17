import os
import json
from dotenv import load_dotenv
from groq import Groq

# =========================
# LOAD ENV + GROQ CLIENT
# =========================

load_dotenv()

api_key = os.getenv("GROQ_API_KEY")

if not api_key:
    raise ValueError("GROQ_API_KEY not found in .env file")

client = Groq(api_key=api_key)


# =========================
# LOAD CLIENT DATA
# =========================

def load_client_data():
    with open("k-lynx-full-assessment-draft.json", "r") as f:
        return json.load(f)


# =========================
# LOAD EVENT FRAMES
# =========================

def load_event_frames():
    file_path = "news_event_frames.jsonl"
    event_frames = []

    with open(file_path, "r") as f:
        for line in f:
            event_frames.append(json.loads(line))

    return event_frames


# =========================
# SCORING MATRIX
# =========================

scoring_matrix = {
    # (UNCHANGED — your full scoring matrix stays exactly same)
}
# ⚠️ Keep your existing scoring_matrix content here (no change)


# =========================
# SEVERITY + DIRECTION WEIGHTS
# =========================

severity_weights = {
    "Low": 1,
    "Medium": 2,
    "High": 3
}

direction_weights = {
    "Restrictive": 1,
    "Expansionary": -0.5,
    "Neutral": 0
}


# =========================
# CALCULATE THEME VULNERABILITIES
# =========================

def calculate_theme_vulnerabilities(client_data):

    theme_mapping = {
        "Finance/Treasury/FP&A": client_data["financialExposure"],
        "Human Resources": client_data["workforceExposure"],
        "Procurement & Vendor Management": client_data["supplyChainExposure"],
        "Cybersecurity": client_data["technologyExposure"],
        "Governance, Risk & Compliance": client_data["regulatoryExposure"],
        "Strategy & Business Model": client_data["companyOverview"],
        "Operations": client_data["supplyChainExposure"],
        "Business Continuity": client_data["supplyChainExposure"],
        "Legal/Contracts": client_data["regulatoryExposure"],
        "Ethics & Conduct": client_data["regulatoryExposure"],
        "Data Governance": client_data["technologyExposure"],
        "Quality & Assurance": client_data["supplyChainExposure"]
    }

    theme_vulnerabilities = {}

    for theme, exposure_block in theme_mapping.items():

        total = 0
        count = 0

        for key, value in exposure_block.items():
            if key in scoring_matrix and value in scoring_matrix[key]:
                total += scoring_matrix[key][value]
                count += 1

        if count == 0:
            theme_vulnerabilities[theme] = 0.5
        else:
            theme_vulnerabilities[theme] = total / (count * 5)

    return theme_vulnerabilities


# =========================
# IMPACT EXPLANATION (NEW)
# =========================

def generate_impact_explanation(theme, severity, vulnerability):

    if vulnerability >= 0.75:
        exposure = "high structural exposure"
    elif vulnerability >= 0.4:
        exposure = "moderate operational exposure"
    else:
        exposure = "limited structural exposure"

    if severity == "High":
        severity_desc = "significant external disruption"
    elif severity == "Medium":
        severity_desc = "moderate operational stress"
    else:
        severity_desc = "limited external pressure"

    return (
        f"This event represents {severity_desc}. "
        f"Your organization has {exposure} within the {theme} domain. "
        f"This combination increases probability of business impact."
    )


# =========================
# CLASSIFY EVENT
# =========================

def classify_event(event_frame):

    prompt = f"""
Return ONLY valid JSON:

{{
  "theme": "",
  "direction": "",
  "severity": ""
}}

Event:
Actor: {event_frame.get("Actor")}
Action: {event_frame.get("Action")}
Target: {event_frame.get("Target")}
Region: {event_frame.get("Geography")}
"""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",
        messages=[{"role": "user", "content": prompt}],
        temperature=0.3
    )

    try:
        return json.loads(response.choices[0].message.content.strip())
    except:
        return {
            "theme": "Operations",
            "direction": "Neutral",
            "severity": "Low"
        }


# =========================
# GENERATE FULL RISK SUMMARY
# =========================

def generate_risk_summary():

    event_frames = load_event_frames()
    client_data = load_client_data()
    theme_vulnerabilities = calculate_theme_vulnerabilities(client_data)

    classified_events = []
    LIMIT = 10
    count = 0

    for record in event_frames:

        if count >= LIMIT:
            break

        if "event_frame" not in record or len(record["event_frame"]) == 0:
            continue

        event_frame = record["event_frame"][0]
        classification = classify_event(event_frame)

        classified_events.append({
            "headline": record["headline"],
            "theme": classification["theme"],
            "direction": classification["direction"],
            "severity": classification["severity"]
        })

        count += 1

    results = []

    for item in classified_events:

        theme = item["theme"]
        severity = item["severity"]
        direction = item["direction"]

        client_vulnerability = theme_vulnerabilities.get(theme, 0.5)

        sev = severity_weights.get(severity, 1)
        dir_w = direction_weights.get(direction, 0)

        event_pressure = sev + dir_w
        risk_score = client_vulnerability * event_pressure

        impact_text = generate_impact_explanation(
            theme,
            severity,
            client_vulnerability
        )

        results.append({
            "headline": item["headline"],
            "theme": theme,
            "severity": severity,
            "direction": direction,
            "vulnerability": round(client_vulnerability, 3),
            "risk_score": round(risk_score, 3),
            "impact": impact_text
        })

    # =========================
    # NORMALIZATION
    # =========================

    scores = [r["risk_score"] for r in results]

    if scores:
        min_score = min(scores)
        max_score = max(scores)

        for r in results:

            if max_score == min_score:
                normalized = 0.5
            else:
                normalized = (r["risk_score"] - min_score) / (max_score - min_score)

            r["normalized_score"] = round(normalized, 3)

            if normalized >= 0.85:
                level = "Critical"
            elif normalized >= 0.65:
                level = "High"
            elif normalized >= 0.4:
                level = "Medium"
            else:
                level = "Low"

            r["final_risk_level"] = level

    return results