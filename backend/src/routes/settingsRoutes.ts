import { Router } from "express";
import {
  changeVoidPin,
  getVoidPinSetting,
  setVoidPinRequired,
} from "../controllers/settingsController.ts";
import { authenticateToken, requireAdmin, requireRole } from "../middleware/authMiddleware.ts";
import { apiLimiter } from "../middleware/rateLimiter.ts";

const router = Router();

router.use(apiLimiter, authenticateToken);
router.get("/void-pin", requireRole(["Administrator", "Cashier/Pharmacist"]), getVoidPinSetting);
router.put("/void-pin", requireAdmin, setVoidPinRequired);
router.put("/void-pin/pin", requireAdmin, changeVoidPin);

export default router;
