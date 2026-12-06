import express from "express";
import {
  getDoctors,
  getDoctorById,
  createDoctor,
  updateDoctor,
  deleteDoctor,
} from "../controllers/doctorController.js";
import { requireAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", getDoctors);
router.get("/:id", getDoctorById);
router.post("/", requireAdmin, createDoctor);
router.put("/:id", requireAdmin, updateDoctor);
router.delete("/:id", requireAdmin, deleteDoctor);

export default router;
