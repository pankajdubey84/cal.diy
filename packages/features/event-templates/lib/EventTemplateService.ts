import { getDefaultLocations } from "@calcom/app-store/_utils/getDefaultLocations";
import { EventTypeRepository } from "@calcom/features/eventtypes/repositories/eventTypeRepository";
import type { PrismaClient } from "@calcom/prisma";
import { Prisma } from "@calcom/prisma/client";
import { EventTemplateScope, SchedulingType } from "@calcom/prisma/enums";
import type { EventTypeMetaDataSchema } from "@calcom/prisma/zod-utils";
import type { z } from "zod";

import {
  assertSharedTeamsInOrganization,
  assertTeamScopeAccess,
  canManageEventTemplate,
  canReadEventTemplate,
  resolveOrganizationIdForTeam,
  validateScopeOwnership,
} from "./authorizeEventTemplate";
import type {
  TApplyEventTemplateInput,
  TCreateEventTemplateInput,
  TListEventTemplatesInput,
  TUpdateEventTemplateInput,
} from "./schemas";

type EventTypeMetadata = z.infer<typeof EventTypeMetaDataSchema>;

const templateSelect = {
  id: true,
  title: true,
  description: true,
  instructions: true,
  attendeeMessaging: true,
  length: true,
  locations: true,
  bookingFields: true,
  metadata: true,
  scope: true,
  userId: true,
  teamId: true,
  organizationId: true,
  createdById: true,
  createdAt: true,
  updatedAt: true,
  teamShares: { select: { teamId: true } },
  team: { select: { id: true, name: true, slug: true } },
  organization: { select: { id: true, name: true, slug: true } },
} as const;

function buildTemplateMetadata(
  template: {
    instructions: string | null;
    attendeeMessaging: string | null;
    metadata: Prisma.JsonValue;
  },
  templateId: number
): EventTypeMetadata {
  const existing =
    template.metadata && typeof template.metadata === "object" && !Array.isArray(template.metadata)
      ? (template.metadata as EventTypeMetadata)
      : {};

  return {
    ...existing,
    eventTemplate: {
      templateId,
      instructions: template.instructions ?? undefined,
      attendeeMessaging: template.attendeeMessaging ?? undefined,
    },
  };
}

export class EventTemplateService {
  constructor(private readonly prisma: PrismaClient) {}

  async listAccessible(userId: number, input: TListEventTemplatesInput) {
    const memberships = await this.prisma.membership.findMany({
      where: { userId, accepted: true },
      select: { teamId: true },
    });
    const memberTeamIds = memberships.map((m) => m.teamId);

    const orgIds = await this.prisma.team
      .findMany({
        where: {
          id: { in: memberTeamIds },
          OR: [{ isOrganization: true }, { parentId: { not: null } }],
        },
        select: { id: true, isOrganization: true, parentId: true },
      })
      .then((teams) =>
        teams.map((t) => (t.isOrganization ? t.id : t.parentId)).filter((id): id is number => id != null)
      );

    const where: Prisma.EventTemplateWhereInput = {
      OR: [
        { scope: EventTemplateScope.PERSONAL, userId },
        { scope: EventTemplateScope.TEAM, teamId: { in: memberTeamIds } },
        { scope: EventTemplateScope.ORGANIZATION, organizationId: { in: orgIds } },
        {
          scope: EventTemplateScope.ORGANIZATION,
          teamShares: { some: { teamId: { in: memberTeamIds } } },
        },
      ],
    };

    if (input.teamId) {
      const orgId = await resolveOrganizationIdForTeam(this.prisma, input.teamId);
      where.AND = [
        {
          OR: [
            { scope: EventTemplateScope.TEAM, teamId: input.teamId },
            {
              scope: EventTemplateScope.ORGANIZATION,
              teamShares: { some: { teamId: input.teamId } },
            },
            ...(orgId
              ? [{ scope: EventTemplateScope.ORGANIZATION, organizationId: orgId }]
              : []),
          ],
        },
      ];
    }

    if (input.organizationId) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : where.AND ? [where.AND] : []),
        {
          OR: [
            { scope: EventTemplateScope.ORGANIZATION, organizationId: input.organizationId },
            {
              scope: EventTemplateScope.ORGANIZATION,
              teamShares: { some: { team: { parentId: input.organizationId } } },
            },
          ],
        },
      ];
    }

    const limit = input.limit;
    const cursor = input.cursor;

    const templates = await this.prisma.eventTemplate.findMany({
      where,
      select: templateSelect,
      orderBy: { updatedAt: "desc" },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
    });

    let nextCursor: number | undefined;
    if (templates.length > limit) {
      const next = templates.pop();
      nextCursor = next?.id;
    }

    return { templates, nextCursor };
  }

  async getById(userId: number, id: number) {
    const template = await this.prisma.eventTemplate.findUnique({
      where: { id },
      select: templateSelect,
    });
    if (!template || !(await canReadEventTemplate({ prisma: this.prisma, userId, template }))) {
      return null;
    }
    return template;
  }

  async create(userId: number, input: TCreateEventTemplateInput) {
    await this.validateScopeInput(userId, input.scope, input.teamId, input.organizationId);

    const ownership = validateScopeOwnership({
      scope: input.scope,
      userId,
      teamId: input.teamId,
      organizationId: input.organizationId,
    });

    if (input.scope === EventTemplateScope.ORGANIZATION && input.organizationId && input.sharedTeamIds) {
      await assertSharedTeamsInOrganization({
        prisma: this.prisma,
        organizationId: input.organizationId,
        sharedTeamIds: input.sharedTeamIds,
      });
    }

    return this.prisma.eventTemplate.create({
      data: {
        title: input.title,
        description: input.description ?? null,
        instructions: input.instructions ?? null,
        attendeeMessaging: input.attendeeMessaging ?? null,
        length: input.length,
        locations: input.locations ?? Prisma.DbNull,
        scope: input.scope,
        userId: ownership.userId,
        teamId: ownership.teamId,
        organizationId: ownership.organizationId,
        createdById: userId,
        teamShares: input.sharedTeamIds?.length
          ? {
              create: input.sharedTeamIds.map((teamId) => ({ teamId })),
            }
          : undefined,
      },
      select: templateSelect,
    });
  }

  async update(userId: number, input: TUpdateEventTemplateInput) {
    const existing = await this.prisma.eventTemplate.findUnique({
      where: { id: input.id },
      select: templateSelect,
    });
    if (!existing || !(await canManageEventTemplate({ prisma: this.prisma, userId, template: existing }))) {
      return null;
    }

    const scope = input.scope ?? existing.scope;
    const teamId = input.teamId !== undefined ? input.teamId : existing.teamId;
    const organizationId =
      input.organizationId !== undefined ? input.organizationId : existing.organizationId;

    await this.validateScopeInput(userId, scope, teamId ?? undefined, organizationId ?? undefined);

    const ownership = validateScopeOwnership({
      scope,
      userId,
      teamId,
      organizationId,
    });

    if (scope === EventTemplateScope.ORGANIZATION && ownership.organizationId && input.sharedTeamIds) {
      await assertSharedTeamsInOrganization({
        prisma: this.prisma,
        organizationId: ownership.organizationId,
        sharedTeamIds: input.sharedTeamIds,
      });
    }

    if (input.sharedTeamIds) {
      await this.prisma.eventTemplateTeamShare.deleteMany({
        where: { eventTemplateId: input.id },
      });
    }

    return this.prisma.eventTemplate.update({
      where: { id: input.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.instructions !== undefined ? { instructions: input.instructions } : {}),
        ...(input.attendeeMessaging !== undefined ? { attendeeMessaging: input.attendeeMessaging } : {}),
        ...(input.length !== undefined ? { length: input.length } : {}),
        ...(input.locations !== undefined
          ? { locations: input.locations === null ? Prisma.DbNull : input.locations }
          : {}),
        scope,
        userId: ownership.userId,
        teamId: ownership.teamId,
        organizationId: ownership.organizationId,
        ...(input.sharedTeamIds
          ? {
              teamShares: {
                create: input.sharedTeamIds.map((sharedTeamId) => ({ teamId: sharedTeamId })),
              },
            }
          : {}),
      },
      select: templateSelect,
    });
  }

  async delete(userId: number, id: number) {
    const existing = await this.prisma.eventTemplate.findUnique({
      where: { id },
      select: templateSelect,
    });
    if (!existing || !(await canManageEventTemplate({ prisma: this.prisma, userId, template: existing }))) {
      return false;
    }
    await this.prisma.eventTemplate.delete({ where: { id } });
    return true;
  }

  async apply(
    user: { id: number; email: string; metadata: Prisma.JsonValue },
    input: TApplyEventTemplateInput,
    profileId: number | null
  ) {
    const userId = user.id;
    const template = await this.getById(userId, input.templateId);
    if (!template) {
      return null;
    }

    const locations =
      template.locations && Array.isArray(template.locations) && template.locations.length > 0
        ? template.locations
        : await getDefaultLocations(user);

    const metadata = buildTemplateMetadata(template, template.id);
    const description = [template.description, template.attendeeMessaging].filter(Boolean).join("\n\n") || null;

    const eventTypeRepo = new EventTypeRepository(this.prisma);
    const eventType = await eventTypeRepo.create({
      title: input.title,
      slug: input.slug,
      description,
      length: template.length,
      locations,
      metadata: metadata as Prisma.InputJsonValue,
      bookingFields:
        template.bookingFields === null ? undefined : (template.bookingFields as Prisma.InputJsonValue),
      userId: input.teamId ? undefined : userId,
      teamId: input.teamId,
      profileId: profileId ?? undefined,
      schedulingType: input.teamId ? (input.schedulingType ?? SchedulingType.COLLECTIVE) : undefined,
      users: input.teamId ? undefined : { connect: { id: userId } },
    });

    return { eventType, template };
  }

  private async validateScopeInput(
    userId: number,
    scope: EventTemplateScope,
    teamId?: number,
    organizationId?: number
  ) {
    if (scope === EventTemplateScope.TEAM && teamId) {
      await assertTeamScopeAccess({
        prisma: this.prisma,
        userId,
        teamId,
        requireAdmin: true,
      });
    }
    if (scope === EventTemplateScope.ORGANIZATION && organizationId) {
      await assertTeamScopeAccess({
        prisma: this.prisma,
        userId,
        teamId: organizationId,
        requireAdmin: true,
      });
    }
  }
}
