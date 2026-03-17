import { Link } from "react-router-dom";

export default function Sidebar() {

    return (

        <div className="sidebar">

            <h2>K-LYNX</h2>

            <Link to="/dashboard">Dashboard</Link>
            <Link to="/sector">Sector Risk Explorer</Link>
            <Link to="/client">Client Risk Analysis</Link>

        </div>

    )

}