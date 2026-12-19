import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, txMock, canAccessTrainingDogsMock } = vi.hoisted(() => ({
  prismaMock: {
    dog: { findMany: vi.fn() },
    trainingSession: {
      findUnique: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  txMock: {
    trainingSession: {
      update: vi.fn(),
      findUniqueOrThrow: vi.fn(),
    },
    trainingRun: {
      findMany: vi.fn(),
      update: vi.fn(),
      create: vi.fn(),
    },
    trainingRunResult: {
      update: vi.fn(),
      create: vi.fn(),
    },
    trainingResultRevision: {
      create: vi.fn(),
    },
    trainingAuditLog: {
      create: vi.fn(),
    },
    trackDistance: {
      findFirst: vi.fn(),
    },
  },
  canAccessTrainingDogsMock: vi.fn().mockResolvedValue(true),
}));

vi.mock("../lib/prisma", () => ({
  default: prismaMock,
}));

vi.mock("./training.service", () => ({
  canAccessTrainingDogs: canAccessTrainingDogsMock,
}));

import { createSession, deleteSession, updateSession } from "./trainingSession.service";

const existingResult = {
  id: "result-1",
  dogId: "dog-1",
  externalDogId: null,
  chronoHundredths: 3528,
  startedAhead: false,
  status: "FINISHED",
  motivation: 4,
  reaction: "GOOD",
  observations: "Bon passage",
  racingCategorySnapshot: "A",
  removedAt: null,
  removedById: null,
  removalReason: null,
};

const existingRun = {
  id: "run-1",
  runNumber: 1,
  distanceMeters: 480,
  trackDistanceId: null,
  format: "SOLO",
  archivedAt: null,
  results: [existingResult],
};

const sessionFixture = {
  id: "session-1",
  createdById: "admin-1",
  cancelledAt: null,
  trackId: null,
  runs: [existingRun],
};

const sessionInput = {
  id: "session-1",
  date: "2026-12-05",
  runs: [
    {
      id: "run-1",
      format: "solo" as const,
      participants: [],
    },
  ],
};

describe("TrainingSession - conservation historique", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    canAccessTrainingDogsMock.mockResolvedValue(true);

    prismaMock.trainingSession.findUnique.mockResolvedValue(sessionFixture);

    txMock.trainingRun.findMany.mockResolvedValue([existingRun]);

    txMock.trainingSession.findUniqueOrThrow.mockResolvedValue(sessionFixture);

    prismaMock.$transaction.mockImplementation(async (callback: any) =>
      callback(txMock)
    );
  });

  it("annule une sÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©ance sans supprimer ses donnÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©es", async () => {
    await deleteSession("session-1", "admin-1", ["ADMIN"]);

    expect(txMock.trainingSession.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "session-1" },
        data: expect.objectContaining({
          cancelledById: "admin-1",
          cancellationReason: expect.stringMatching(/\S/),
        }),
      })
    );

    expect(txMock.trainingAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sessionId: "session-1",
          action: "CANCELLED",
          actorId: "admin-1",
        }),
      })
    );
  });

  it("refuse de rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©annuler une sÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©ance dÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©jÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â  annulÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©e", async () => {
    prismaMock.trainingSession.findUnique.mockResolvedValue({
      ...sessionFixture,
      cancelledAt: new Date(),
    });

    await expect(
      deleteSession("session-1", "admin-1", ["ADMIN"])
    ).rejects.toThrow();

    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("refuse l'annulation par un utilisateur qui n'est pas le crÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©ateur", async () => {
    await expect(
      deleteSession("session-1", "trainer-2", ["TRAINER"])
    ).rejects.toThrow();

    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("retire un chien sans supprimer son rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©sultat", async () => {
    await updateSession("session-1", sessionInput, "admin-1", ["ADMIN"]);

    expect(txMock.trainingRunResult.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "result-1" },
        data: expect.objectContaining({
          removedById: "admin-1",
          removalReason: expect.stringMatching(/\S/),
          removedAt: expect.any(Date),
        }),
      })
    );

    expect(txMock.trainingResultRevision.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          resultId: "result-1",
          changedById: "admin-1",
          reason: expect.stringMatching(/\S/),
        }),
      })
    );

    expect(txMock.trainingAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entityId: "result-1",
          action: "REMOVED",
        }),
      })
    );
  });

  it("rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©intÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â¨gre un chien en conservant ses informations historiques", async () => {
    const removedResult = {
      ...existingResult,
      removedAt: new Date("2026-12-01T10:00:00.000Z"),
      removedById: "admin-2",
      removalReason: "previously removed",
    };

    txMock.trainingRun.findMany.mockResolvedValue([
      {
        ...existingRun,
        results: [removedResult],
      },
    ]);

    await updateSession(
      "session-1",
      {
        ...sessionInput,
        runs: [
          {
            id: "run-1",
            format: "solo",
            participants: [
              {
                dogId: "dog-1",
                chronoSeconds: 35.28,
                status: "finished",
              },
            ],
          },
        ],
      },
      "admin-1",
      ["ADMIN"]
    );

    const resultUpdate = txMock.trainingRunResult.update.mock.calls.find(
      ([args]: any[]) => args.where.id === "result-1"
    )?.[0];

    expect(resultUpdate).toBeDefined();
    expect(resultUpdate.data).toEqual(
      expect.objectContaining({
        removedAt: null,
        removedById: null,
        removalReason: null,
        chronoHundredths: 3528,
      })
    );

    expect(resultUpdate.data).not.toHaveProperty("motivation");
    expect(resultUpdate.data).not.toHaveProperty("reaction");
    expect(resultUpdate.data).not.toHaveProperty("racingCategorySnapshot");

    expect(txMock.trainingResultRevision.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          resultId: "result-1",
          reason: expect.stringMatching(/\S/),
        }),
      })
    );

    expect(txMock.trainingAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entityId: "result-1",
          action: "RESTORED",
        }),
      })
    );
  });

  it("archive un tour retirÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â© sans supprimer ses rÃƒÆ’Ã†â€™Ãƒâ€šÃ‚Â©sultats", async () => {
    await updateSession(
      "session-1",
      {
        ...sessionInput,
        runs: [],
      },
      "admin-1",
      ["ADMIN"]
    );

    expect(txMock.trainingRun.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "run-1" },
        data: expect.objectContaining({
          archivedById: "admin-1",
          archiveReason: expect.stringMatching(/\S/),
          archivedAt: expect.any(Date),
        }),
      })
    );

    expect(txMock.trainingAuditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entityId: "run-1",
          action: "ARCHIVED",
        }),
      })
    );
  });

  it("refuse la crÃƒÆ’Ã‚Â©ation d'une sÃƒÆ’Ã‚Â©ance par GUEST", async () => {
    await expect(
      createSession(
        sessionInput,
        "guest-1",
        ["GUEST"]
      )
    ).rejects.toThrow("acces refuse");

    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("refuse la modification d'une sÃƒÆ’Ã‚Â©ance par GUEST", async () => {
    await expect(
      updateSession("session-1", sessionInput, "guest-1", ["GUEST"])
    ).rejects.toThrow("acces refuse");

    expect(prismaMock.trainingSession.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("refuse l'annulation d'une sÃƒÆ’Ã‚Â©ance par GUEST", async () => {
    await expect(
      deleteSession("session-1", "guest-1", ["GUEST"])
    ).rejects.toThrow("acces refuse");

    expect(prismaMock.trainingSession.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it("permet au TRAINER de modifier son chien sans toucher aux chiens inaccessibles", async () => {
    const secondResult = {
      ...existingResult,
      id: "result-2",
      dogId: "dog-2",
    };
    const collectiveRun = {
      ...existingRun,
      results: [existingResult, secondResult],
    };
    const collectiveSession = {
      ...sessionFixture,
      runs: [collectiveRun],
    };

    prismaMock.trainingSession.findUnique.mockResolvedValue(collectiveSession);
    prismaMock.dog.findMany.mockResolvedValue([{ id: "dog-1" }]);
    txMock.trainingRun.findMany.mockResolvedValue([collectiveRun]);
    canAccessTrainingDogsMock.mockImplementation(async (ids: string[]) =>
      ids.every((id) => id === "dog-1")
    );

    await updateSession(
      "session-1",
      {
        ...sessionInput,
        runs: [
          {
            id: "run-1",
            format: "solo",
            participants: [
              {
                dogId: "dog-1",
                chronoSeconds: 36,
                status: "finished",
              },
            ],
          },
        ],
      },
      "trainer-1",
      ["TRAINER"]
    );

    expect(txMock.trainingRunResult.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "result-1" },
        data: expect.objectContaining({ chronoHundredths: 3600 }),
      })
    );

    expect(txMock.trainingRunResult.update).not.toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "result-2" } })
    );
    expect(txMock.trainingAuditLog.create).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entityId: "result-2",
          action: "REMOVED",
        }),
      })
    );
  });

  it("ne archive pas un tour omis qui contient un chien inaccessible", async () => {
    const secondResult = {
      ...existingResult,
      id: "result-2",
      dogId: "dog-2",
    };
    const collectiveRun = {
      ...existingRun,
      results: [existingResult, secondResult],
    };
    const collectiveSession = {
      ...sessionFixture,
      runs: [collectiveRun],
    };

    prismaMock.trainingSession.findUnique.mockResolvedValue(collectiveSession);
    prismaMock.dog.findMany.mockResolvedValue([{ id: "dog-1" }]);
    txMock.trainingRun.findMany.mockResolvedValue([collectiveRun]);

    await updateSession(
      "session-1",
      { ...sessionInput, runs: [] },
      "trainer-1",
      ["TRAINER"]
    );

    expect(txMock.trainingRun.update).not.toHaveBeenCalled();
    expect(txMock.trainingAuditLog.create).not.toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          entityId: "run-1",
          action: "ARCHIVED",
        }),
      })
    );
  });

});




