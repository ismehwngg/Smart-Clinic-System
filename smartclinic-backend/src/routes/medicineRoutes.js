import express from "express";
import {
  getMedicines,
  getStockLogs,
  createMedicine,
  updateMedicine,
  importMedicineStock,
  deleteMedicine,
} from "../controllers/medicineController.js";
import { authorizeRoles, requireAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Nhân sự (kể cả Bác sĩ) xem được danh mục & tồn kho để kê đơn
router.get(
  "/",
  authorizeRoles("Admin", "Receptionist", "Doctor", "Technician"),
  getMedicines,
);
router.get("/logs", authorizeRoles("Admin", "Receptionist"), getStockLogs);

// Nhập kho & quản trị danh mục thuốc
router.post("/", requireAdmin, createMedicine);
router.put("/:id", requireAdmin, updateMedicine);
router.post(
  "/:id/import",
  authorizeRoles("Admin", "Receptionist"),
  importMedicineStock,
);
router.delete("/:id", requireAdmin, deleteMedicine);

export default router;
