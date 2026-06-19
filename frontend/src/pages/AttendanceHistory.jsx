import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { getHistory } from "../api/attendanceAPI";

function AttendanceHistory() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await getHistory();
      setHistory(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const calculateTotalHours = () => {
    // Only count records with actual working hours
    return history.reduce((total, item) => {
      if (item.working_hours) {
        const parts = item.working_hours.split(':');
        const hours = parseInt(parts[0]) || 0;
        const minutes = parseInt(parts[1]) || 0;
        const seconds = parseInt(parts[2]) || 0;
        const totalSeconds = hours * 3600 + minutes * 60 + seconds;
        return total + totalSeconds;
      }
      return total;
    }, 0);
  };

  const getTotalDays = () => {
    // Count unique dates (one record per day)
    const uniqueDates = new Set(history.map(item => item.date));
    return uniqueDates.size;
  };

  const getAbsentDays = () => {
    // Count unique dates where user didn't check in (or has no working_hours)
    const uniqueDates = new Set();
    history.forEach(item => {
      if (!item.check_in) {
        uniqueDates.add(item.date);
      }
    });
    return uniqueDates.size;
  };

  const getPresentDays = () => {
    // Count unique dates where user checked in
    const uniqueDates = new Set();
    history.forEach(item => {
      if (item.check_in) {
        uniqueDates.add(item.date);
      }
    });
    return uniqueDates.size;
  };

  const formatTotalHours = () => {
    const totalSeconds = calculateTotalHours();
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  };

  return (
    <div style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", minHeight: "100vh" }}>
      <Navbar />

      <div className="container">
        <h1 style={{color: "white"}}>📋 Attendance History</h1>

        {/* Summary Cards */}
        <div className="grid-3" style={{ marginBottom: "2rem" }}>
          <div className="card-small">
            <h3 style={{ color: "#1976d2" }}>Total Days</h3>
            <p style={{ fontSize: "2.5rem", fontWeight: "700", color: "#333", marginTop: "0.5rem" }}>
              {getTotalDays()}
            </p>
          </div>

          <div className="card-small">
            <h3 style={{ color: "#28a745" }}>Present Days</h3>
            <p style={{ fontSize: "2.5rem", fontWeight: "700", color: "#28a745", marginTop: "0.5rem" }}>
              {getPresentDays()}
            </p>
          </div>

          <div className="card-small">
            <h3 style={{ color: "#dc3545" }}>Absent Days</h3>
            <p style={{ fontSize: "2.5rem", fontWeight: "700", color: "#dc3545", marginTop: "0.5rem" }}>
              {getAbsentDays()}
            </p>
          </div>
        </div>

        {/* Total Hours */}
        <div className="card" style={{ marginBottom: "2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2>Total Working Hours</h2>
              <p style={{ color: "#666" }}>Summary of all working hours</p>
            </div>
            <p style={{ fontSize: "3rem", fontWeight: "700", color: "#1976d2" }}>
              {formatTotalHours()} hrs
            </p>
          </div>
        </div>

        {/* History Table */}
        <div className="card">
          <h2>📅 Detailed History</h2>
          {loading ? (
            <p style={{ textAlign: "center", padding: "2rem", color: "#999" }}>Loading...</p>
          ) : history.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Working Hours</th>
                  <th>Punctuality</th>
                </tr>
              </thead>
              <tbody>
                {
                  // Group by date and show only one record per day
                  Array.from(
                    history.reduce((map, item) => {
                      const date = item.date;
                      if (!map.has(date)) {
                        map.set(date, item);
                      } else {
                        // Keep the record with most complete information
                        const existing = map.get(date);
                        if (item.check_out && !existing.check_out) {
                          map.set(date, item);
                        } else if (item.working_hours && !existing.working_hours) {
                          map.set(date, item);
                        }
                      }
                      return map;
                    }, new Map()).values()
                  ).map((item) => (
                    <tr key={`${item.date}-${item.id}`}>
                      <td>
                        <strong>{new Date(item.date).toLocaleDateString()}</strong>
                      </td>
                      <td>
                        <span className={`badge badge-${item.status?.toLowerCase() || 'wfo'}`}>
                          {item.status || "N/A"}
                        </span>
                      </td>
                      <td>
                        {item.check_in ? new Date(item.check_in).toLocaleTimeString() : "--"}
                      </td>
                      <td>
                        {item.check_out ? new Date(item.check_out).toLocaleTimeString() : "--"}
                      </td>
                      <td>
                        <strong>{item.working_hours ? `${item.working_hours}` : "--"}</strong>
                      </td>
                      <td>
                        {item.punctuality ? (
                          <span className={`badge ${item.punctuality === 'on-time' ? 'badge-success' : 'badge-warning'}`}>
                            {item.punctuality === 'on-time' ? '✓ On-time' : '⚠ Late'}
                          </span>
                        ) : (
                          "--"
                        )}
                      </td>
                    </tr>
                  ))
                }
              </tbody>
            </table>
          ) : (
            <p style={{ textAlign: "center", color: "#999", padding: "2rem" }}>
              No attendance records found
            </p>
          )}
        </div>

        {/* Export Button */}
        {history.length > 0 && (
          <div style={{ marginTop: "2rem", textAlign: "center" }}>
            <button
              onClick={() => {
                // Deduplicate by date
                const dedupedHistory = Array.from(
                  history.reduce((map, item) => {
                    const date = item.date;
                    if (!map.has(date)) {
                      map.set(date, item);
                    } else {
                      const existing = map.get(date);
                      if (item.check_out && !existing.check_out) {
                        map.set(date, item);
                      } else if (item.working_hours && !existing.working_hours) {
                        map.set(date, item);
                      }
                    }
                    return map;
                  }, new Map()).values()
                );
                
                const csv = "Date,Status,Check In,Check Out,Working Hours,Punctuality\n" + 
                  dedupedHistory.map(item => 
                    `${item.date},${item.status},${item.check_in || '--'},${item.check_out || '--'},${item.working_hours || '--'},${item.punctuality || '--'}`
                  ).join('\n');
                const element = document.createElement("a");
                element.setAttribute("href", "data:text/plain;charset=utf-8," + encodeURIComponent(csv));
                element.setAttribute("download", "attendance_history.csv");
                element.click();
              }}
              style={{
                background: "linear-gradient(135deg, #6c757d 0%, #5a6268 100%)"
              }}
            >
              📥 Download as CSV
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default AttendanceHistory;