import type { Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";
import {
  createSession,
  deleteSession,
  getSessionByIdForUser,
  getSessionsForUser,
  updateSession,
} from "../services/trainingSession.service";
import type { SessionInput } from "../services/trainingSession.service";

function handleError(res: Response, error: unknown) {
  const message =
    error instanceof Error ? error.message : "Une erreur est survenue.";

  const status = message.includes("introuvable")
    ? 404
    : message.includes("accès refusé") ||
      message.includes("acces refuse") ||
      message.includes("pas accès") ||
      message.includes("Seul le créateur")
    ? 403
    : message.includes("annulée")
    ? 409
    : 400;

  return res.status(status).json({ message });
}

function getUser(req: AuthenticatedRequest, res: Response) {
  if (!req.user) {
    res.status(401).json({ message: "Authentification requise." });
    return null;
  }

  return req.user;
}

export async function getTrainingSessions(
  req: AuthenticatedRequest,
  res: Response
) {
  const user = getUser(req, res);
  if (!user) return;

  try {
    const sessions = await getSessionsForUser(user.userId, user.roles);
    return res.json(sessions);
  } catch (error) {
    console.error("Erreur lors de la récupération des séances :", error);
    return res.status(500).json({
      message: "Impossible de récupérer les séances.",
    });
  }
}

export async function getTrainingSessionById(
  req: AuthenticatedRequest,
  res: Response
) {
  const user = getUser(req, res);
  if (!user) return;

  try {
    const session = await getSessionByIdForUser(
      String(req.params.id),
      user.userId,
      user.roles
    );

    if (!session) {
      return res.status(404).json({ message: "Séance introuvable." });
    }

    return res.json(session);
  } catch (error) {
    console.error("Erreur lors de la récupération de la séance :", error);
    return res.status(500).json({
      message: "Impossible de récupérer la séance.",
    });
  }
}

export async function createTrainingSession(
  req: AuthenticatedRequest,
  res: Response
) {
  const user = getUser(req, res);
  if (!user) return;

  if (user.roles.includes("GUEST")) {
    return res.status(403).json({
      message: "Un invité ne peut pas créer de séance.",
    });
  }

  try {
    const session = await createSession(
      req.body as SessionInput,
      user.userId,
      user.roles
    );

    return res.status(201).json(session);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function updateTrainingSession(
  req: AuthenticatedRequest,
  res: Response
) {
  const user = getUser(req, res);
  if (!user) return;

  if (user.roles.includes("GUEST")) {
    return res.status(403).json({
      message: "Un invité ne peut pas modifier de séance.",
    });
  }

  try {
    const session = await updateSession(
      String(req.params.id),
      req.body as SessionInput,
      user.userId,
      user.roles
    );

    return res.json(session);
  } catch (error) {
    return handleError(res, error);
  }
}

export async function deleteTrainingSession(
  req: AuthenticatedRequest,
  res: Response
) {
  const user = getUser(req, res);
  if (!user) return;

  if (user.roles.includes("GUEST")) {
    return res.status(403).json({
      message: "Un invité ne peut pas annuler de séance.",
    });
  }

  try {
    await deleteSession(String(req.params.id), user.userId, user.roles);

    return res.json({
      message: "Séance annulée. Son historique est conservé.",
    });
  } catch (error) {
    return handleError(res, error);
  }
}


