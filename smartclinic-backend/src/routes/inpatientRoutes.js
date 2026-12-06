import express from "express";
import {
  getBedMap,
  getAdmissions,
  admitPatient,
  addVitalsLog,
  dischargePatient,
  updateBedStatus,
} from "../controllers/inpatientController.js";
import { authorizeRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Sơ đồ giường bệnh (nhân sự xem & quản lý)
router.get(
  "/beds",
  authorizeRoles("Admin", "Doctor", "Receptionist", "Technician"),
  getBedMap,
);

// Danh sách hồ sơ nội trú (Patient chỉ xem của chính mình)
router.get("/admissions", getAdmissions);

// Nhập viện (Bác sĩ, Admin, Lễ tân)
router.post(
  "/admit",
  authorizeRoles("Admin", "Doctor", "Receptionist"),
  admitPatient,
);

// Ghi nhật ký sinh hiệu hằng ngày
router.post(
  "/admissions/:id/vitals",
  authorizeRoles("Admin", "Doctor", "Receptionist"),
  addVitalsLog,
);

// Xuất viện & tính tiền giường
router.put(
  "/admissions/:id/discharge",
  authorizeRoles("Admin", "Doctor"),
  dischargePatient,
);

// Đổi trạng thái Bảo trì / Trống của giường
router.patch("/beds/:id/status", authorizeRoles("Admin"), updateBedStatus);

export default router;