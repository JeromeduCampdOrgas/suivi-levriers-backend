import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import dogRoutes from "./routes/dog.routes";
import authRoutes from "./routes/auth.routes";
import userRoutes from "./routes/user.routes";

import trainingRoutes from "./routes/training.routes";
import trainingSessionRoutes from "./routes/trainingSession.routes";
import trackRoutes from "./routes/track.routes";

dotenv.config();

const app = express();

const PORT = Number(process.env.PORT) || 4000;

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

app.use(
  cors({
    origin: FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    message: "API Suivi LÃ©vriers opÃ©rationnelle",
  });
});

/********* Routes *********/

/*** User Routes */
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);

/*** Dog Routes */
app.use("/api/dogs", dogRoutes);

/*** Trainings Routes */
app.use("/api/trainings", trainingRoutes);
app.use("/api/training-sessions", trainingSessionRoutes);
app.use("/api/tracks", trackRoutes);

app.listen(PORT, "0.0.0.0", () => {
  console.log(`API dÃ©marrÃ©e sur le port ${PORT}`);
});

