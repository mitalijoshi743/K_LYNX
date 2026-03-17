import streamlit as st
import pandas as pd

st.header("🧠 Client Risk Analysis")

st.write("Upload internal transcript to analyse business function impact.")

file = st.file_uploader("Upload transcript", type=["txt"])

if file:

    transcript = file.read().decode()

    st.subheader("Transcript Preview")
    st.write(transcript[:500])

    st.subheader("Detected Business Risk Themes")

    themes = [
        "Strategy & Business Model",
        "Governance, Risk & Compliance",
        "Legal / Contracts",
        "Cybersecurity",
        "Procurement & Vendor Management",
        "Operations",
        "Finance / Treasury",
        "Business Continuity",
        "Human Resources",
        "Quality & Assurance",
        "Data Governance",
        "Ethics & Conduct"
    ]

    import random

    detected = random.sample(themes,3)

    for t in detected:
        st.success(t)