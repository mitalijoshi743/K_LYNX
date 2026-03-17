import { useNavigate } from "react-router-dom";

export default function Login() {

    const navigate = useNavigate();

    const handleSubmit = (e) => {
        e.preventDefault();
        navigate("/dashboard");
    }

    return (

        <div style={styles.container}>

            <div style={styles.card}>

                <h1 style={styles.logo}>KPMG</h1>
                <h2 style={styles.title}>K-LYNX Access</h2>

                <form onSubmit={handleSubmit}>

                    <input
                        placeholder="Username"
                        style={styles.input}
                    />

                    <input
                        type="password"
                        placeholder="Password"
                        style={styles.input}
                    />

                    <button style={styles.button}>
                        Sign In
                    </button>

                </form>

            </div>

        </div>

    )
}

const styles = {

    container: {
        height: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        background: "linear-gradient(160deg,#00338D,#001A4D)",
        fontFamily: "Segoe UI"
    },

    card: {
        width: "360px",
        padding: "40px",
        background: "rgba(255,255,255,0.1)",
        backdropFilter: "blur(20px)",
        borderRadius: "12px",
        color: "white",
        textAlign: "center",
        boxShadow: "0 10px 40px rgba(0,0,0,0.3)"
    },

    logo: {
        marginBottom: "5px"
    },

    title: {
        fontWeight: "400",
        marginBottom: "25px"
    },

    input: {
        width: "100%",
        padding: "12px",
        marginBottom: "15px",
        borderRadius: "6px",
        border: "none"
    },

    button: {
        width: "100%",
        padding: "12px",
        background: "#00C8FF",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
        fontWeight: "bold"
    }

}