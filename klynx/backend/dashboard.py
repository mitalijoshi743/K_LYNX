import streamlit as st
import pandas as pd
import json
import plotly.express as px

st.header("🌍 Global Risk Monitor")

with open("event_severity_with_geo.json") as f:
    data = json.load(f)

df = pd.DataFrame(data)

col1, col2, col3 = st.columns(3)

col1.metric("Total Events", len(df))
col2.metric("Average Severity", round(df["severity_score"].mean(),2))
col3.metric("High Risk Events", len(df[df["severity_score"] > 0.8]))

st.subheader("Global Risk Map")

fig = px.scatter_geo(
    df,
    lat="lat",
    lon="lon",
    size="severity_score",
    color="severity_score",
    hover_name="headline",
    projection="natural earth"
)

st.plotly_chart(fig, use_container_width=True)

st.subheader("Severity Distribution")

fig2 = px.histogram(df, x="severity_score", nbins=20)

st.plotly_chart(fig2, use_container_width=True)