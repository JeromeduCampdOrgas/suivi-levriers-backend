-- CreateEnum
CREATE TYPE "TrainingSessionStatus" AS ENUM ('DRAFT', 'COMPLETED');

-- CreateEnum
CREATE TYPE "TrainingRunFormat" AS ENUM ('SOLO', 'GROUP', 'HANDICAP');

-- CreateEnum
CREATE TYPE "TrainingRunStatus" AS ENUM ('FINISHED', 'DNF', 'FELL', 'NOT_TIMED');

-- CreateEnum
CREATE TYPE "ClubMemberRole" AS ENUM ('ADMIN', 'MEMBER');

-- CreateEnum
CREATE TYPE "TrackSurface" AS ENUM ('GRASS', 'SAND', 'OTHER');

-- CreateEnum
CREATE TYPE "ReferenceReliability" AS ENUM ('RELIABLE', 'UNCERTAIN');

-- CreateEnum
CREATE TYPE "ExternalDogTransferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "SyncOperationStatus" AS ENUM ('PENDING', 'PROCESSED', 'CONFLICT', 'FAILED');

-- AlterTable
ALTER TABLE "Club" ADD COLUMN     "closedAt" TIMESTAMP(3),
ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Dog" ADD COLUMN     "racingCategory" TEXT;

-- AlterTable
ALTER TABLE "UserClub" ADD COLUMN     "role" "ClubMemberRole" NOT NULL DEFAULT 'MEMBER';

-- CreateTable
CREATE TABLE "Track" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "surface" "TrackSurface" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Track_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrackDistance" (
    "id" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "distanceMeters" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrackDistance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingSession" (
    "id" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" "TrainingType" NOT NULL,
    "location" TEXT,
    "trackId" TEXT,
    "weather" "WeatherCondition",
    "temperature" DOUBLE PRECISION,
    "notes" TEXT,
    "createdById" TEXT NOT NULL,
    "clubId" TEXT,
    "status" "TrainingSessionStatus" NOT NULL DEFAULT 'DRAFT',
    "cancelledAt" TIMESTAMP(3),
    "cancelledById" TEXT,
    "cancellationReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingRun" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "runNumber" INTEGER NOT NULL,
    "distanceMeters" INTEGER NOT NULL,
    "trackDistanceId" TEXT,
    "format" "TrainingRunFormat" NOT NULL DEFAULT 'SOLO',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingRunResult" (
    "id" TEXT NOT NULL,
    "runId" TEXT NOT NULL,
    "dogId" TEXT,
    "externalDogId" TEXT,
    "chronoHundredths" INTEGER,
    "startedAhead" BOOLEAN NOT NULL DEFAULT false,
    "status" "TrainingRunStatus" NOT NULL DEFAULT 'FINISHED',
    "motivation" INTEGER,
    "reaction" "TrainingReaction",
    "observations" TEXT,
    "racingCategorySnapshot" TEXT,
    "removedAt" TIMESTAMP(3),
    "removedById" TEXT,
    "removalReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingRunResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingSprintSet" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "setNumber" INTEGER NOT NULL,
    "plannedRepetitions" INTEGER NOT NULL,
    "distanceMeters" INTEGER NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingSprintSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingSprintResult" (
    "id" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "dogId" TEXT,
    "externalDogId" TEXT,
    "completedRepetitions" INTEGER NOT NULL DEFAULT 0,
    "motivation" INTEGER,
    "observations" TEXT,
    "removedAt" TIMESTAMP(3),
    "removedById" TEXT,
    "removalReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingSprintResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingSprintRepetition" (
    "id" TEXT NOT NULL,
    "sprintResultId" TEXT NOT NULL,
    "repetitionNumber" INTEGER NOT NULL,
    "chronoHundredths" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingSprintRepetition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingActivityResult" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "dogId" TEXT,
    "externalDogId" TEXT,
    "distanceMeters" INTEGER,
    "durationSeconds" DOUBLE PRECISION,
    "observations" TEXT,
    "removedAt" TIMESTAMP(3),
    "removedById" TEXT,
    "removalReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TrainingActivityResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalDog" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "breed" TEXT,
    "sex" "Sex",
    "racingCategory" TEXT,
    "ownerName" TEXT,
    "createdById" TEXT NOT NULL,
    "clubId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalDog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExternalDogTransfer" (
    "id" TEXT NOT NULL,
    "externalDogId" TEXT NOT NULL,
    "sourceClubId" TEXT NOT NULL,
    "destinationClubId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "approvedById" TEXT,
    "status" "ExternalDogTransferStatus" NOT NULL DEFAULT 'PENDING',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" TIMESTAMP(3),
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExternalDogTransfer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferenceTimeVersion" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "validFrom" TIMESTAMP(3) NOT NULL,
    "validTo" TIMESTAMP(3),
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "publishedById" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReferenceTimeVersion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReferenceTime" (
    "id" TEXT NOT NULL,
    "versionId" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "trackDistanceId" TEXT NOT NULL,
    "racingCategory" TEXT NOT NULL,
    "timeHundredths" INTEGER NOT NULL,
    "reliability" "ReferenceReliability" NOT NULL DEFAULT 'RELIABLE',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReferenceTime_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingResultRevision" (
    "id" TEXT NOT NULL,
    "resultId" TEXT NOT NULL,
    "changedById" TEXT NOT NULL,
    "beforeData" JSONB NOT NULL,
    "afterData" JSONB NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrainingResultRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TrainingAuditLog" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "beforeData" JSONB,
    "afterData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrainingAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientDevice" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT,
    "lastSyncedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientDevice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncOperation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "clientOperationId" TEXT NOT NULL,
    "operationType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "SyncOperationStatus" NOT NULL DEFAULT 'PENDING',
    "errorMessage" TEXT,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SyncOperation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Track_name_idx" ON "Track"("name");

-- CreateIndex
CREATE UNIQUE INDEX "TrackDistance_trackId_distanceMeters_key" ON "TrackDistance"("trackId", "distanceMeters");

-- CreateIndex
CREATE INDEX "TrainingSession_date_idx" ON "TrainingSession"("date");

-- CreateIndex
CREATE INDEX "TrainingSession_clubId_date_idx" ON "TrainingSession"("clubId", "date");

-- CreateIndex
CREATE INDEX "TrainingSession_createdById_date_idx" ON "TrainingSession"("createdById", "date");

-- CreateIndex
CREATE INDEX "TrainingSession_status_date_idx" ON "TrainingSession"("status", "date");

-- CreateIndex
CREATE INDEX "TrainingRun_sessionId_idx" ON "TrainingRun"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "TrainingRun_sessionId_runNumber_key" ON "TrainingRun"("sessionId", "runNumber");

-- CreateIndex
CREATE INDEX "TrainingRunResult_runId_idx" ON "TrainingRunResult"("runId");

-- CreateIndex
CREATE INDEX "TrainingRunResult_dogId_idx" ON "TrainingRunResult"("dogId");

-- CreateIndex
CREATE INDEX "TrainingRunResult_externalDogId_idx" ON "TrainingRunResult"("externalDogId");

-- CreateIndex
CREATE INDEX "TrainingRunResult_removedAt_idx" ON "TrainingRunResult"("removedAt");

-- CreateIndex
CREATE INDEX "TrainingSprintSet_sessionId_idx" ON "TrainingSprintSet"("sessionId");

-- CreateIndex
CREATE UNIQUE INDEX "TrainingSprintSet_sessionId_setNumber_key" ON "TrainingSprintSet"("sessionId", "setNumber");

-- CreateIndex
CREATE INDEX "TrainingSprintResult_setId_idx" ON "TrainingSprintResult"("setId");

-- CreateIndex
CREATE INDEX "TrainingSprintResult_dogId_idx" ON "TrainingSprintResult"("dogId");

-- CreateIndex
CREATE INDEX "TrainingSprintResult_externalDogId_idx" ON "TrainingSprintResult"("externalDogId");

-- CreateIndex
CREATE INDEX "TrainingSprintResult_removedAt_idx" ON "TrainingSprintResult"("removedAt");

-- CreateIndex
CREATE UNIQUE INDEX "TrainingSprintRepetition_sprintResultId_repetitionNumber_key" ON "TrainingSprintRepetition"("sprintResultId", "repetitionNumber");

-- CreateIndex
CREATE INDEX "TrainingActivityResult_sessionId_idx" ON "TrainingActivityResult"("sessionId");

-- CreateIndex
CREATE INDEX "TrainingActivityResult_dogId_idx" ON "TrainingActivityResult"("dogId");

-- CreateIndex
CREATE INDEX "TrainingActivityResult_externalDogId_idx" ON "TrainingActivityResult"("externalDogId");

-- CreateIndex
CREATE INDEX "TrainingActivityResult_removedAt_idx" ON "TrainingActivityResult"("removedAt");

-- CreateIndex
CREATE INDEX "ExternalDog_name_idx" ON "ExternalDog"("name");

-- CreateIndex
CREATE INDEX "ExternalDog_clubId_idx" ON "ExternalDog"("clubId");

-- CreateIndex
CREATE INDEX "ExternalDog_createdById_idx" ON "ExternalDog"("createdById");

-- CreateIndex
CREATE INDEX "ExternalDogTransfer_externalDogId_idx" ON "ExternalDogTransfer"("externalDogId");

-- CreateIndex
CREATE INDEX "ExternalDogTransfer_sourceClubId_status_idx" ON "ExternalDogTransfer"("sourceClubId", "status");

-- CreateIndex
CREATE INDEX "ExternalDogTransfer_destinationClubId_status_idx" ON "ExternalDogTransfer"("destinationClubId", "status");

-- CreateIndex
CREATE INDEX "ReferenceTimeVersion_isPublished_validFrom_validTo_idx" ON "ReferenceTimeVersion"("isPublished", "validFrom", "validTo");

-- CreateIndex
CREATE UNIQUE INDEX "ReferenceTimeVersion_year_key" ON "ReferenceTimeVersion"("year");

-- CreateIndex
CREATE INDEX "ReferenceTime_trackId_racingCategory_idx" ON "ReferenceTime"("trackId", "racingCategory");

-- CreateIndex
CREATE UNIQUE INDEX "ReferenceTime_versionId_trackDistanceId_racingCategory_key" ON "ReferenceTime"("versionId", "trackDistanceId", "racingCategory");

-- CreateIndex
CREATE INDEX "TrainingResultRevision_resultId_createdAt_idx" ON "TrainingResultRevision"("resultId", "createdAt");

-- CreateIndex
CREATE INDEX "TrainingAuditLog_sessionId_createdAt_idx" ON "TrainingAuditLog"("sessionId", "createdAt");

-- CreateIndex
CREATE INDEX "TrainingAuditLog_entityType_entityId_idx" ON "TrainingAuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "TrainingAuditLog_actorId_createdAt_idx" ON "TrainingAuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "ClientDevice_userId_idx" ON "ClientDevice"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "SyncOperation_clientOperationId_key" ON "SyncOperation"("clientOperationId");

-- CreateIndex
CREATE INDEX "SyncOperation_userId_status_idx" ON "SyncOperation"("userId", "status");

-- CreateIndex
CREATE INDEX "SyncOperation_deviceId_createdAt_idx" ON "SyncOperation"("deviceId", "createdAt");

-- CreateIndex
CREATE INDEX "UserClub_clubId_role_idx" ON "UserClub"("clubId", "role");

-- AddForeignKey
ALTER TABLE "TrackDistance" ADD CONSTRAINT "TrackDistance_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSession" ADD CONSTRAINT "TrainingSession_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSession" ADD CONSTRAINT "TrainingSession_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSession" ADD CONSTRAINT "TrainingSession_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSession" ADD CONSTRAINT "TrainingSession_cancelledById_fkey" FOREIGN KEY ("cancelledById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRun" ADD CONSTRAINT "TrainingRun_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRun" ADD CONSTRAINT "TrainingRun_trackDistanceId_fkey" FOREIGN KEY ("trackDistanceId") REFERENCES "TrackDistance"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRunResult" ADD CONSTRAINT "TrainingRunResult_runId_fkey" FOREIGN KEY ("runId") REFERENCES "TrainingRun"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRunResult" ADD CONSTRAINT "TrainingRunResult_dogId_fkey" FOREIGN KEY ("dogId") REFERENCES "Dog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRunResult" ADD CONSTRAINT "TrainingRunResult_externalDogId_fkey" FOREIGN KEY ("externalDogId") REFERENCES "ExternalDog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRunResult" ADD CONSTRAINT "TrainingRunResult_removedById_fkey" FOREIGN KEY ("removedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintSet" ADD CONSTRAINT "TrainingSprintSet_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintResult" ADD CONSTRAINT "TrainingSprintResult_setId_fkey" FOREIGN KEY ("setId") REFERENCES "TrainingSprintSet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintResult" ADD CONSTRAINT "TrainingSprintResult_dogId_fkey" FOREIGN KEY ("dogId") REFERENCES "Dog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintResult" ADD CONSTRAINT "TrainingSprintResult_externalDogId_fkey" FOREIGN KEY ("externalDogId") REFERENCES "ExternalDog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintResult" ADD CONSTRAINT "TrainingSprintResult_removedById_fkey" FOREIGN KEY ("removedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintRepetition" ADD CONSTRAINT "TrainingSprintRepetition_sprintResultId_fkey" FOREIGN KEY ("sprintResultId") REFERENCES "TrainingSprintResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingActivityResult" ADD CONSTRAINT "TrainingActivityResult_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingActivityResult" ADD CONSTRAINT "TrainingActivityResult_dogId_fkey" FOREIGN KEY ("dogId") REFERENCES "Dog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingActivityResult" ADD CONSTRAINT "TrainingActivityResult_externalDogId_fkey" FOREIGN KEY ("externalDogId") REFERENCES "ExternalDog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingActivityResult" ADD CONSTRAINT "TrainingActivityResult_removedById_fkey" FOREIGN KEY ("removedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDog" ADD CONSTRAINT "ExternalDog_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDog" ADD CONSTRAINT "ExternalDog_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDogTransfer" ADD CONSTRAINT "ExternalDogTransfer_externalDogId_fkey" FOREIGN KEY ("externalDogId") REFERENCES "ExternalDog"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDogTransfer" ADD CONSTRAINT "ExternalDogTransfer_sourceClubId_fkey" FOREIGN KEY ("sourceClubId") REFERENCES "Club"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDogTransfer" ADD CONSTRAINT "ExternalDogTransfer_destinationClubId_fkey" FOREIGN KEY ("destinationClubId") REFERENCES "Club"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDogTransfer" ADD CONSTRAINT "ExternalDogTransfer_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExternalDogTransfer" ADD CONSTRAINT "ExternalDogTransfer_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferenceTimeVersion" ADD CONSTRAINT "ReferenceTimeVersion_publishedById_fkey" FOREIGN KEY ("publishedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferenceTime" ADD CONSTRAINT "ReferenceTime_versionId_fkey" FOREIGN KEY ("versionId") REFERENCES "ReferenceTimeVersion"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferenceTime" ADD CONSTRAINT "ReferenceTime_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "Track"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReferenceTime" ADD CONSTRAINT "ReferenceTime_trackDistanceId_fkey" FOREIGN KEY ("trackDistanceId") REFERENCES "TrackDistance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingResultRevision" ADD CONSTRAINT "TrainingResultRevision_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "TrainingRunResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingResultRevision" ADD CONSTRAINT "TrainingResultRevision_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingAuditLog" ADD CONSTRAINT "TrainingAuditLog_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingAuditLog" ADD CONSTRAINT "TrainingAuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientDevice" ADD CONSTRAINT "ClientDevice_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncOperation" ADD CONSTRAINT "SyncOperation_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SyncOperation" ADD CONSTRAINT "SyncOperation_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "ClientDevice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- ============================================================
-- CONTRAINTES D'INTEGRITE METIER - TRAININGS V2
-- ============================================================

-- Un resultat doit concerner exactement un chien interne
-- ou un chien externe.

ALTER TABLE "TrainingRunResult"
ADD CONSTRAINT "TrainingRunResult_exactly_one_dog_check"
CHECK (("dogId" IS NOT NULL) <> ("externalDogId" IS NOT NULL));

ALTER TABLE "TrainingSprintResult"
ADD CONSTRAINT "TrainingSprintResult_exactly_one_dog_check"
CHECK (("dogId" IS NOT NULL) <> ("externalDogId" IS NOT NULL));

ALTER TABLE "TrainingActivityResult"
ADD CONSTRAINT "TrainingActivityResult_exactly_one_dog_check"
CHECK (("dogId" IS NOT NULL) <> ("externalDogId" IS NOT NULL));


-- Motivations comprises entre 1 et 5.

ALTER TABLE "TrainingRunResult"
ADD CONSTRAINT "TrainingRunResult_motivation_range_check"
CHECK ("motivation" IS NULL OR "motivation" BETWEEN 1 AND 5);

ALTER TABLE "TrainingSprintResult"
ADD CONSTRAINT "TrainingSprintResult_motivation_range_check"
CHECK ("motivation" IS NULL OR "motivation" BETWEEN 1 AND 5);


-- Valeurs numeriques strictement positives.

ALTER TABLE "TrainingRun"
ADD CONSTRAINT "TrainingRun_positive_values_check"
CHECK ("runNumber" > 0 AND "distanceMeters" > 0);

ALTER TABLE "TrainingRunResult"
ADD CONSTRAINT "TrainingRunResult_positive_chrono_check"
CHECK ("chronoHundredths" IS NULL OR "chronoHundredths" > 0);

ALTER TABLE "TrackDistance"
ADD CONSTRAINT "TrackDistance_positive_distance_check"
CHECK ("distanceMeters" > 0);

ALTER TABLE "TrainingSprintSet"
ADD CONSTRAINT "TrainingSprintSet_positive_values_check"
CHECK (
  "setNumber" > 0
  AND "plannedRepetitions" > 0
  AND "distanceMeters" > 0
);

ALTER TABLE "TrainingSprintResult"
ADD CONSTRAINT "TrainingSprintResult_nonnegative_repetitions_check"
CHECK ("completedRepetitions" >= 0);

ALTER TABLE "TrainingSprintRepetition"
ADD CONSTRAINT "TrainingSprintRepetition_positive_values_check"
CHECK (
  "repetitionNumber" > 0
  AND ("chronoHundredths" IS NULL OR "chronoHundredths" > 0)
);

ALTER TABLE "TrainingActivityResult"
ADD CONSTRAINT "TrainingActivityResult_positive_values_check"
CHECK (
  ("distanceMeters" IS NULL OR "distanceMeters" > 0)
  AND ("durationSeconds" IS NULL OR "durationSeconds" > 0)
);


-- Unicite des participations actives au cynodrome.

CREATE UNIQUE INDEX "TrainingRunResult_active_internal_dog_key"
ON "TrainingRunResult" ("runId", "dogId")
WHERE "dogId" IS NOT NULL AND "removedAt" IS NULL;

CREATE UNIQUE INDEX "TrainingRunResult_active_external_dog_key"
ON "TrainingRunResult" ("runId", "externalDogId")
WHERE "externalDogId" IS NOT NULL AND "removedAt" IS NULL;


-- Unicite des participations actives au sprint.

CREATE UNIQUE INDEX "TrainingSprintResult_active_internal_dog_key"
ON "TrainingSprintResult" ("setId", "dogId")
WHERE "dogId" IS NOT NULL AND "removedAt" IS NULL;

CREATE UNIQUE INDEX "TrainingSprintResult_active_external_dog_key"
ON "TrainingSprintResult" ("setId", "externalDogId")
WHERE "externalDogId" IS NOT NULL AND "removedAt" IS NULL;


-- Unicite des participations actives au velo et a la marche.

CREATE UNIQUE INDEX "TrainingActivityResult_active_internal_dog_key"
ON "TrainingActivityResult" ("sessionId", "dogId")
WHERE "dogId" IS NOT NULL AND "removedAt" IS NULL;

CREATE UNIQUE INDEX "TrainingActivityResult_active_external_dog_key"
ON "TrainingActivityResult" ("sessionId", "externalDogId")
WHERE "externalDogId" IS NOT NULL AND "removedAt" IS NULL;
