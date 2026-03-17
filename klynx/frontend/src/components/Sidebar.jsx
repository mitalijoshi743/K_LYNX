import React from "react";
import { NavLink } from "react-router-dom";
import {
    FaChartPie,
    FaChartLine,
    FaFileAlt
} from "react-icons/fa";
import "./AppLayout.css";

export default function Sidebar() {
    return (
        <div className="sidebar">
            <div className="sidebar-logo">
                K-LYNX
            </div>

            <nav className="sidebar-nav">
                <NavLink to="/dashboard" className="nav-item">
                    <FaChartPie /> Dashboard
                </NavLink>

                <NavLink to="/analytics" className="nav-item">
                    <FaChartLine /> Analytics
                </NavLink>

                <NavLink to="/report" className="nav-item">
                    <FaFileAlt /> Executive Report
                </NavLink>
            </nav>
        </div>
    );
}