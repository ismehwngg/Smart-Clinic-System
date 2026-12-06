import express from "express";
import {
  getPatients,
  getPatientById,
  createPatient,
  updatePatient,
  deletePatient,
} from "../controllers/patientController.js";
import { authorizeRoles, requireAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", getPatients);
router.get("/:id", getPatientById);
router.post("/", authorizeRoles("Admin", "Receptionist"), createPatient);
router.put(
  "/:id",
  authorizeRoles("Admin", "Receptionist", "Patient"),
  updatePatient,
);
router.delete("/:id", requireAdmin, deletePatient);

export default router;
