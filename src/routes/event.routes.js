import { Router } from "express";
import { EventController } from "../controllers/EventController.js";
import { TicketTypeController } from "../controllers/TicketTypeController.js";
import { authenticate, authorize, optionalAuthenticate } from "../middlewares/auth.middleware.js";
import { requireIfMatch } from "../middlewares/concurrency.middleware.js";
import { Role } from "../enums/role.js";

const router = Router();

const canManageEvents = [authenticate, authorize(Role.ORGANIZER, Role.ADMIN)];

router.get("/", EventController.list);
router.get("/mine", ...canManageEvents, EventController.listMine);
router.get("/:id", optionalAuthenticate, EventController.get);
router.post("/", ...canManageEvents, EventController.create);
router.patch("/:id", ...canManageEvents, requireIfMatch, EventController.update);
router.post("/:id/publish", ...canManageEvents, requireIfMatch, EventController.publish);
router.post("/:id/cancel", ...canManageEvents, requireIfMatch, EventController.cancel);
router.delete("/:id", ...canManageEvents, requireIfMatch, EventController.remove);
router.get("/:eventId/ticket-types", optionalAuthenticate, TicketTypeController.listByEvent);
router.post("/:eventId/ticket-types", ...canManageEvents, TicketTypeController.create);

export default router;
