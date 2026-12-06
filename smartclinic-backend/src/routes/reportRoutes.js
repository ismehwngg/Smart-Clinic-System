import express from "express";
import { getSystemOverviewReport } from "../controllers/reportController.js";
import { authorizeRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get(
  "/overview",
  authorizeRoles("Admin", "Doctor", "Receptionist"),
  getSystemOverviewReport,
);

export default router;
