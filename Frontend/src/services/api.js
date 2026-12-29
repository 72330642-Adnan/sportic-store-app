import axios from "axios";

// Configure the backend API URL
const api = axios.create({
    baseURL: process.env.REACT_APP_API_URL ||
        "http://127.0.0.1:5001"
});

export default api;