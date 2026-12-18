import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware";
import { getTracks } from "../controllers/track.controller";

const router = Router();

router.use(authenticateToken);

router.get("/", getTracks);

export default router;