import { useState, useEffect, useRef } from "react";
import Navbar from "../components/Navbar";
import AttendanceChart from "../components/AttendanceChart";
import { trackLocation, getHistory } from "../api/attendanceAPI";

function EmployeeDashboard() {

  const [attendance, setAttendance] = useState({
    status: "--",
    checkIn: "--",
    checkOut: "--",
    hours: "--"
  });

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [distance, setDistance] = useState("--");
  const [lastLocation, setLastLocation] = useState(null);
  const [error, setError] = useState(null);
  const [apiResponse, setApiResponse] = useState(null);
  const lastApiCallRef = useRef(-Infinity);
  const isApiCallInProgressRef = useRef(false);
  const watchIdRef = useRef(null);
  const intervalIdRef = useRef(null);

  useEffect(() => {
    console.log("EmployeeDashboard mounted - starting location tracking");
    
    // Reset refs on mount to ensure fresh API calls
    lastApiCallRef.current = -Infinity;
    isApiCallInProgressRef.current = false;
    
    loadHistory();
    startLocationTracking();

    // Handle visibility change to reinitialize when tab becomes visible
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        console.log("Page became visible - reinitializing tracking");
        lastApiCallRef.current = -Infinity;
        isApiCallInProgressRef.current = false;
        setLoading(true);
        setAttendance({
          status: "--",
          checkIn: "--",
          checkOut: "--",
          hours: "--"
        });
        loadHistory();
        startLocationTracking();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      if (intervalIdRef.current !== null) {
        clearInterval(intervalIdRef.current);
        intervalIdRef.current = null;
      }
    };
  }, []);

  const loadHistory = async () => {
    try {
      const data = await getHistory();
      setHistory(data || []);
    } catch (error) {
      console.error(error);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371000; // Earth's radius in meters
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  const startLocationTracking = () => {
    setLoading(true);
    
    // Function to update tracking with debouncing
    const updateTracking = async (latitude, longitude) => {
      // Prevent concurrent API calls
      if (isApiCallInProgressRef.current) {
        console.log("API call already in progress, skipping...");
        return;
      }
      
      // Debounce: Only allow one call per 1 second
      const now = Date.now();
      if (now - lastApiCallRef.current < 1000) {
        console.log("API call debounced, too soon since last call (<1s)");
        return;
      }

      isApiCallInProgressRef.current = true;
      lastApiCallRef.current = now;

      try {
        console.log("Calling trackLocation with:", { latitude, longitude });

        const data = await trackLocation(latitude, longitude);
        console.log("===== TRACK RESPONSE =====");
        console.log("Full response:", data);
        console.log("Response keys:", Object.keys(data));
        console.log("check_in:", data.check_in);
        console.log("check_out:", data.check_out);
        console.log("working_hours:", data.working_hours);
        console.log("work_mode:", data.work_mode);
        console.log("========================");
        setApiResponse(data);
        setError(null);
        
        // Format check-in time
        const checkInTime = data.check_in 
          ? new Date(data.check_in).toLocaleTimeString() 
          : "--";
        
        // Format check-out time
        const checkOutTime = data.check_out 
          ? new Date(data.check_out).toLocaleTimeString() 
          : "--";

        console.log("Setting attendance state:");
        console.log("status:", data.work_mode || "--");
        console.log("checkIn:", checkInTime);
        console.log("checkOut:", checkOutTime);
        console.log("hours:", data.working_hours || "--");

        setAttendance({
          status: data.work_mode || "--",
          checkIn: checkInTime,
          checkOut: checkOutTime,
          hours: data.working_hours || "--"
        });

        setLoading(false);
      } catch (error) {
        console.error("Tracking error:", error);
        console.error("Error response:", error.response?.data);
        console.error("Error status:", error.response?.status);
        console.error("Error message:", error.message);
        
        setError({
          message: error.message,
          status: error.response?.status,
          data: error.response?.data
        });
        setLoading(false);
      } finally {
        isApiCallInProgressRef.current = false;
      }
    };
    
    // Try to get current position immediately
    if (navigator.geolocation) {
      console.log("Geolocation available - requesting current position");
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          console.log("Got current position:", position.coords);
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;

          // Store location for interval polling
          setLastLocation({ latitude, longitude });

          // Calculate distance from office
          const officeLatitude = 17.456643;
          const officeLongitude = 78.423505;
          const dist = calculateDistance(latitude, longitude, officeLatitude, officeLongitude);
          setDistance(dist.toFixed(2));
          console.log("Distance from office:", dist.toFixed(2), "meters");

          // Update tracking
          await updateTracking(latitude, longitude);
        },
        (error) => {
          console.error("Location error:", error.message);
          console.error("Location error code:", error.code);
          setLoading(false);
          
          if (error.code === 1) {
            console.log("Permission denied - requesting permission...");
          }
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    } else {
      console.error("Geolocation not supported");
      setLoading(false);
    }

    // Also set up watch position for continuous tracking
    if (navigator.geolocation) {
      const id = navigator.geolocation.watchPosition(
        async (position) => {
          const latitude = position.coords.latitude;
          const longitude = position.coords.longitude;

          // Store location for interval polling
          setLastLocation({ latitude, longitude });

          // Calculate distance from office
          const officeLatitude = 17.456643;
          const officeLongitude = 78.423505;
          const dist = calculateDistance(latitude, longitude, officeLatitude, officeLongitude);
          setDistance(dist.toFixed(2));

          // Update tracking - but with debouncing
          await updateTracking(latitude, longitude);
        },
        (error) => {
          console.error("Watch position error:", error.message);
          setLoading(false);
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 5000
        }
      );

      watchIdRef.current = id;
    }

    // Add interval-based polling every 5 seconds to update duration
    // even if position hasn't changed (but with debouncing to prevent duplicates)
    const pollInterval = setInterval(async () => {
      if (lastLocation) {
        const { latitude, longitude } = lastLocation;
        
        console.log("Interval polling with location:", latitude, longitude);
        
        // Calculate distance from office
        const officeLatitude = 17.456643;
        const officeLongitude = 78.423505;
        const dist = calculateDistance(latitude, longitude, officeLatitude, officeLongitude);
        setDistance(dist.toFixed(2));

        // Update tracking without changing location
        await updateTracking(latitude, longitude);
      } else {
        console.log("Waiting for location...");
      }
    }, 5000);

    intervalIdRef.current = pollInterval;
  };

  return (
    <div style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", minHeight: "100vh" }}>
      <Navbar />

      <div className="container">
        
        <h1 style={{color: "white"}}>👔 Employee Dashboard</h1>

        {/* Error Alert */}
        {error && (
          <div style={{
            background: "#fff3cd",
            border: "1px solid #ffc107",
            color: "#856404",
            padding: "1rem",
            borderRadius: "4px",
            marginBottom: "1rem"
          }}>
            <strong>⚠️ Error:</strong> {error.message}
            {error.status && <div>Status: {error.status}</div>}
            {error.data && <div>Details: {JSON.stringify(error.data)}</div>}
          </div>
        )}

        {/* Stats Cards */}
        <div className="grid-3" style={{ marginBottom: "2rem" }}>
          <div className="card-small">
            <h3 style={{ color: "#1976d2", marginBottom: "0.5rem" }}>Work Mode</h3>
            <p style={{ 
              fontSize: "1.5rem", 
              fontWeight: "700", 
              color: attendance.status === "WFO" ? "#28a745" : attendance.status === "WFH" ? "#ff9800" : "#999" 
            }}>
              {loading ? "📍 Fetching..." : attendance.status}
            </p>
          </div>
          <div className="card-small">
            <h3 style={{ color: "#1976d2", marginBottom: "0.5rem" }}>Check In</h3>
            <p style={{ fontSize: "1rem", fontWeight: "700", color: "#333" }}>
              {loading ? "⏳ Loading..." : attendance.checkIn}
            </p>
          </div>
          <div className="card-small">
            <h3 style={{ color: "#1976d2", marginBottom: "0.5rem" }}>Duration</h3>
            <p style={{ fontSize: "1.3rem", fontWeight: "700", color: "#333" }}>
              {loading ? "⏳ Loading..." : attendance.hours}
            </p>
          </div>
        </div>

        {/* Status Info Card */}
        <div className="card">
          <h2>📍 Automatic Attendance Tracking</h2>
          <div style={{
            background: "#f0f4ff",
            borderLeft: "4px solid #1976d2",
            padding: "1.5rem",
            borderRadius: "4px",
            marginBottom: "1.5rem"
          }}>
            <p style={{ fontSize: "0.95rem", color: "#666", margin: "0.5rem 0" }}>
              ✓ <strong>Real-time Location Tracking Active within 10m from office radius</strong>
            </p>
            <p style={{ fontSize: "0.85rem", color: "#666", margin: "0.8rem 0" }}>
              📍 Distance from Office: <strong>{distance} meters</strong>
            </p>
            
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "1rem"
          }}>
            <div className="card-small">
              <p style={{ fontSize: "0.85rem", color: "#666", marginBottom: "0.5rem" }}>Check Out Time</p>
              <p style={{ fontSize: "1rem", fontWeight: "700", color: "#1976d2" }}>
                {attendance.checkOut}
              </p>
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="card" style={{ marginTop: "2rem" }}>
          <h2>Attendance Statistics</h2>
          <AttendanceChart records={history} />
        </div>

        

      </div>
    </div>
  );
}

export default EmployeeDashboard;