// import "../styles/styles.css"
// import logo from "../assets/kpmg_transp.png"

// export default function Landing() {
//   return (
//     <div>

//       {/* NAVBAR */}
//       <nav className="navbar">

//         <div className="nav-left">

//           <img src={logo} className="logo" alt="KPMG Logo" />

//           <div className="brand">
//             <div className="brand-title">K-LYNX</div>
//             <div className="brand-sub">Risk Intelligence Radar</div>
//           </div>

//         </div>

//         <div className="nav-right">
//           <a href="/">Home</a>
//           <a href="/login">Sign In</a>

//           <button className="btn-primary">
//             Request Demo
//           </button>
//         </div>

//       </nav>


//       {/* HERO SECTION */}

//       <section className="hero">

//         <canvas id="networkCanvas"></canvas>

//         <div className="hero-content">

//           <h1>
//             K-LYNX <span>Risk Radar</span>
//           </h1>

//           <p>
//             AI-powered interconnected risk intelligence transforming global signals
//             into prioritised actionable foresight for enterprise decision-making.
//           </p>

//           <div className="hero-buttons">

//             <button
//               className="btn-gradient"
//               onClick={() => window.location.href="/login"}
//             >
//               Sign In
//             </button>

//           </div>

//         </div>

//       </section>


//       {/* CAPABILITIES */}

//       <section className="capabilities">

//         <div className="cap-card">
//           <h3>Risk Interconnectedness</h3>
//           <p>
//             Real-time intelligence mapping relationships between global economic,
//             geopolitical and operational risks across sectors and markets.
//           </p>
//         </div>

//         <div className="cap-card">
//           <h3>Dynamic Risk Overview</h3>
//           <p>
//             AI-driven insights continuously analysing emerging signals to detect
//             early warnings and evolving threats.
//           </p>
//         </div>

//         <div className="cap-card">
//           <h3>Global Risk Monitoring</h3>
//           <p>
//             Continuous monitoring across regions, industries and markets enabling
//             proactive decision-making.
//           </p>
//         </div>

//       </section>


//       {/* STATS */}

//       <section className="stats">

//         <div className="stat-box">
//           <h2>1,247</h2>
//           <p>Risks Monitored</p>
//         </div>

//         <div className="stat-box">
//           <h2>312</h2>
//           <p>Data Sources</p>
//         </div>

//         <div className="stat-box">
//           <h2>89</h2>
//           <p>Countries Covered</p>
//         </div>

//         <div className="stat-box">
//           <h2>52,400</h2>
//           <p>Real-Time Signals/hr</p>
//         </div>

//       </section>

//     </div>
//   )
// }

import "../styles/styles.css";
import "../js/network.js";
import logo from "../assets/kpmg_transp.png";

export default function Landing() {

  return (
    <div>

      <nav className="navbar">

        <div className="nav-left">
          <img src={logo} className="logo" alt="KPMG Logo"/>

          <div className="brand">
            <div className="brand-title">K-LYNX</div>
            <div className="brand-sub">Risk Intelligence Radar</div>
          </div>
        </div>

        <div className="nav-right">
          <a href="/">Home</a>
          <a href="/login">Sign In</a>

          <button className="btn-primary">
            Request Demo
          </button>
        </div>

      </nav>


      <section className="hero">

        <canvas id="networkCanvas"></canvas>

        <div className="hero-content">

          <h1>K-LYNX <span>Risk Radar</span></h1>

          <p>
            AI-powered interconnected risk intelligence transforming global signals
            into prioritised actionable foresight for enterprise decision-making.
          </p>

          <div className="hero-buttons">

            <button
              className="btn-gradient"
              onClick={()=>window.location.href="/login"}
            >
              Sign In
            </button>

          </div>

        </div>

      </section>

    </div>
  )
}