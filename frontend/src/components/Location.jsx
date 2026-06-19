import { useState } from "react";

function Location() {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const getLocation = () => {
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude.toFixed(6),
          longitude: position.coords.longitude.toFixed(6),
          accuracy: position.coords.accuracy.toFixed(2)
        });
        setLoading(false);
      },
      (error) => {
        setError(error.message);
        setLoading(false);
      }
    );
  };

  return (
    <div style={{
      background: "white",
      borderRadius: "12px",
      padding: "2rem",
      margin: "1rem 0"
    }}>
      <button 
        onClick={getLocation}
        disabled={loading}
        style={{
          background: "linear-gradient(135deg, #17a2b8 0%, #117a8b 100%)",
          width: "100%"
        }}
      >
        {loading ? "Getting Location..." : "📍 Get Current Location"}
      </button>

      {error && (
        <div className="alert alert-error" style={{ marginTop: "1rem" }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {location && (
        <div style={{ marginTop: "1.5rem" }}>
          <div className="card-small" style={{ marginBottom: "1rem" }}>
            <p style={{ fontSize: "0.9rem", color: "#666", marginBottom: "0.5rem" }}>Latitude</p>
            <p style={{ fontSize: "1.3rem", fontWeight: "700", color: "#1976d2" }}>
              {location.latitude}
            </p>
          </div>

          <div className="card-small" style={{ marginBottom: "1rem" }}>
            <p style={{ fontSize: "0.9rem", color: "#666", marginBottom: "0.5rem" }}>Longitude</p>
            <p style={{ fontSize: "1.3rem", fontWeight: "700", color: "#1976d2" }}>
              {location.longitude}
            </p>
          </div>

          <div className="card-small">
            <p style={{ fontSize: "0.9rem", color: "#666", marginBottom: "0.5rem" }}>Accuracy</p>
            <p style={{ fontSize: "1rem", color: "#28a745", fontWeight: "600" }}>
              ±{location.accuracy} meters
            </p>
          </div>

          <div style={{
            background: "#f0f4ff",
            borderLeft: "4px solid #1976d2",
            padding: "1rem",
            borderRadius: "4px",
            marginTop: "1rem"
          }}>
            <p style={{ fontSize: "0.85rem", color: "#666", margin: 0 }}>
              <strong>Map Link:</strong><br/>
              <a 
                href={`https://www.google.com/maps/?q=${location.latitude},${location.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: "#1976d2", textDecoration: "none", fontWeight: "500" }}
              >
                View on Google Maps →
              </a>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Location;