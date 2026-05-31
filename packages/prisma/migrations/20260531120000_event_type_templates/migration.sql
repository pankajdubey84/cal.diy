-- CreateEnum
CREATE TYPE "EventTypeTemplateScope" AS ENUM ('USER', 'TEAM', 'ORGANIZATION');

-- CreateTable
CREATE TABLE "EventTypeTemplate" (
    "id" SERIAL NOT NULL,
    "uuid" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "instructions" TEXT,
    "attendeeMessaging" JSONB,
    "length" INTEGER NOT NULL DEFAULT 30,
    "locations" JSONB,
    "metadata" JSONB,
    "scope" "EventTypeTemplateScope" NOT NULL,
    "teamId" INTEGER,
    "organizationId" INTEGER,
    "createdById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventTypeTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EventTypeTemplate_uuid_key" ON "EventTypeTemplate"("uuid");

-- CreateIndex
CREATE INDEX "EventTypeTemplate_teamId_idx" ON "EventTypeTemplate"("teamId");

-- CreateIndex
CREATE INDEX "EventTypeTemplate_organizationId_idx" ON "EventTypeTemplate"("organizationId");

-- CreateIndex
CREATE INDEX "EventTypeTemplate_createdById_idx" ON "EventTypeTemplate"("createdById");

-- CreateIndex
CREATE INDEX "EventTypeTemplate_scope_idx" ON "EventTypeTemplate"("scope");

-- AddForeignKey
ALTER TABLE "EventTypeTemplate" ADD CONSTRAINT "EventTypeTemplate_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTypeTemplate" ADD CONSTRAINT "EventTypeTemplate_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTypeTemplate" ADD CONSTRAINT "EventTypeTemplate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
