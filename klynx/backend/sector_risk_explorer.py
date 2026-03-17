import streamlit as st
import pandas as pd
import json
import plotly.express as px

st.header("📊 Sector Risk Explorer")

with open("event_severity_with_geo.json") as f:
    data = json.load(f)

df = pd.DataFrame(data)

sector = st.selectbox(
    "Select Sector",
    [
        "Revenue",
        "Finance",
        "Operations",
        "Cybersecurity",
        "Compliance",
        "HR"
    ]
)

st.write("Showing top risk events impacting:", sector)

top10 = df.sort_values("severity_score", ascending=False).head(10)

fig = px.bar(
    top10,
    x="severity_score",
    y="headline",
    orientation="h",
    color="severity_score"
)

st.plotly_chart(fig, use_container_width=True)