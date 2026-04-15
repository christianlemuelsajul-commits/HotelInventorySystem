import { httpClient } from "./httpClient";

export const authService = {
  async login(payload) {
    const { data } = await httpClient.post("/auth/login", payload);
    return data;
  },
  async register(payload) {
    const { data } = await httpClient.post("/auth/register", payload);
    return data;
  },
  async createUserByAdmin(payload) {
    const { data } = await httpClient.post("/auth/admin/users", payload);
    return data;
  },
  async refresh() {
    const { data } = await httpClient.post("/auth/refresh");
    return data;
  },
  async logout() {
    await httpClient.post("/auth/logout");
  }
};
