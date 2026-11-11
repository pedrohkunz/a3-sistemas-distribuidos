import { Router } from "express";
import { UserController } from "../controllers/UserController.js";
import { authenticate, authorize } from "../middlewares/auth.middleware.js";
import { requireIfMatch } from "../middlewares/concurrency.middleware.js";
import { Role } from "../enums/role.js";

const router = Router();

router.get("/me", authenticate, UserController.me);
router.delete("/me", authenticate, UserController.removeMe);
router.get("/", authenticate, authorize(Role.ADMIN), UserController.list);
router.patch("/:id/role", authenticate, authorize(Role.ADMIN), requireIfMatch, UserController.updateRole);
router.delete("/:id", authenticate, authorize(Role.ADMIN), requireIfMatch, UserController.remove);

export default router;
