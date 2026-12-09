import { Router } from "express";
import {
  createTransaction,
  getProduct,
  getProducts,
  getTransaction,
  listTransactions,
  previewTransaction,
  validateDiscount,
  voidTransaction,
} from "../controllers/posController.ts";
import { authenticateToken, requireRole } from "../middleware/authMiddleware.ts";
import { apiLimiter } from "../middleware/rateLimiter.ts";

const router = Router();

router.use(apiLimiter, authenticateToken, requireRole(["Administrator", "Cashier/Pharmacist"]));
router.get("/products", getProducts);
router.get("/products/:id", getProduct);
router.post("/discount/validate", validateDiscount);
router.post("/transactions/preview", previewTransaction);
router.post("/transactions", createTransaction);
router.get("/transactions", listTransactions);
router.get("/transactions/:id", getTransaction);
router.post("/transactions/:id/void", voidTransaction);

export default router;
