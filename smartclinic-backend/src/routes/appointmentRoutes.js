import express from "express";
import {
  getAppointments,
  getAppointmentById,
  createAppointment,
  updateAppointment,
  deleteAppointment,
} from "../controllers/appointmentController.js";
import { authorizeRoles, requireAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", getAppointments);
router.get("/:id", getAppointmentById);
router.post(
  "/",
  authorizeRoles("Admin", "Receptionist", "Patient"),
  createAppointment,
);
router.put(
  "/:id",
  authorizeRoles("Admin", "Receptionist", "Doctor", "Patient"),
  updateAppointment,
);
router.delete("/:id", requireAdmin, deleteAppointment);

export default router;
