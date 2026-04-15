import { inventoryService } from "./inventoryService";
import { authService } from "./authService";
import { auditService } from "./auditService";

export const api = {
  ...authService,
  ...auditService,
  ...inventoryService
};
