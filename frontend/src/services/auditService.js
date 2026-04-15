import { httpClient } from "./httpClient";

export const auditService = {
  async recordExport(payload) {
    await httpClient.post("/audit/exports", payload);
  },
  async getEvents({
    action = "",
    actor = "",
    details = "",
    fromDate = "",
    toDate = "",
    sortBy = "createdAt",
    sortDir = "desc",
    page = 0,
    size = 20
  } = {}) {
    const params = {};
    if (action) {
      params.action = action;
    }
    if (actor) {
      params.actor = actor;
    }
    if (details) {
      params.details = details;
    }
    if (fromDate) {
      params.fromDate = fromDate;
    }
    if (toDate) {
      params.toDate = toDate;
    }
    params.sortBy = sortBy;
    params.sortDir = sortDir;
    params.page = page;
    params.size = size;
    const { data } = await httpClient.get("/audit/events", { params });
    return data;
  }
};
