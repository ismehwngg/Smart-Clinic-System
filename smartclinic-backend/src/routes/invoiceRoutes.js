import express from "express";
import {
  getInvoices,
  createInvoice,
} from "../controllers/invoiceController.js";
import { authorizeRoles } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get(
  "/",
  authorizeRoles("Admin", "Receptionist", "Patient"),
  getInvoices,
);
router.post("/", authorizeRoles("Admin", "Receptionist"), createInvoice);

export default router;
