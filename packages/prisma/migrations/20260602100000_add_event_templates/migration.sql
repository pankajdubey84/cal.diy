-- CreateEnum
CREATE TYPE "EventTemplateScope" AS ENUM ('PERSONAL', 'TEAM', 'ORGANIZATION');

-- CreateTable
CREATE TABLE "EventTemplate" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "instructions" TEXT,
    "attendeeMessaging" TEXT,
    "length" INTEGER NOT NULL DEFAULT 30,
    "locations" JSONB,
    "bookingFields" JSONB,
    "metadata" JSONB,
    "scope" "EventTemplateScope" NOT NULL DEFAULT 'PERSONAL',
    "userId" INTEGER,
    "teamId" INTEGER,
    "organizationId" INTEGER,
    "createdById" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EventTemplateTeamShare" (
    "id" SERIAL NOT NULL,
    "eventTemplateId" INTEGER NOT NULL,
    "teamId" INTEGER NOT NULL,

    CONSTRAINT "EventTemplateTeamShare_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EventTemplate_userId_idx" ON "EventTemplate"("userId");

-- CreateIndex
CREATE INDEX "EventTemplate_teamId_idx" ON "EventTemplate"("teamId");

-- CreateIndex
CREATE INDEX "EventTemplate_organizationId_idx" ON "EventTemplate"("organizationId");

-- CreateIndex
CREATE INDEX "EventTemplate_createdById_idx" ON "EventTemplate"("createdById");

-- CreateIndex
CREATE INDEX "EventTemplate_scope_idx" ON "EventTemplate"("scope");

-- CreateIndex
CREATE INDEX "EventTemplateTeamShare_eventTemplateId_idx" ON "EventTemplateTeamShare"("eventTemplateId");

-- CreateIndex
CREATE INDEX "EventTemplateTeamShare_teamId_idx" ON "EventTemplateTeamShare"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "EventTemplateTeamShare_eventTemplateId_teamId_key" ON "EventTemplateTeamShare"("eventTemplateId", "teamId");

-- AddForeignKey
ALTER TABLE "EventTemplate" ADD CONSTRAINT "EventTemplate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTemplate" ADD CONSTRAINT "EventTemplate_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTemplate" ADD CONSTRAINT "EventTemplate_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTemplate" ADD CONSTRAINT "EventTemplate_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTemplateTeamShare" ADD CONSTRAINT "EventTemplateTeamShare_eventTemplateId_fkey" FOREIGN KEY ("eventTemplateId") REFERENCES "EventTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EventTemplateTeamShare" ADD CONSTRAINT "EventTemplateTeamShare_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
