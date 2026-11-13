import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { openapi } from "../docs/openapi.js";

const router = Router();

router.get("/openapi.json", (_req, res) => res.status(200).json(openapi));
router.use("/", swaggerUi.serve);
router.get("/", swaggerUi.setup(openapi, { customSiteTitle: "A3 — Venda de Ingressos", swaggerOptions: { persistAuthorization: true } }));

export default router;
