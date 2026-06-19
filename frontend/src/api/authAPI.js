import apiClient from "./axiosConfig";

export const loginUser = async (
  email,
  password
) => {

  const response = await apiClient.post(
    "/auth/login",
    null,
    {
      params: {
        email,
        password
      }
    }
  );

  return response.data;
};

export const registerUser = async (
  name,
  email,
  password,
  role = "employee",
  team = null
) => {
  const response = await apiClient.post(
    "/auth/register",
    {
      name,
      email,
      password,
      role,
      team
    }
  );

  return response.data;
};