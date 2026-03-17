// src/App.jsx

import { BrowserRouter, Routes, Route } from "react-router-dom";

import AppLayout from "./layout/AppLayout";

// pages
import Landing from "./pages/landing";
import Dashboard from "./pages/Dashboard";
import SectorRiskExplorer from "./pages/SectorExplorer";
import ClientRiskAnalysis from "./pages/ClientRiskAnalysis";
import Login from "./pages/login";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Landing page */}
        <Route path="/" element={<Landing />} />

        {/* Login */}
        <Route path="/login" element={<Login />} />

        {/* Dashboard layout pages */}
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/sector" element={<SectorRiskExplorer />} />
          <Route path="/client" element={<ClientRiskAnalysis />} />
        </Route>

      </Routes>
    </BrowserRouter>
  );
}