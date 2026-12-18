import { Router } from "express";
import { authenticateToken } from "../middlewares/auth.middleware";
import {
  createTrainingSession,
  deleteTrainingSession,
  getTrainingSessionById,
  getTrainingSessions,
  updateTrainingSession,
} from "../controllers/trainingSession.controller";

const router = Router();

router.use(authenticateToken);

router.get("/", getTrainingSessions);
router.get("/:id", getTrainingSessionById);
router.post("/", createTrainingSession);
router.put("/:id", updateTrainingSession);
router.delete("/:id", deleteTrainingSession);

export default router;
