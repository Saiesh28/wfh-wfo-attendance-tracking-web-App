import apiClient from "./axiosConfig";

export const getStats =
async () => {

    const response =
    await apiClient.get(
        "/analytics/stats"
    );

    return response.data;
};

export const getEmployees =
async () => {

    const response =
    await apiClient.get(
        "/manager/employees"
    );

    return response.data;
};

export const getEmployeeAttendance = async (userId) => {
    const response = await apiClient.get(`/manager/employee/${userId}/attendance`);
    return response.data;
};

export const getTeamAttendanceSummary = async () => {
    const response = await apiClient.get("/manager/team-attendance-summary");
    return response.data;
};

export const getLateArrivals = async () => {
    const response = await apiClient.get("/manager/late-arrivals");
    return response.data;
};

export const exportAttendanceCSV = async () => {
    try {
        const response = await apiClient.get("/manager/export", {
            responseType: "blob"
        });
        
        // Create a blob URL and download
        const url = window.URL.createObjectURL(new Blob([response.data]));
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", "attendance.csv");
        document.body.appendChild(link);
        link.click();
        link.parentNode.removeChild(link);
        window.URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Error exporting CSV:", error);
        throw error;
    }
};

// Leadership Dashboard APIs
export const getTeamComparison = async () => {
    const response = await apiClient.get("/analytics/leadership/team-comparison");
    return response.data;
};

export const getTeamAttendanceRate = async () => {
    const response = await apiClient.get("/analytics/leadership/team-attendance-rate");
    return response.data;
};

export const getTeamModeDistribution = async () => {
    const response = await apiClient.get("/analytics/leadership/team-mode-distribution");
    return response.data;
};

export const getTeamEmployeeCount = async () => {
    const response = await apiClient.get("/analytics/leadership/team-employee-count");
    return response.data;
};