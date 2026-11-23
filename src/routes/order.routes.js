import { Router } from "express";
import { OrderController } from "../controllers/OrderController.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { requireIdempotencyKey } from "../middlewares/concurrency.middleware.js";
import { Role } from "../enums/role.js";

const router = Router();

router.get("/", authenticate, OrderController.list);
router.post("/", authenticate, authorize(Role.CUSTOMER), requireIdempotencyKey, OrderController.create);
router.get("/:id", authenticate, OrderController.get);
router.post("/:id/cancel", authenticate, OrderController.cancel);

export default router;
