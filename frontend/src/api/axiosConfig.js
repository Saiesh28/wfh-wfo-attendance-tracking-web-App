import axios from "axios";

// Create axios instance with better timeout handling
export const apiClient = axios.create({
  baseURL: "http://127.0.0.1:8000",
  timeout: 30000, // Increased to 30 seconds
  headers: {
    "Content-Type": "application/json",
  }
});

// Add request interceptor to include token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    console.error("Request interceptor error:", error);
    return Promise.reject(error);
  }
);

// Add response interceptor to handle 401 errors
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error("Response error:", {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message,
      code: error.code
    });

    if (error.response?.status === 401) {
      // Unauthorized - clear auth data and redirect to login
      localStorage.removeItem("token");
      localStorage.removeItem("role");
      localStorage.removeItem("user_id");
      
      // Reload page to show login
      window.location.href = "/";
    }
    
    return Promise.reject(error);
  }
);

export default apiClient;

