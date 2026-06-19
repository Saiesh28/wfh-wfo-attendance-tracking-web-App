import { useState, useMemo } from "react";
import { PieChart, Pie, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, Cell, ResponsiveContainer } from "recharts";

function AttendanceChart({ records = [] }) {
  const COLORS = ["#1976d2", "#28a745"];

  // Deduplicate records by date: pick the most complete record per day
  const dedupedRecords = useMemo(() => {
    const map = records.reduce((m, item) => {
      const date = item.date;
      if (!date) return m;
      if (!m.has(date)) {
        m.set(date, item);
      } else {
        const existing = m.get(date);
        if (item.check_out && !existing.check_out) {
          m.set(date, item);
        } else if (item.working_hours && !existing.working_hours) {
          m.set(date, item);
        }
      }
      return m;
    }, new Map());

    return Array.from(map.values());
  }, [records]);

  // Calculate pie chart data (overall distribution of WFO vs WFH) using one record per day
  const pieChartData = useMemo(() => {
    const distribution = { WFO: 0, WFH: 0 };

    dedupedRecords.forEach((record) => {
      if (record.status === "WFO") distribution.WFO++;
      else if (record.status === "WFH") distribution.WFH++;
    });

    return [
      { name: "WFO", value: distribution.WFO },
      { name: "WFH", value: distribution.WFH }
    ].filter((item) => item.value > 0);
  }, [dedupedRecords]);

  // Calculate bar chart data (daily trend for last 7 days) using deduped records
  const barChartData = useMemo(() => {
    const dailyData = {};
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    // Initialize last 7 days
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];
      const dayName = dayNames[date.getDay()];
      dailyData[dateStr] = { day: dayName, date: dateStr, WFO: 0, WFH: 0 };
    }

    // Populate with deduped records
    const byDate = dedupedRecords.reduce((m, item) => {
      if (item.date) m[item.date] = item;
      return m;
    }, {});

    Object.keys(dailyData).forEach((dateStr) => {
      const rec = byDate[dateStr];
      if (rec) {
        if (rec.status === "WFO") dailyData[dateStr].WFO = 1;
        else if (rec.status === "WFH") dailyData[dateStr].WFH = 1;
      }
    });

    return Object.values(dailyData);
  }, [dedupedRecords]);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "2rem", width: "100%" }}>
      {/* Pie Chart */}
      <div style={{ background: "#f9f9f9", padding: "1.5rem", borderRadius: "8px" }}>
        <h3 style={{ textAlign: "center", marginBottom: "1rem", color: "#333" }}>
          Overall Distribution
        </h3>
        {pieChartData && pieChartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieChartData}
                dataKey="value"
                nameKey="name"
                innerRadius={60}
                outerRadius={100}
                label={({ name, value }) => `${name}: ${value}`}
              >
                {pieChartData.map((entry, index) => (
                  <Cell
                    key={index}
                    fill={entry.name === "WFO" ? "#1976d2" : "#28a745"}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <p style={{ textAlign: "center", padding: "2rem", color: "#999" }}>
            No attendance data available
          </p>
        )}
      </div>

      {/* Bar Chart */}
      <div style={{ background: "#f9f9f9", padding: "1.5rem", borderRadius: "8px" }}>
        <h3 style={{ textAlign: "center", marginBottom: "1rem", color: "#333" }}>
          7-Day Trend
        </h3>
        {barChartData && barChartData.some(d => d.WFO > 0 || d.WFH > 0) ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={barChartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
              <XAxis dataKey="day" />
              <YAxis />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "#fff", 
                  border: "1px solid #ccc",
                  borderRadius: "4px"
                }} 
              />
              <Legend />
              <Bar dataKey="WFO" fill="#1976d2" radius={[8, 8, 0, 0]} />
              <Bar dataKey="WFH" fill="#28a745" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p style={{ textAlign: "center", padding: "2rem", color: "#999" }}>
            No attendance data available
          </p>
        )}
      </div>
    </div>
  );
}

export default AttendanceChart;