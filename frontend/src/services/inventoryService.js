import { httpClient } from "./httpClient";

export const inventoryService = {
  async getItems() {
    const { data } = await httpClient.get("/inventory/items");
    return data;
  },
  async createItem(payload) {
    const { data } = await httpClient.post("/inventory/items", payload);
    return data;
  },
  async updateItem(id, payload) {
    const { data } = await httpClient.put(`/inventory/items/${id}`, payload);
    return data;
  },
  async deleteItem(id) {
    await httpClient.delete(`/inventory/items/${id}`);
    return null;
  },
  async createTransaction(payload) {
    const { data } = await httpClient.post("/inventory/transactions", payload);
    return data;
  },
  async getItemTransactions(id) {
    const { data } = await httpClient.get(`/inventory/items/${id}/transactions`);
    return data;
  },
  async getLowStock() {
    const { data } = await httpClient.get("/inventory/alerts/low-stock");
    return data;
  },
  async getStockSummary() {
    const { data } = await httpClient.get("/inventory/reports/stock-summary");
    return data;
  },
  async uploadImage(file) {
    const formData = new FormData();
    formData.append("file", file);
    const { data } = await httpClient.post("/inventory/items/upload-image", formData, {
      headers: {
        "Content-Type": "multipart/form-data"
      }
    });
    return data;
  }
};
