import type { Response } from "express";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware";
import prisma from "../lib/prisma";

export async function getTracks(
  _req: AuthenticatedRequest,
  res: Response
) {
  try {
    const tracks = await prisma.track.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        surface: true,
        distances: {
          orderBy: { distanceMeters: "asc" },
          select: {
            id: true,
            distanceMeters: true,
          },
        },
      },
    });

    return res.json(tracks);
  } catch (error) {
    console.error("Erreur lors de la récupération des pistes :", error);

    return res.status(500).json({
      message: "Impossible de récupérer les pistes.",
    });
  }
}