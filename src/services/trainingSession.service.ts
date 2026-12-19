import prisma from "../lib/prisma";
import type { Prisma } from "../generated/prisma/client";
import type {
  TrainingRunFormat,
  TrainingRunStatus,
  TrainingSessionStatus,
  TrainingType,
  UserRole,
  WeatherCondition,
} from "../generated/prisma/client";
import { canAccessTrainingDogs } from "./training.service";

export type SessionParticipantInput = {
  dogId: string;
  chronoSeconds?: number;
  startedAhead?: boolean;
  status: "finished" | "dnf" | "fell" | "not_timed";
  observations?: string;
};

export type SessionRunInput = {
  id: string;
  meters?: number;
  format: "solo" | "group" | "handicap";
  participants: SessionParticipantInput[];
};

export type SessionInput = {
  id: string;
  date: string;
  trackId?: string;
  weather?: "sunny" | "cloudy" | "rainy" | "night";
  temperature?: number;
  notes?: string;
  runs: SessionRunInput[];
};

const runFormats: Record<SessionRunInput["format"], TrainingRunFormat> = {
  solo: "SOLO",
  group: "GROUP",
  handicap: "HANDICAP",
};

const runStatuses: Record<
  SessionParticipantInput["status"],
  TrainingRunStatus
> = {
  finished: "FINISHED",
  dnf: "DNF",
  fell: "FELL",
  not_timed: "NOT_TIMED",
};

const weatherValues: Record<
  NonNullable<SessionInput["weather"]>,
  WeatherCondition
> = {
  sunny: "SUNNY",
  cloudy: "CLOUDY",
  rainy: "RAINY",
  night: "NIGHT",
};

const sessionInclude = {
  track: true,
  runs: {
    where: { archivedAt: null },
    orderBy: { runNumber: "asc" as const },
    include: {
      results: {
        where: { removedAt: null },
        include: { dog: true },
      },
    },
  },
};

function assertCanWriteSessions(roles: UserRole[]) {
  if (roles.includes("GUEST") && !roles.includes("ADMIN")) {
    throw new Error("acces refuse : votre role ne permet pas de modifier les seances.");
  }
}
async function getAccessibleDogIdsForUser(
  dogIds: string[],
  userId: string,
  roles: UserRole[]
): Promise<Set<string>> {
  const uniqueDogIds = [...new Set(dogIds)];

  if (roles.includes("ADMIN") || roles.includes("GUEST")) {
    return new Set(uniqueDogIds);
  }

  if (uniqueDogIds.length === 0) return new Set();

  const accessible = await prisma.dog.findMany({
    where: {
      id: { in: uniqueDogIds },
      OR: [
        ...(roles.includes("OWNER") ? [{ ownerId: userId }] : []),
        ...(roles.includes("TRAINER")
          ? [{ trainers: { some: { id: userId } } }]
          : []),
      ],
    },
    select: { id: true },
  });

  return new Set(accessible.map((dog) => dog.id));
}

async function canAccessSession(
  session: {
    createdById: string;
    runs: { results: { dogId: string | null }[] }[];
  },
  userId: string,
  roles: UserRole[]
) {
  if (roles.includes("ADMIN") || roles.includes("GUEST")) return true;

  const dogIds = [
    ...new Set(
      session.runs.flatMap((run) =>
        run.results
          .map((result) => result.dogId)
          .filter((id): id is string => id !== null)
      ),
    ),
  ];

  if (dogIds.length === 0) return session.createdById === userId;

  const accessibleIds = await getAccessibleDogIdsForUser(dogIds, userId, roles);
  return accessibleIds.size > 0;
}

async function getViewableSession(
  session: {
    createdById: string;
    runs: {
      results: { dogId: string | null }[];
    }[];
  },
  userId: string,
  roles: UserRole[]
) {
  if (roles.includes("ADMIN") || roles.includes("GUEST")) {
    return session;
  }

  const dogIds = [
    ...new Set(
      session.runs.flatMap((run) =>
        run.results
          .map((result) => result.dogId)
          .filter((id): id is string => id !== null)
      )
    ),
  ];

  if (dogIds.length === 0) {
    return session.createdById === userId ? session : null;
  }

  const accessible = await prisma.dog.findMany({
    where: {
      id: { in: dogIds },
      OR: [
        ...(roles.includes("OWNER") ? [{ ownerId: userId }] : []),
        ...(roles.includes("TRAINER")
          ? [{ trainers: { some: { id: userId } } }]
          : []),
      ],
    },
    select: { id: true },
  });

  const accessibleIds = new Set(accessible.map((dog) => dog.id));

  if (accessibleIds.size === 0) return null;

  return {
    ...session,
    runs: session.runs.map((run) => ({
      ...run,
      results: run.results.filter(
        (result) => result.dogId !== null && accessibleIds.has(result.dogId)
      ),
    })),
  };
}

function validateSession(data: SessionInput) {
  if (!data || typeof data !== "object") {
    throw new Error("DonnÃƒÂ©es de sÃƒÂ©ance invalides.");
  }

  if (typeof data.id !== "string" || !data.id.trim()) {
    throw new Error("L'identifiant de la sÃƒÂ©ance est invalide.");
  }

  if (
    typeof data.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}/.test(data.date) ||
    Number.isNaN(Date.parse(data.date))
  ) {
    throw new Error("La date de la sÃƒÂ©ance est invalide.");
  }

  if (!Array.isArray(data.runs)) {
    throw new Error("La liste des tours est invalide.");
  }

  if (data.trackId !== undefined && typeof data.trackId !== "string") {
    throw new Error("L'identifiant de la piste est invalide.");
  }

  if (
    data.weather !== undefined &&
    !["sunny", "cloudy", "rainy", "night"].includes(data.weather)
  ) {
    throw new Error("La mÃƒÂ©tÃƒÂ©o est invalide.");
  }

  if (data.temperature !== undefined && !Number.isFinite(data.temperature)) {
    throw new Error("La tempÃƒÂ©rature est invalide.");
  }

  if (data.notes !== undefined && typeof data.notes !== "string") {
    throw new Error("Les notes de la sÃƒÂ©ance sont invalides.");
  }

  const runIds = new Set<string>();

  for (const run of data.runs) {
    if (
      !run ||
      typeof run.id !== "string" ||
      !run.id.trim() ||
      !Array.isArray(run.participants)
    ) {
      throw new Error("Un tour est invalide.");
    }

    if (runIds.has(run.id)) {
      throw new Error("Un identifiant de tour est utilisÃƒÂ© plusieurs fois.");
    }
    runIds.add(run.id);

    if (!["solo", "group", "handicap"].includes(run.format)) {
      throw new Error("Le format d'un tour est invalide.");
    }

    if (
      run.meters !== undefined &&
      (!Number.isInteger(run.meters) || run.meters <= 0)
    ) {
      throw new Error("La distance d'un tour est invalide.");
    }

    const dogIds = new Set<string>();

    for (const participant of run.participants) {
      if (
        !participant ||
        typeof participant.dogId !== "string" ||
        !participant.dogId.trim()
      ) {
        throw new Error(
          "Un participant possÃƒÂ¨de un identifiant de chien invalide."
        );
      }

      if (dogIds.has(participant.dogId)) {
        throw new Error("Un chien ne peut apparaÃƒÂ®tre qu'une fois par tour.");
      }
      dogIds.add(participant.dogId);

      if (
        !["finished", "dnf", "fell", "not_timed"].includes(participant.status)
      ) {
        throw new Error("Le statut d'un participant est invalide.");
      }

      if (
        participant.chronoSeconds !== undefined &&
        (!Number.isFinite(participant.chronoSeconds) ||
          participant.chronoSeconds < 0)
      ) {
        throw new Error("Un chrono est invalide.");
      }

      if (
        participant.startedAhead !== undefined &&
        typeof participant.startedAhead !== "boolean"
      ) {
        throw new Error("L'indication de dÃƒÂ©part anticipÃƒÂ© est invalide.");
      }

      if (
        participant.observations !== undefined &&
        typeof participant.observations !== "string"
      ) {
        throw new Error("Les observations d'un participant sont invalides.");
      }
    }
  }
}

async function getAccessibleDogIds(
  data: SessionInput,
  userId: string,
  roles: UserRole[]
) {
  const dogIds = [
    ...new Set(
      data.runs.flatMap((run) =>
        run.participants.map((participant) => participant.dogId)
      )
    ),
  ];

  if (dogIds.length > 0) {
    const allowed = await canAccessTrainingDogs(dogIds, userId, roles);
    if (!allowed) {
      throw new Error("Vous n'avez pas accÃƒÂ¨s ÃƒÂ  tous les chiens sÃƒÂ©lectionnÃƒÂ©s.");
    }
  }

  return dogIds;
}

async function saveRuns(
  tx: Prisma.TransactionClient,
  sessionId: string,
  data: SessionInput,
  userId: string,
  protectedDogIds: ReadonlySet<string>
) {
  const existingRuns = await tx.trainingRun.findMany({
    where: { sessionId },
    include: { results: true },
  });

  const now = new Date();
  let nextRunNumber =
    existingRuns.reduce((max, run) => Math.max(max, run.runNumber), 0) + 1;

  const snapshot = (
    result: (typeof existingRuns)[number]["results"][number]
  ) => ({
    dogId: result.dogId,
    externalDogId: result.externalDogId,
    chronoHundredths: result.chronoHundredths,
    startedAhead: result.startedAhead,
    status: result.status,
    motivation: result.motivation,
    reaction: result.reaction,
    observations: result.observations,
    racingCategorySnapshot: result.racingCategorySnapshot,
    removedAt: result.removedAt?.toISOString() ?? null,
    removedById: result.removedById,
    removalReason: result.removalReason,
  });

  const writeRevision = async (
    resultId: string,
    beforeData: object,
    afterData: object,
    reason: string
  ) => {
    await tx.trainingResultRevision.create({
      data: {
        resultId,
        changedById: userId,
        beforeData: JSON.parse(JSON.stringify(beforeData)),
        afterData: JSON.parse(JSON.stringify(afterData)),
        reason,
      },
    });
  };

  const writeAudit = async (
    entityType: string,
    entityId: string,
    action: string,
    beforeData?: object,
    afterData?: object
  ) => {
    await tx.trainingAuditLog.create({
      data: {
        sessionId,
        entityType,
        entityId,
        action,
        actorId: userId,
        beforeData: beforeData
          ? JSON.parse(JSON.stringify(beforeData))
          : undefined,
        afterData: afterData
          ? JSON.parse(JSON.stringify(afterData))
          : undefined,
      },
    });
  };

  for (const run of data.runs) {
    const distanceMeters = run.meters ?? 0;

    const trackDistance =
      distanceMeters > 0 && data.trackId
        ? await tx.trackDistance.findFirst({
            where: {
              trackId: data.trackId,
              distanceMeters,
            },
            select: { id: true },
          })
        : null;

    const existingRun = existingRuns.find((entry) => entry.id === run.id);
    const hasProtectedParticipants = Boolean(
      existingRun?.results.some(
        (result) =>
          result.dogId !== null &&
          !result.removedAt &&
          protectedDogIds.has(result.dogId)
      )
    );

    if (existingRun?.archivedAt) {
      throw new Error("Un tour archivÃƒÂ© ne peut pas ÃƒÂªtre rÃƒÂ©activÃƒÂ©.");
    }

    if (existingRun && !hasProtectedParticipants) {
      const before = {
        distanceMeters: existingRun.distanceMeters,
        trackDistanceId: existingRun.trackDistanceId,
        format: existingRun.format,
      };

      const after = {
        distanceMeters,
        trackDistanceId: trackDistance?.id ?? null,
        format: runFormats[run.format],
      };

      const changed =
        before.distanceMeters !== after.distanceMeters ||
        before.trackDistanceId !== after.trackDistanceId ||
        before.format !== after.format;

      if (changed) {
        await tx.trainingRun.update({
          where: { id: run.id },
          data: after,
        });

        await writeAudit("TrainingRun", run.id, "UPDATED", before, after);
      }
    } else if (!existingRun) {
      await tx.trainingRun.create({
        data: {
          id: run.id,
          sessionId,
          runNumber: nextRunNumber++,
          distanceMeters,
          trackDistanceId: trackDistance?.id ?? null,
          format: runFormats[run.format],
        },
      });

      await writeAudit("TrainingRun", run.id, "CREATED", undefined, {
        distanceMeters,
        format: runFormats[run.format],
      });
    }

    const previousResults = existingRun?.results ?? [];
    const activeDogIds = new Set(
      run.participants.map((participant) => participant.dogId)
    );

    // Conservation des participants retirÃƒÂ©s.
    for (const previous of previousResults) {
      if (
        previous.dogId &&
        !protectedDogIds.has(previous.dogId) &&
        !activeDogIds.has(previous.dogId) &&
        !previous.removedAt
      ) {
        const before = snapshot(previous);

        const after = {
          ...before,
          removedAt: now.toISOString(),
          removedById: userId,
          removalReason: "RetirÃƒÂ© de la sÃƒÂ©ance",
        };

        await writeRevision(
          previous.id,
          before,
          after,
          "Retrait du participant"
        );

        await tx.trainingRunResult.update({
          where: { id: previous.id },
          data: {
            removedAt: now,
            removedById: userId,
            removalReason: "RetirÃƒÂ© de la sÃƒÂ©ance",
          },
        });

        await writeAudit(
          "TrainingRunResult",
          previous.id,
          "REMOVED",
          before,
          after
        );
      }
    }

    for (const participant of run.participants) {
      const previous = previousResults.find(
        (result) => result.dogId === participant.dogId
      );

      const resultData = {
        chronoHundredths:
          participant.chronoSeconds === undefined
            ? null
            : Math.round(participant.chronoSeconds * 100),
        startedAhead:
          run.format === "handicap" ? Boolean(participant.startedAhead) : false,
        status: runStatuses[participant.status],
        observations: participant.observations?.trim() || null,
        removedAt: null,
        removedById: null,
        removalReason: null,
      };

      if (previous) {
        const before = snapshot(previous);
        const after = {
          ...before,
          ...resultData,
        };

        if (JSON.stringify(before) !== JSON.stringify(after)) {
          await writeRevision(
            previous.id,
            before,
            after,
            previous.removedAt
              ? "RÃƒÂ©intÃƒÂ©gration ou modification du participant"
              : "Modification du rÃƒÂ©sultat"
          );

          await tx.trainingRunResult.update({
            where: { id: previous.id },
            data: resultData,
          });

          await writeAudit(
            "TrainingRunResult",
            previous.id,
            previous.removedAt ? "RESTORED" : "UPDATED",
            before,
            after
          );
        }
      } else {
        const created = await tx.trainingRunResult.create({
          data: {
            runId: run.id,
            dogId: participant.dogId,
            ...resultData,
          },
        });

        await writeAudit(
          "TrainingRunResult",
          created.id,
          "CREATED",
          undefined,
          resultData
        );
      }
    }
  }

  // Archivage logique des tours retirÃƒÂ©s.
  const submittedRunIds = new Set(data.runs.map((run) => run.id));

  for (const existingRun of existingRuns) {
    const hasProtectedParticipants = existingRun.results.some(
      (result) =>
        result.dogId !== null &&
        !result.removedAt &&
        protectedDogIds.has(result.dogId)
    );

    if (
      !existingRun.archivedAt &&
      !submittedRunIds.has(existingRun.id) &&
      !hasProtectedParticipants
    ) {
      await tx.trainingRun.update({
        where: { id: existingRun.id },
        data: {
          archivedAt: now,
          archivedById: userId,
          archiveReason: "Tour retirÃƒÂ© de la sÃƒÂ©ance",
        },
      });

      await writeAudit(
        "TrainingRun",
        existingRun.id,
        "ARCHIVED",
        { archivedAt: null },
        {
          archivedAt: now.toISOString(),
          archivedById: userId,
          archiveReason: "Tour retirÃƒÂ© de la sÃƒÂ©ance",
        }
      );
    }
  }
}

export async function getSessionsForUser(userId: string, roles: UserRole[]) {
  const sessions = await prisma.trainingSession.findMany({
    where: {
      type: "CYNODROME",
      cancelledAt: null,
    },
    include: sessionInclude,
    orderBy: { date: "desc" },
  });

  const accessible = await Promise.all(
    sessions.map((session) => getViewableSession(session, userId, roles))
  );

  return accessible.filter((session) => session !== null);
}

export async function getSessionByIdForUser(
  sessionId: string,
  userId: string,
  roles: UserRole[]
) {
  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    include: sessionInclude,
  });

  if (!session) return null;

  return getViewableSession(session, userId, roles);
}

export async function createSession(
  data: SessionInput,
  userId: string,
  roles: UserRole[]
) {
  assertCanWriteSessions(roles);
  validateSession(data);
  await getAccessibleDogIds(data, userId, roles);

  const date = new Date(`${data.date.slice(0, 10)}T12:00:00.000Z`);

  return prisma.$transaction(async (tx) => {
    const session = await tx.trainingSession.create({
      data: {
        id: data.id,
        date,
        type: "CYNODROME" satisfies TrainingType,
        trackId: data.trackId || null,
        weather: data.weather ? weatherValues[data.weather] : null,
        temperature: data.temperature ?? null,
        notes: data.notes?.trim() || null,
        createdById: userId,
        status: "DRAFT" satisfies TrainingSessionStatus,
      },
    });

    await saveRuns(tx, session.id, data, userId, new Set());

    return tx.trainingSession.findUniqueOrThrow({
      where: { id: session.id },
      include: sessionInclude,
    });
  });
}

export async function updateSession(
  sessionId: string,
  data: SessionInput,
  userId: string,
  roles: UserRole[]
) {
  assertCanWriteSessions(roles);
  validateSession(data);

  const existing = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    include: sessionInclude,
  });

  if (!existing || !(await canAccessSession(existing, userId, roles))) {
    throw new Error("SÃƒÂ©ance introuvable ou accÃƒÂ¨s refusÃƒÂ©.");
  }
  await getAccessibleDogIds(data, userId, roles);

  const allExistingDogIds = existing.runs.flatMap((run) =>
    run.results
      .map((result) => result.dogId)
      .filter((id): id is string => id !== null)
  );
  const accessibleExistingDogIds = await getAccessibleDogIdsForUser(
    allExistingDogIds,
    userId,
    roles
  );
  const protectedDogIds = new Set(
    allExistingDogIds.filter((id) => !accessibleExistingDogIds.has(id))
  );

  if (existing.cancelledAt) {
    throw new Error("Impossible de modifier une sÃƒÂ©ance annulÃƒÂ©e.");
  }
  const date = new Date(`${data.date.slice(0, 10)}T12:00:00.000Z`);

  return prisma.$transaction(async (tx) => {
    await tx.trainingSession.update({
      where: { id: sessionId },
      data: {
        date,
        trackId: data.trackId || null,
        weather: data.weather ? weatherValues[data.weather] : null,
        temperature: data.temperature ?? null,
        notes: data.notes?.trim() || null,
      },
    });

    await saveRuns(tx, sessionId, data, userId, protectedDogIds);

    return tx.trainingSession.findUniqueOrThrow({
      where: { id: sessionId },
      include: sessionInclude,
    });
  });
}

export async function deleteSession(
  sessionId: string,
  userId: string,
  roles: UserRole[]
) {
  assertCanWriteSessions(roles);
  const session = await prisma.trainingSession.findUnique({
    where: { id: sessionId },
    include: sessionInclude,
  });

  if (!session || !(await canAccessSession(session, userId, roles))) {
    throw new Error("SÃƒÂ©ance introuvable ou accÃƒÂ¨s refusÃƒÂ©.");
  }

  if (!roles.includes("ADMIN") && session.createdById !== userId) {
    throw new Error(
      "Seul le crÃƒÂ©ateur ou un administrateur peut annuler cette sÃƒÂ©ance."
    );
  }

  if (session.cancelledAt) {
    throw new Error("Cette sÃƒÂ©ance est dÃƒÂ©jÃƒÂ  annulÃƒÂ©e.");
  }

  const now = new Date();
  const reason = "AnnulÃƒÂ©e depuis l'application";

  await prisma.$transaction(async (tx) => {
    await tx.trainingSession.update({
      where: { id: sessionId },
      data: {
        cancelledAt: now,
        cancelledById: userId,
        cancellationReason: reason,
      },
    });

    await tx.trainingAuditLog.create({
      data: {
        sessionId,
        entityType: "TrainingSession",
        entityId: sessionId,
        action: "CANCELLED",
        actorId: userId,
        beforeData: {
          cancelledAt: null,
          cancelledById: null,
          cancellationReason: null,
        },
        afterData: {
          cancelledAt: now.toISOString(),
          cancelledById: userId,
          cancellationReason: reason,
        },
      },
    });
  });
}
