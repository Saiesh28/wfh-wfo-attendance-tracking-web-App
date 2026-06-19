import { useState, useEffect } from "react";
import Navbar from "../components/Navbar";
import {
  getTeamComparison,
  getTeamAttendanceRate,
  getTeamModeDistribution,
  getTeamEmployeeCount
} from "../api/analyticsAPI";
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
  CartesianGrid,
  LineChart,
  Line,
  ScatterChart,
  Scatter
} from "recharts";
import "../styles/LeadershipDashboard.css";

function LeadershipDashboard() {
  const [teamComparison, setTeamComparison] = useState([]);
  const [attendanceRate, setAttendanceRate] = useState([]);
  const [modeDistribution, setModeDistribution] = useState([]);
  const [employeeCount, setEmployeeCount] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const COLORS = [
    "#3b82f6",
    "#ef4444",
    "#10b981",
    "#f59e0b",
    "#8b5cf6",
    "#ec4899",
    "#14b8a6",
    "#f97316"
  ];

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      setLoading(true);
      setError(null);
      const [comparison, attendance, distribution, employees] = await Promise.all([
        getTeamComparison(),
        getTeamAttendanceRate(),
        getTeamModeDistribution(),
        getTeamEmployeeCount()
      ]);

      setTeamComparison(comparison);
      setAttendanceRate(attendance);
      setModeDistribution(distribution);
      setEmployeeCount(employees);
    } catch (err) {
      console.error("Error loading leadership data:", err);
      setError("Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="leadership-dashboard">
        <Navbar />
        <div className="loading">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="leadership-dashboard">
      <Navbar />
      
      <div className="main-content">
        <div className="dashboard-header">
          <h1 style={{color:"blue"}}>Leadership Dashboard - Team Analytics</h1>
          <p>Comprehensive team performance metrics and comparisons</p>
        </div>

        {error && <div className="error-alert">{error}</div>}

        <div className="charts-grid">
          {/* Team WFO vs WFH Comparison - Bar Chart */}
          <div className="chart-container">
            <h2>Team WFO vs WFH Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={modeDistribution}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="team" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="WFO" fill="#3b82f6" />
                <Bar dataKey="WFH" fill="#ef4444" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Team Attendance Rate - Bar Chart */}
          <div className="chart-container">
            <h2>Team Attendance Rate (%)</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={attendanceRate}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="team" />
                <YAxis domain={[0, 100]} />
                <Tooltip formatter={(value) => `${value}%`} />
                <Legend />
                <Bar dataKey="attendance_rate" fill="#10b981" name="Attendance Rate (%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Team Employee Count - Bar Chart */}
          <div className="chart-container">
            <h2>Employee Count by Team</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={employeeCount}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="team" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="employees" fill="#f59e0b" name="Employees" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* WFO Percentage Distribution - Pie Chart */}
          <div className="chart-container">
            <h2>WFO Percentage by Team</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={teamComparison}
                  dataKey="wfo_percentage"
                  nameKey="team"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {teamComparison.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => `${value}%`} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Total Records by Team - Pie Chart */}
          <div className="chart-container">
            <h2>Total Records Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={teamComparison}
                  dataKey="total"
                  nameKey="team"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {teamComparison.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Team Members Distribution - Pie Chart */}
          <div className="chart-container">
            <h2>Team Members Distribution</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={teamComparison}
                  dataKey="members"
                  nameKey="team"
                  cx="50%"
                  cy="50%"
                  outerRadius={100}
                  label
                >
                  {teamComparison.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Summary Stats Table */}
        <div className="summary-section">
          <h2>Team Summary Statistics</h2>
          <table className="summary-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Members</th>
                <th>Total Records</th>
                <th>WFO</th>
                <th>WFH</th>
                <th>WFO %</th>
                <th>Attendance (%)</th>
              </tr>
            </thead>
            <tbody>
              {teamComparison.map((team, index) => {
                const attendance = attendanceRate.find(a => a.team === team.team);
                return (
                  <tr key={index}>
                    <td className="team-name"><strong>{team.team}</strong></td>
                    <td>{team.members}</td>
                    <td>{team.total}</td>
                    <td className="wfo-cell">{team.wfo}</td>
                    <td className="wfh-cell">{team.wfh}</td>
                    <td>{team.wfo_percentage}%</td>
                    <td className="attendance-cell">
                      {attendance ? `${attendance.attendance_rate}%` : "N/A"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Overall Insights */}
        <div className="insights-section">
          <h2>Key Insights</h2>
          <div className="insights-grid">
            <div className="insight-card">
              <h3>Total Teams</h3>
              <p className="big-number">{teamComparison.length}</p>
            </div>
            <div className="insight-card">
              <h3>Total Employees</h3>
              <p className="big-number">
                {teamComparison.reduce((sum, t) => sum + t.members, 0)}
              </p>
            </div>
            <div className="insight-card">
              <h3>Overall Attendance Records</h3>
              <p className="big-number">
                {teamComparison.reduce((sum, t) => sum + t.total, 0)}
              </p>
            </div>
            <div className="insight-card">
              <h3>Average WFO %</h3>
              <p className="big-number">
                {teamComparison.length > 0
                  ? (
                      teamComparison.reduce((sum, t) => sum + t.wfo_percentage, 0) /
                      teamComparison.length
                    ).toFixed(2)
                  : 0}
                %
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LeadershipDashboard;
