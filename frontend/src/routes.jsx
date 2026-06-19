import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import EmployeeDashboard from "./pages/EmployeeDashboard";
import ManagerDashboard from "./pages/ManagerDashboard";
import LeadershipDashboard from "./pages/LeadershipDashboard";
import AttendanceHistory from "./pages/AttendanceHistory";
import Diagnostics from "./pages/Diagnostics";
import ProtectedRoute from "./components/ProtectedRoute";

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        
        <Route path="/diagnostics" element={<Diagnostics />} />

        <Route
          path="/dashboard"
          element={
            // <ProtectedRoute requiredRole="employee">
              <EmployeeDashboard />
            // { </ProtectedRoute> }
          }
        />

        <Route
          path="/manager"
          element={
            <ProtectedRoute requiredRole="manager">
              <ManagerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/leadership"
          element={
            <ProtectedRoute requiredRole="leader">
              <LeadershipDashboard />
            </ProtectedRoute>
          }
        />

        {/* Admin registration removed */}

        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <AttendanceHistory />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;