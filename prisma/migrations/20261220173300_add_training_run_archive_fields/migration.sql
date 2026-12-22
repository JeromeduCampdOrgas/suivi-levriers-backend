-- Add archive metadata to TrainingRun.
ALTER TABLE "TrainingRun"
ADD COLUMN "archivedAt" TIMESTAMP(3),
ADD COLUMN "archivedById" TEXT,
ADD COLUMN "archiveReason" TEXT;

-- CreateIndex
CREATE INDEX "TrainingRun_archivedAt_idx"
ON "TrainingRun"("archivedAt");
