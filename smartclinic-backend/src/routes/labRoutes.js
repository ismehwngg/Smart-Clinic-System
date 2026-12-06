import express from "express";
import {
  getLabServices,
  getLabOrders,
  createLabOrder,
  updateLabOrder,
  deleteLabOrder,
} from "../controllers/labController.js";
import { authorizeRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Danh mục dịch vụ CLS
router.get(
  "/services",
  authorizeRoles("Admin", "Doctor", "Technician", "Receptionist"),
  getLabServices,
);

// Xem danh sách phiếu (Patient chỉ xem được của chính mình)
router.get("/", getLabOrders);

// Bác sĩ & Admin tạo phiếu chỉ định
router.post("/", authorizeRoles("Admin", "Doctor"), createLabOrder);

// Kỹ thuật viên & Admin tiếp nhận / trả kết quả
router.put(
  "/:id",
  authorizeRoles("Admin", "Technician", "Doctor"),
  updateLabOrder,
);

// Xóa phiếu chỉ định
router.delete("/:id", authorizeRoles("Admin", "Doctor"), deleteLabOrder);

export default router;
