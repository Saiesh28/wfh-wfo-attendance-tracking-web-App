// Save this as frontend/src/pages/Diagnostics.jsx
import { useState } from "react";

function Diagnostics() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const testBackendConnection = async () => {
    const newResults = [];
    setLoading(true);

    // Test 1: Simple ping to backend
    newResults.push("🔍 Test 1: Ping Backend...");
    try {
      const response = await fetch("http://127.0.0.1:8000/", {
        method: "GET",
        timeout: 5000
      });
      const data = await response.json();
      newResults.push(`✅ Backend is running: ${data.message}`);
    } catch (error) {
      newResults.push(`❌ Backend connection failed: ${error.message}`);
      newResults.push("   Make sure backend is running: python -m uvicorn app.main:app --reload");
    }

    // Test 2: Health check
    newResults.push("\n🔍 Test 2: Health Check...");
    try {
      const response = await fetch("http://127.0.0.1:8000/health");
      const data = await response.json();
      newResults.push(`✅ Health Status: ${JSON.stringify(data)}`);
    } catch (error) {
      newResults.push(`❌ Health check failed: ${error.message}`);
    }

    // Test 3: CORS preflight test
    newResults.push("\n🔍 Test 3: CORS Preflight...");
    try {
      const response = await fetch("http://127.0.0.1:8000/auth/register", {
        method: "OPTIONS",
        headers: {
          "Origin": window.location.origin,
          "Access-Control-Request-Method": "POST",
          "Access-Control-Request-Headers": "content-type"
        }
      });
      newResults.push(`✅ CORS Preflight: ${response.status} ${response.statusText}`);
    } catch (error) {
      newResults.push(`⚠️ CORS test error: ${error.message}`);
    }

    // Test 4: Test actual registration endpoint
    newResults.push("\n🔍 Test 4: Test Registration Endpoint...");
    try {
      const response = await fetch("http://127.0.0.1:8000/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: "Test User",
          email: "test@example.com",
          password: "password123",
          role: "employee"
        })
      });
      
      const data = await response.json();
      
      if (response.status === 200) {
        newResults.push(`✅ Registration endpoint works: ${JSON.stringify(data)}`);
      } else if (response.status === 422) {
        newResults.push(`⚠️ Validation error (expected if email exists): ${data.detail || JSON.stringify(data)}`);
      } else {
        newResults.push(`❌ Unexpected response: ${response.status} ${JSON.stringify(data)}`);
      }
    } catch (error) {
      newResults.push(`❌ Registration test failed: ${error.message}`);
    }

    // Test 5: Network info
    newResults.push("\n🔍 Test 5: Client Info...");
    newResults.push(`Frontend URL: ${window.location.origin}`);
    newResults.push(`Backend URL: http://127.0.0.1:8000`);
    newResults.push(`User Agent: ${navigator.userAgent}`);

    setResults(newResults);
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      padding: "2rem"
    }}>
      <div className="container">
        <h1 style={{ color: "white", marginBottom: "2rem" }}>
          🔧 Network Diagnostics
        </h1>

        <div style={{
          background: "white",
          padding: "2rem",
          borderRadius: "12px",
          boxShadow: "0 4px 20px rgba(0, 0, 0, 0.1)"
        }}>
          <button
            onClick={testBackendConnection}
            disabled={loading}
            style={{
              background: "linear-gradient(135deg, #1976d2 0%, #1565c0 100%)",
              color: "white",
              padding: "12px 24px",
              fontSize: "1rem",
              border: "none",
              borderRadius: "8px",
              cursor: loading ? "not-allowed" : "pointer",
              marginBottom: "2rem",
              fontWeight: "600"
            }}
          >
            {loading ? "Running Tests..." : "Run Diagnostics"}
          </button>

          {results.length > 0 && (
            <div style={{
              background: "#f5f5f5",
              padding: "1.5rem",
              borderRadius: "8px",
              fontFamily: "monospace",
              fontSize: "0.9rem",
              lineHeight: "1.8",
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              maxHeight: "500px",
              overflowY: "auto"
            }}>
              {results.map((result, idx) => (
                <div key={idx}>{result}</div>
              ))}
            </div>
          )}

          <div style={{ marginTop: "2rem", padding: "1rem", background: "#f0f4ff", borderRadius: "8px", borderLeft: "4px solid #1976d2" }}>
            <h3 style={{ marginTop: 0 }}>Troubleshooting Steps:</h3>
            <ol>
              <li>Ensure MySQL is running</li>
              <li>Start backend: <code>python -m uvicorn app.main:app --reload</code></li>
              <li>Backend should be at: <code>http://127.0.0.1:8000</code></li>
              <li>Check if ports are already in use: <code>netstat -ano | findstr :8000</code></li>
              <li>Click "Run Diagnostics" above to test all connections</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Diagnostics;
