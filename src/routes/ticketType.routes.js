import { Router } from "express";
import { TicketTypeController } from "../controllers/TicketTypeController.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { requireIfMatch } from "../middlewares/concurrency.middleware.js";
import { Role } from "../enums/role.js";

const router = Router();

const canManageEvents = [authenticate, authorize(Role.ORGANIZER, Role.ADMIN)];

router.patch("/:id", ...canManageEvents, requireIfMatch, TicketTypeController.update);
router.delete("/:id", ...canManageEvents, requireIfMatch, TicketTypeController.remove);

export default router;
