import { Router } from "express";
import authRoutes from "./auth.routes.js";
import userRoutes from "./user.routes.js";
import eventRoutes from "./event.routes.js";
import ticketTypeRoutes from "./ticketType.routes.js";
import orderRoutes from "./order.routes.js";
import docsRoutes from "./docs.routes.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/events", eventRoutes);
router.use("/ticket-types", ticketTypeRoutes);
router.use("/orders", orderRoutes);
router.use("/docs", docsRoutes);

export default router;
