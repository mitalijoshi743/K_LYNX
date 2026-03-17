import React from "react";
import Sidebar from "./Sidebar";
import "./AppLayout.css";

export default function AppLayout({ children }) {
    return (
        <div className="app-container">
            <Sidebar />
            <div className="main-content">
                {children}
            </div>
        </div>
    );
}