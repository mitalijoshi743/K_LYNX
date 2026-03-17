import React from "react";
import ReactDOM from "react-dom/client";
import { TourProvider } from "@reactour/tour";
import App from "./App";

const steps = [
  {
    selector: ".risk-card",
    content: "These tiles show your current enterprise risk distribution."
  },
  {
    selector: ".risk-grid",
    content: "Click any risk category to drill deeper into impact analysis."
  },
  {
    selector: ".bucket-details",
    content: "This section explains why the selected risk affects your organization."
  }
];

const root = ReactDOM.createRoot(document.getElementById("root"));

root.render(
  <TourProvider steps={steps}>
    <App />
  </TourProvider>
);