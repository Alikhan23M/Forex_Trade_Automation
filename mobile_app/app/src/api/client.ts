// src/api/client.ts
import axios from "axios";

const api = axios.create({
  baseURL: "http://YOUR_LOCAL_IP:5000/api", // use local IP, not localhost
  timeout: 10000,
});

export default api;
