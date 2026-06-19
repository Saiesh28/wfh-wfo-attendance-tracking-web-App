import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import { getStats, getEmployees, getEmployeeAttendance, getTeamAttendanceSummary, getLateArrivals, exportAttendanceCSV } from "../api/analyticsAPI";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from "recharts";

function ManagerDashboard() {

  const [stats, setStats] = useState({
    total: 0,
    wfo: 0,
    wfh: 0
  });

  const [employees, setEmployees] = useState([]);
  const [attendanceSummary, setAttendanceSummary] = useState([]);
  const [lateArrivals, setLateArrivals] = useState([]);
  const [showLateArrivals, setShowLateArrivals] = useState(false);
  const [lateArrivalsError, setLateArrivalsError] = useState(null);
  const [outliers, setOutliers] = useState([]);
  const [showOutliers, setShowOutliers] = useState(false);
  const [outliersError, setOutliersError] = useState(null);
  const [selectedEmployeeData, setSelectedEmployeeData] = useState(null);
  const [loadingEmployee, setLoadingEmployee] = useState(false);

  const [search, setSearch] = useState("");

  useEffect(() => {
    loadStats();
    loadEmployees();
    loadAttendanceSummary();
  }, []);

  const loadStats = async () => {
    try {
      const data = await getStats();
      setStats(data);
    } catch (error) {
      console.log(error);
    }
  };

  const loadEmployees = async () => {
    try {
      const data = await getEmployees();
      setEmployees(data);
    } catch (error) {
      console.log("Error loading employees:", error);
    }
  };

  const loadAttendanceSummary = async () => {
    try {
      const data = await getTeamAttendanceSummary();
      setAttendanceSummary(data);
    } catch (error) {
      console.log("Error loading attendance summary:", error);
    }
  };

  const loadLateArrivals = async () => {
    try {
      setLateArrivalsError(null);
      const data = await getLateArrivals();
      setLateArrivals(data || []);
      setShowLateArrivals(true);
    } catch (error) {
      console.log("Error loading late arrivals:", error);
      setLateArrivalsError(error.message || "Failed to load late arrivals");
      setLateArrivals([]);
      setShowLateArrivals(true);
    }
  };

  const loadOutliers = async () => {
    try {
      setOutliersError(null);
      const response = await fetch("http://127.0.0.1:8000/manager/outliers", {
        headers: {
          "Authorization": `Bearer ${localStorage.getItem("token")}`
        }
      });
      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }
      const data = await response.json();
      setOutliers(data || []);
      setShowOutliers(true);
    } catch (error) {
      console.log("Error loading outliers:", error);
      setOutliersError(error.message || "Failed to load outliers");
      setOutliers([]);
      setShowOutliers(true);
    }
  };

  const handleExportCSV = async () => {
    try {
      await exportAttendanceCSV();
    } catch (error) {
      console.error("Failed to export CSV:", error);
      alert("Failed to export CSV. Please try again.");
    }
  };

  const chartData = [
    {
      name: "WFO",
      value: stats.wfo
    },
    {
      name: "WFH",
      value: stats.wfh
    }
  ];

  const COLORS = ['#1976d2', '#28a745'];

  // Attendance summary is already deduped from backend, use directly
  const barChartData = attendanceSummary;

  const filteredEmployees =
    employees.filter((emp) =>
      emp.name
        .toLowerCase()
        .includes(search.toLowerCase())
    );

  const viewEmployee = async (id) => {
    setLoadingEmployee(true);
    try {
      const data = await getEmployeeAttendance(id);
      setSelectedEmployeeData(data);
    } catch (error) {
      console.error("Error fetching employee attendance", error);
      setSelectedEmployeeData(null);
    } finally {
      setLoadingEmployee(false);
    }
  };

  return (
    <div style={{ background: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)", minHeight: "100vh" }}>
      <Navbar />

      <div className="container">
        <h1 style={{ color: "#fff" }}>👨‍💼 Manager Dashboard</h1>

        {/* Analytics Cards */}
        <div className="analytics-cards">
          <div className="card-small">
            <h3 style={{ color: "#1976d2" }}>Total Employees</h3>
            <p style={{ fontSize: "2.5rem", color: "#1976d2" }}>
              {stats.total}
            </p>
          </div>

          <div className="card-small">
            <h3 style={{ color: "#28a745" }}>WFO</h3>
            <p style={{ fontSize: "2.5rem", color: "#28a745" }}>
              {stats.wfo}
            </p>
          </div>

          <div className="card-small">
            <h3 style={{ color: "#ffc107" }}>WFH</h3>
            <p style={{ fontSize: "2.5rem", color: "#ffc107" }}>
              {stats.wfh}
            </p>
          </div>
        </div>

        {/* pie Chart */}
        <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: "2rem" }}>
          <div className="card">
            <h2>📊 Work Mode Distribution</h2>
            {chartData[0].value || chartData[1].value ? (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${value}`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ textAlign: "center", padding: "2rem", color: "#999" }}>No data available</p>
            )}
          </div>

          <div className="card">
            <h2>👨‍💼 Team Employee Attendance Days</h2>
            {barChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={barChartData.map((emp) => ({
                    name: emp.name.split(" ")[0],
                    WFO: emp.wfo_days,
                    WFH: emp.wfh_days,
                    fullName: emp.name
                  }))}
                  margin={{ top: 20, right: 30, left: 0, bottom: 60 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="name" 
                    angle={-45}
                    textAnchor="end"
                    height={80}
                    fontSize={12}
                  />
                  <YAxis 
                    label={{ value: 'Days', angle: -90, position: 'insideLeft' }}
                    allowDecimals={false}
                    domain={[0, 'dataMax + 1']}
                  />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload?.[0]) {
                        const data = payload[0].payload;
                        return (
                          <div style={{
                            background: "#fff",
                            border: "1px solid #ccc",
                            borderRadius: "4px",
                            padding: "8px"
                          }}>
                            <p style={{ margin: 0, fontWeight: "600" }}>{data.fullName}</p>
                            <p style={{ margin: "4px 0", color: "#28a745" }}>
                              WFO: {data.WFO} days
                            </p>
                            <p style={{ margin: "4px 0", color: "#ffc107" }}>
                              WFH: {data.WFH} days
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Legend />
                  <Bar dataKey="WFO" fill="#28a745" radius={[8, 8, 0, 0]} />
                  <Bar dataKey="WFH" fill="#ffc107" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ textAlign: "center", padding: "2rem", color: "#999" }}>No attendance data available</p>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid" style={{ marginBottom: "2rem" }}>
          <div className="card">
            <h2>⚡ Quick Actions</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <input
                type="text"
                placeholder="🔍 Search employee..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ maxWidth: "100%" }}
              />

              <button
                onClick={handleExportCSV}
                style={{
                  background: "linear-gradient(135deg, #6c757d 0%, #5a6268 100%)"
                }}
              >
                📥 Export CSV
              </button>

              <button
                onClick={loadLateArrivals}
                style={{
                  background: "linear-gradient(135deg, #ffc107 0%, #ff9800 100%)"
                }}
              >
                ⏰ Check Late Arrivals
              </button>

              <button
                onClick={loadOutliers}
                style={{
                  background: "linear-gradient(135deg, #dc3545 0%, #c82333 100%)"
                }}
              >
                🚩 Check Outliers
              </button>
            </div>
          </div>
        </div>

        {/* LATE ARRIVALS ERROR */}
        {lateArrivalsError && (
          <div className="card" style={{ marginTop: "2rem", marginBottom: "2rem", background: "#f8d7da", border: "1px solid #f5c6cb" }}>
            <h3 style={{ color: "#721c24", marginTop: 0 }}>⚠️ Error</h3>
            <p style={{ color: "#721c24", margin: "0.5rem 0" }}>
              {lateArrivalsError}
            </p>
          </div>
        )}

        {/* LATE ARRIVALS ALERT */}
        {showLateArrivals && (lateArrivals.length > 0 ? (
          <div className="card outlier-alert" style={{ marginTop: "2rem", marginBottom: "2rem" }}>
            <h2 style={{ color: "#ff9800" }}>⏰ Late Arrivals Alert</h2>
            <p style={{ color: "#666", marginBottom: "1rem" }}>
              The following employees have <strong>3 or more late arrivals this week</strong>:
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
              {lateArrivals.map((employee) => (
                <div 
                  key={employee.id}
                  className="outlier-card"
                  style={{ borderLeft: "4px solid #ff9800" }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "0.5rem" }}>
                    <h3 style={{ margin: 0, color: "#ff9800" }}>{employee.name}</h3>
                    <span style={{ 
                      background: "#ff9800", 
                      color: "#fff", 
                      padding: "0.25rem 0.75rem", 
                      borderRadius: "20px",
                      fontSize: "0.85rem",
                      fontWeight: "600"
                    }}>
                      {employee.late_count_this_week} late
                    </span>
                  </div>
                  <p style={{ margin: "0.5rem 0", color: "#666", fontSize: "0.9rem" }}>
                    <strong>Email:</strong> {employee.email}
                  </p>
                  <p style={{ margin: "0.5rem 0", color: "#666", fontSize: "0.9rem" }}>
                    <strong>Status:</strong> {employee.latest_status}
                  </p>
                  <p style={{ margin: "0.5rem 0", color: "#666", fontSize: "0.9rem" }}>
                    <strong>Latest Punctuality:</strong> {employee.latest_punctuality ? (
                      <span className={employee.latest_punctuality === 'on-time' ? 'badge badge-success' : 'badge badge-warning'}>
                        {employee.latest_punctuality === 'on-time' ? '✓ On-time' : '⚠ Late'}
                      </span>
                    ) : "N/A"}
                  </p>
                  <p style={{ 
                    marginTop: "1rem", 
                    padding: "0.75rem",
                    background: "#fff3cd",
                    borderRadius: "4px",
                    color: "#856404",
                    fontSize: "0.85rem",
                    fontWeight: "500"
                  }}>
                    ⏰ {employee.flag_reason}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card" style={{ marginTop: "2rem", marginBottom: "2rem", background: "#d4edda", border: "1px solid #c3e6cb" }}>
            <h3 style={{ color: "#155724", marginTop: 0 }}>✓ Good News!</h3>
            <p style={{ color: "#155724", margin: "0.5rem 0" }}>
              No employees with 3 or more late arrivals this week. Great team attendance!
            </p>
          </div>
        ))}

        {/* OUTLIERS ERROR */}
        {outliersError && (
          <div className="card" style={{ marginTop: "2rem", marginBottom: "2rem", background: "#f8d7da", border: "1px solid #f5c6cb" }}>
            <h3 style={{ color: "#721c24", marginTop: 0 }}>⚠️ Error</h3>
            <p style={{ color: "#721c24", margin: "0.5rem 0" }}>
              {outliersError}
            </p>
          </div>
        )}

        {/* RED FLAGS - Outlier Employees */}
        {showOutliers && (outliers.length > 0 ? (
          <div className="card outlier-alert" style={{ marginTop: "2rem" }}>
            <h2 style={{ color: "#dc3545" }}>🚩 Outlier Alert</h2>
            <p style={{ color: "#666", marginBottom: "1rem" }}>
              The following employees have taken {3} or more consecutive WFH days:
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: "1rem" }}>
              {outliers.map((outlier) => (
                <div 
                  key={outlier.id}
                  className="outlier-card"
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "start", marginBottom: "0.5rem" }}>
                    <h3 style={{ margin: 0, color: "#dc3545" }}>{outlier.name}</h3>
                    <span style={{ 
                      background: "#dc3545", 
                      color: "#fff", 
                      padding: "0.25rem 0.75rem", 
                      borderRadius: "20px",
                      fontSize: "0.85rem",
                      fontWeight: "600"
                    }}>
                      {outlier.consecutive_wfh_days} days
                    </span>
                  </div>
                  <p style={{ margin: "0.5rem 0", color: "#666", fontSize: "0.9rem" }}>
                    <strong>Email:</strong> {outlier.email}
                  </p>
                  <p style={{ margin: "0.5rem 0", color: "#666", fontSize: "0.9rem" }}>
                    <strong>Last WFH:</strong> {outlier.last_wfh_date}
                  </p>
                  <p style={{ margin: "0.5rem 0", color: "#666", fontSize: "0.9rem" }}>
                    <strong>Current Status:</strong> {outlier.latest_status}
                  </p>
                  <p style={{ 
                    marginTop: "1rem", 
                    padding: "0.75rem",
                    background: "#fff3cd",
                    borderRadius: "4px",
                    color: "#856404",
                    fontSize: "0.85rem",
                    fontWeight: "500"
                  }}>
                    ⚠️ {outlier.flag_reason}
                  </p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="card success-status" style={{ marginTop: "2rem", marginBottom:"2rem" }}>
            <h2 style={{ color: "#28a745" }}>✅ Attendance Status</h2>
            <p>
              ✓ No employee outliers present - All employees are maintaining healthy work patterns
            </p>
          </div>
        ))}

        {/* Employee Table */}
        <div className="card">
          <h2>👥 Employees</h2>
          {filteredEmployees.length > 0 ? (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Team</th>
                  <th>Status</th>
                  <th>Check In Time</th>
                  <th>Punctuality</th>
                  <th>Outlier</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((emp) => (
                  <tr key={emp.id}>
                    <td style={{ fontWeight: "600" }}>{emp.name}</td>
                    <td>{emp.team || "-"}</td>
                    <td>
                      <span className={`badge badge-${emp.status?.toLowerCase() || 'wfo'}`}>
                        {emp.status}
                      </span>
                    </td>
                    <td>{emp.checkIn}</td>
                    <td>
                      {emp.latest_punctuality ? (
                        <span className={`badge ${emp.latest_punctuality === 'on-time' ? 'badge-success' : 'badge-warning'}`}>
                          {emp.latest_punctuality === 'on-time' ? '✓ On-time' : '⚠ Late'}
                        </span>
                      ) : (
                        "--"
                      )}
                    </td>
                    <td>
                      {emp.is_outlier ? (
                        <span style={{ color: "#dc3545", fontWeight: "600" }}>🚩</span>
                      ) : (
                        <span style={{ color: "#28a745" }}>✓</span>
                      )}
                    </td>
                    <td>
                      <button onClick={() => viewEmployee(emp.id)} style={{ padding: "0.35rem 0.6rem" }}>
                        {loadingEmployee ? "Loading..." : "View"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p style={{ textAlign: "center", color: "#999", padding: "2rem" }}>
              No employees found matching "{search}"
            </p>
          )}
        </div>
        {/* Selected Employee Details */}
        {selectedEmployeeData && (
          <div className="card employee-details" style={{ marginTop: "1rem" }}>
            <h3>📋 Attendance for {selectedEmployeeData.user.name} ({selectedEmployeeData.user.team})</h3>
            <p><strong>Total Days:</strong> {selectedEmployeeData.summary.total_days}</p>
            <p><strong>WFO:</strong> {selectedEmployeeData.summary.WFO} &nbsp; <strong>WFH:</strong> {selectedEmployeeData.summary.WFH}</p>
            <h4 style={{ marginTop: "1.5rem", marginBottom: "1rem" }}>📊 Last 7 days</h4>
            <table>
              <thead>
                <tr><th>Date</th><th>WFO</th><th>WFH</th></tr>
              </thead>
              <tbody>
                {selectedEmployeeData.summary.last_7.map((d) => (
                  <tr key={d.date}><td>{d.date}</td><td>{d.WFO}</td><td>{d.WFH}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default ManagerDashboard;