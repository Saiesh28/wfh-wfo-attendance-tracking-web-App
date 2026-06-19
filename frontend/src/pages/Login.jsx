import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { loginUser, registerUser } from "../api/authAPI";

function Login() {
  const navigate = useNavigate();

  // Login form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  // Register form state
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regConfirmPassword, setRegConfirmPassword] = useState("");
  const [regRole, setRegRole] = useState("employee");
  const [regTeam, setRegTeam] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [isRegister, setIsRegister] = useState(false);

  // Clear any existing auth data when login page mounts
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("user_id");
    }
  }, []);

  const handleLogin = async () => {
    setError("");
    setSuccess("");
    setLoading(true);

    if (!email || !password) {
      setError("Please enter both email and password");
      setLoading(false);
      return;
    }

    try {
      const data = await loginUser(email, password);

      if (data.access_token) {
        localStorage.setItem("token", data.access_token);
        localStorage.setItem("role", data.role);
        localStorage.setItem("user_id", data.user_id);

        if (data.role === "employee") {
          navigate("/dashboard");
        } else if (data.role === "manager") {
          navigate("/manager");
        } else if (data.role === "leader") {
          navigate("/leadership");
        }
      } else {
        setError(data.message || "Login failed");
      }
    } catch (error) {
      setError(error.response?.data?.message || "Login failed. Please try again.");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError("");
    setSuccess("");
    setLoading(true);

    // Validation
    if (!regName || !regEmail || !regPassword || !regConfirmPassword) {
      setError("Please fill in all fields");
      setLoading(false);
      return;
    }

    // Team required for employee/manager
    if ((regRole === "employee" || regRole === "manager") && !regTeam) {
      setError("Please select a team for employee or manager roles");
      setLoading(false);
      return;
    }

    if (regPassword !== regConfirmPassword) {
      setError("Passwords do not match");
      setLoading(false);
      return;
    }

    if (regPassword.length < 6) {
      setError("Password must be at least 6 characters");
      setLoading(false);
      return;
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(regEmail)) {
      setError("Please enter a valid email address");
      setLoading(false);
      return;
    }

    try {
      const data = await registerUser(
        regName,
        regEmail,
        regPassword,
        regRole,
        regTeam
      );

      if (data.message === "User registered successfully") {
        setSuccess("✓ Registration successful! Please login with your credentials.");
        // Reset form
        setRegName("");
        setRegEmail("");
        setRegPassword("");
        setRegConfirmPassword("");
        setRegRole("employee");
        setRegTeam("");
        
        // Switch to login form after 2 seconds
        setTimeout(() => {
          setIsRegister(false);
          setSuccess("");
        }, 2000);
      } else {
        setError(data.message || "Registration failed");
      }
    } catch (error) {
      console.error("Registration error full:", error);
      console.error("Registration error code:", error.code);
      console.error("Registration error message:", error.message);
      
      // Network error handling
      if (!error.response) {
        // Network or CORS error
        if (error.code === "ERR_NETWORK") {
          setError("❌ Network Error: Cannot reach backend at http://127.0.0.1:8000\n\nChecklist:\n1. Is backend running?\n2. Use: python -m uvicorn app.main:app --reload\n3. Go to: http://127.0.0.1:8000 to test\n4. Check diagnostics: /diagnostics");
        } else if (error.message.includes("timeout")) {
          setError("⏱️ Request Timeout: Backend took too long to respond.\n\nTry restarting backend:\npython -m uvicorn app.main:app --reload");
        } else if (error.message.includes("CORS")) {
          setError("🔒 CORS Error: Backend CORS not properly configured.\n\nRestart backend after latest updates.");
        } else {
          setError(`🌐 Network Error: ${error.message}\n\nPlease check:\n1. Backend is running\n2. Database is connected\n3. No firewall blocking port 8000`);
        }
      }
      // Validation error handling
      else if (error.response?.status === 422) {
        if (error.response?.data?.detail) {
          if (Array.isArray(error.response.data.detail)) {
            const fieldErrors = error.response.data.detail.map(err => `${err.loc[1]}: ${err.msg}`).join(", ");
            setError(`Validation error: ${fieldErrors}`);
          } else {
            setError(error.response.data.detail);
          }
        } else {
          setError("Email already exists");
        }
      } 
      // Other server errors
      else if (error.response?.data?.detail) {
        setError(error.response.data.detail);
      } else if (error.response?.data?.message) {
        setError(error.response.data.message);
      } else if (error.response?.status) {
        setError(`Server Error ${error.response.status}: ${error.response.statusText}`);
      } else {
        setError("Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      isRegister ? handleRegister() : handleLogin();
    }
  };

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      padding: "1rem"
    }}>
      <div style={{
        background: "white",
        padding: "3rem",
        borderRadius: "12px",
        boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
        maxWidth: "400px",
        width: "100%"
      }}>
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📍</div>
          <h1 style={{ 
            fontSize: "2rem", 
            marginBottom: "0.5rem",
            color: "#1976d2"
          }}>
            {isRegister ? "Create Account" : "Welcome"}
          </h1>
          <p style={{ color: "#999", fontSize: "0.95rem" }}>
            WFH/WFO Attendance System
          </p>
        </div>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: "1rem" }}>
            {error}
          </div>
        )}

        {success && (
          <div className="alert alert-success" style={{ marginBottom: "1rem" }}>
            {success}
          </div>
        )}

        {/* LOGIN FORM */}
        {!isRegister && (
          <>
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "600",
                color: "#333"
              }}>
                Email Address
              </label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                style={{ maxWidth: "100%" }}
              />
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <label style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "600",
                color: "#333"
              }}>
                Password
              </label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                style={{ maxWidth: "100%" }}
              />
            </div>

            <button 
              onClick={handleLogin}
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                fontSize: "1rem",
                fontWeight: "600",
                boxShadow: "0 4px 15px rgba(25, 118, 210, 0.3)",
                opacity: loading ? 0.7 : 1,
                cursor: loading ? "not-allowed" : "pointer"
              }}
            >
              {loading ? "Logging in..." : "Login"}
            </button>

            <p style={{
              textAlign: "center",
              marginTop: "1.5rem",
              fontSize: "0.9rem",
              color: "#666"
            }}>
              Don't have an account?{" "}
              <button
                onClick={() => {
                  setIsRegister(true);
                  setError("");
                  setSuccess("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#1976d2",
                  fontWeight: "600",
                  cursor: "pointer",
                  textDecoration: "underline"
                }}
              >
                Register here
              </button>
            </p>
          </>
        )}

        {/* REGISTER FORM */}
        {isRegister && (
          <>
            <div style={{ marginBottom: "1rem" }}>
              <label style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "600",
                color: "#333"
              }}>
                Full Name
              </label>
              <input
                type="text"
                placeholder="Enter your full name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                style={{ maxWidth: "100%" }}
              />
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "600",
                color: "#333"
              }}>
                Email Address
              </label>
              <input
                type="email"
                placeholder="Enter your email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                style={{ maxWidth: "100%" }}
              />
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "600",
                color: "#333"
              }}>
                Password
              </label>
              <input
                type="password"
                placeholder="Enter password (min 6 chars)"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                style={{ maxWidth: "100%" }}
              />
            </div>

            <div style={{ marginBottom: "1rem" }}>
              <label style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "600",
                color: "#333"
              }}>
                Confirm Password
              </label>
              <input
                type="password"
                placeholder="Confirm password"
                value={regConfirmPassword}
                onChange={(e) => setRegConfirmPassword(e.target.value)}
                onKeyPress={handleKeyPress}
                disabled={loading}
                style={{ maxWidth: "100%" }}
              />
            </div>

            <div style={{ marginBottom: "2rem" }}>
              <label style={{
                display: "block",
                marginBottom: "0.5rem",
                fontWeight: "600",
                color: "#333"
              }}>
                Role
              </label>
              <select
                value={regRole}
                onChange={(e) => setRegRole(e.target.value)}
                disabled={loading}
                style={{
                  maxWidth: "100%",
                  padding: "12px 15px",
                  border: "2px solid #e0e0e0",
                  borderRadius: "8px",
                  fontSize: "1rem",
                  fontFamily: "inherit",
                  cursor: "pointer"
                }}
              >
                <option value="employee">Employee</option>
                <option value="manager">Manager</option>
                <option value="leader"> Leader</option>
              </select>
            </div>

            {(regRole === "employee" || regRole === "manager") && (
              <div style={{ marginBottom: "1.5rem" }}>
                <label style={{
                  display: "block",
                  marginBottom: "0.5rem",
                  fontWeight: "600",
                  color: "#333"
                }}>
                  Team
                </label>
                <select
                  value={regTeam}
                  onChange={(e) => setRegTeam(e.target.value)}
                  disabled={loading}
                  style={{
                    maxWidth: "100%",
                    padding: "12px 15px",
                    border: "2px solid #e0e0e0",
                    borderRadius: "8px",
                    fontSize: "1rem",
                    fontFamily: "inherit",
                    cursor: "pointer"
                  }}
                >
                  <option value="">Select team</option>
                  <option value="engineering">Engineering</option>
                  <option value="software">Software</option>
                  <option value="ml">ML</option>
                  <option value="devops">DevOps</option>
                  <option value="hr">HR</option>
                </select>
              </div>
            )}

            <button 
              onClick={handleRegister}
              disabled={loading}
              style={{
                width: "100%",
                padding: "12px",
                fontSize: "1rem",
                fontWeight: "600",
                background: "linear-gradient(135deg, #28a745 0%, #20c997 100%)",
                boxShadow: "0 4px 15px rgba(40, 167, 69, 0.3)",
                opacity: loading ? 0.7 : 1,
                cursor: loading ? "not-allowed" : "pointer"
              }}
            >
              {loading ? "Creating account..." : "Register"}
            </button>

            <p style={{
              textAlign: "center",
              marginTop: "1.5rem",
              fontSize: "0.9rem",
              color: "#666"
            }}>
              Already have an account?{" "}
              <button
                onClick={() => {
                  setIsRegister(false);
                  setError("");
                  setSuccess("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  color: "#1976d2",
                  fontWeight: "600",
                  cursor: "pointer",
                  textDecoration: "underline"
                }}
              >
                Login here
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default Login;