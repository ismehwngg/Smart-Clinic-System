import express from "express";
import { getDashboardStats } from "../controllers/statsController.js";
import { authorizeRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get(
  "/",
  authorizeRoles("Admin", "Receptionist", "Doctor", "Technician"),
  getDashboardStats,
);

export default router;
