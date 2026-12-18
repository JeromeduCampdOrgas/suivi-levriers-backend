-- DropForeignKey
ALTER TABLE "TrainingRun" DROP CONSTRAINT "TrainingRun_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "TrainingRunResult" DROP CONSTRAINT "TrainingRunResult_runId_fkey";

-- DropForeignKey
ALTER TABLE "TrainingSprintSet" DROP CONSTRAINT "TrainingSprintSet_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "TrainingSprintResult" DROP CONSTRAINT "TrainingSprintResult_setId_fkey";

-- DropForeignKey
ALTER TABLE "TrainingSprintRepetition" DROP CONSTRAINT "TrainingSprintRepetition_sprintResultId_fkey";

-- DropForeignKey
ALTER TABLE "TrainingActivityResult" DROP CONSTRAINT "TrainingActivityResult_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "TrainingResultRevision" DROP CONSTRAINT "TrainingResultRevision_resultId_fkey";

-- AddForeignKey
ALTER TABLE "TrainingRun" ADD CONSTRAINT "TrainingRun_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingRunResult" ADD CONSTRAINT "TrainingRunResult_runId_fkey" FOREIGN KEY ("runId") REFERENCES "TrainingRun"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintSet" ADD CONSTRAINT "TrainingSprintSet_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintResult" ADD CONSTRAINT "TrainingSprintResult_setId_fkey" FOREIGN KEY ("setId") REFERENCES "TrainingSprintSet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingSprintRepetition" ADD CONSTRAINT "TrainingSprintRepetition_sprintResultId_fkey" FOREIGN KEY ("sprintResultId") REFERENCES "TrainingSprintResult"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingActivityResult" ADD CONSTRAINT "TrainingActivityResult_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "TrainingSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TrainingResultRevision" ADD CONSTRAINT "TrainingResultRevision_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "TrainingRunResult"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

