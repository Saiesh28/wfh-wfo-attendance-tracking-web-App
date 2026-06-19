import { Link, useNavigate } from "react-router-dom";

function Navbar() {
  const navigate = useNavigate();
  const userRole = localStorage.getItem("role");

  const handleLogout = () => {
    try {
      // Clear all authentication data
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("user_id");
      
      // Navigate to login page
      navigate("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
      // Fallback: full page reload
      window.location.href = "/";
    }
  };

  return (
    <nav>
      <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "white" }}>
        📍 Attendance System
      </div>
      <div style={{ marginLeft: "auto", display: "flex", gap: "1rem" }}>
        <Link to="/dashboard">Dashboard</Link>
        {(userRole === "manager") && (
          <Link to="/manager">Manager</Link>
        )}
        {userRole === "leader" && (
          <Link to="/leadership" style={{ color: "#fbbf24", fontWeight: "600" }}>
            🏢 Leadership
          </Link>
        )}
        {/* Admin registration link removed */}
        
        
          <Link to="/history">History</Link>
        <button 
          onClick={handleLogout} 
          style={{ 
            background: "rgba(255, 255, 255, 0.2)", 
            padding: "8px 16px",
            fontSize: "0.9rem",
            border: "none",
            color: "white",
            borderRadius: "4px",
            cursor: "pointer",
            transition: "all 0.3s ease"
          }}
          onMouseOver={(e) => e.target.style.background = "rgba(255, 255, 255, 0.3)"}
          onMouseOut={(e) => e.target.style.background = "rgba(255, 255, 255, 0.2)"}
        >
          Logout
        </button>
      </div>
    </nav>
  );
}

export default Navbar;