import apiClient from "./axiosConfig";

export const checkIn = async (
    latitude,
    longitude
) => {

    const response = await apiClient.post(
        "/attendance/checkin",

        {
            latitude,
            longitude
        }
    );

    return response.data;
};






export const checkout = async () => {

    const response =
        await apiClient.post(
            "/attendance/checkout",
            {}
        );

    return response.data;
};

export const trackLocation = async (
    latitude,
    longitude
) => {

    const response = await apiClient.post(
        "/attendance/track",

        {
            latitude,
            longitude
        }
    );

    return response.data;
};

export const getHistory =
async () => {

    const response =
    await apiClient.get(
        "/attendance/history"
    );

    return response.data;
};