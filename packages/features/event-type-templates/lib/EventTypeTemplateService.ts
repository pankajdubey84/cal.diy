import { getEventTypeDataFromTemplate } from "@calcom/features/event-type-templates/lib/applyEventTypeTemplate";
import type {
  TEventTypeTemplateCreate,
  TEventTypeTemplateUpdate,
} from "@calcom/features/event-type-templates/lib/schemas";
import prisma from "@calcom/prisma";
import type { Prisma } from "@calcom/prisma/client";
import { EventTypeTemplateScope, MembershipRole } from "@calcom/prisma/enums";
import { TRPCError } from "@trpc/server";

type MembershipCheck = {
  userId: number;
  teamId: number;
  roles?: MembershipRole[];
};

export class EventTypeTemplateService {
  static async getMembership({ userId, teamId, roles }: MembershipCheck) {
    return prisma.membership.findUnique({
      where: { userId_teamId: { userId, teamId } },
      select: { role: true },
    }).then((m) => {
      if (!m) return null;
      if (roles && !roles.includes(m.role)) return null;
      return m;
    });
  }

  static async assertCanManageTemplate(userId: number, input: TEventTypeTemplateCreate | TEventTypeTemplateUpdate) {
    const scope = input.scope;
    if (!scope) return;

    if (scope === EventTypeTemplateScope.USER) {
      return;
    }

    if (scope === EventTypeTemplateScope.TEAM) {
      const teamId = input.teamId;
      if (!teamId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "team_required_for_team_template" });
      }
      const membership = await this.getMembership({
        userId,
        teamId,
        roles: [MembershipRole.ADMIN, MembershipRole.OWNER],
      });
      if (!membership) {
        throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_manage_forbidden" });
      }
      return;
    }

    if (scope === EventTypeTemplateScope.ORGANIZATION) {
      const organizationId = input.organizationId;
      if (!organizationId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "organization_required_for_org_template" });
      }
      const membership = await this.getMembership({
        userId,
        teamId: organizationId,
        roles: [MembershipRole.ADMIN, MembershipRole.OWNER],
      });
      if (!membership) {
        throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_manage_forbidden" });
      }
    }
  }

  static async assertCanAccessTemplate(userId: number, templateId: number) {
    const template = await prisma.eventTypeTemplate.findUnique({
      where: { id: templateId },
    });

    if (!template) {
      throw new TRPCError({ code: "NOT_FOUND", message: "event_type_template_not_found" });
    }

    if (template.scope === EventTypeTemplateScope.USER) {
      if (template.createdById !== userId) {
        throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_access_forbidden" });
      }
      return template;
    }

    if (template.scope === EventTypeTemplateScope.TEAM && template.teamId) {
      const membership = await this.getMembership({ userId, teamId: template.teamId });
      if (!membership) {
        throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_access_forbidden" });
      }
      return template;
    }

    if (template.scope === EventTypeTemplateScope.ORGANIZATION && template.organizationId) {
      const orgMembership = await this.getMembership({
        userId,
        teamId: template.organizationId,
      });
      if (orgMembership) return template;

      const childTeamMembership = await prisma.membership.findFirst({
        where: {
          userId,
          team: { parentId: template.organizationId },
        },
      });
      if (!childTeamMembership) {
        throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_access_forbidden" });
      }
    }

    return template;
  }

  static buildListWhere(
    userId: number,
    organizationId: number | null | undefined,
    teamIds: number[],
    filters?: { teamId?: number | null; organizationId?: number | null; scope?: EventTypeTemplateScope }
  ): Prisma.EventTypeTemplateWhereInput {
    const orConditions: Prisma.EventTypeTemplateWhereInput[] = [
      { scope: EventTypeTemplateScope.USER, createdById: userId },
    ];

    if (teamIds.length > 0) {
      orConditions.push({
        scope: EventTypeTemplateScope.TEAM,
        teamId: { in: teamIds },
      });
    }

    if (organizationId) {
      orConditions.push({
        scope: EventTypeTemplateScope.ORGANIZATION,
        organizationId,
      });
    }

    const where: Prisma.EventTypeTemplateWhereInput = { OR: orConditions };

    if (filters?.scope) {
      where.scope = filters.scope;
    }
    if (filters?.teamId) {
      where.teamId = filters.teamId;
    }
    if (filters?.organizationId) {
      where.organizationId = filters.organizationId;
    }

    return where;
  }

  static async listAccessible(
    userId: number,
    organizationId: number | null | undefined,
    filters?: { teamId?: number | null; organizationId?: number | null; scope?: EventTypeTemplateScope }
  ) {
    const memberships = await prisma.membership.findMany({
      where: { userId },
      select: { teamId: true },
    });
    const teamIds = memberships.map((m) => m.teamId);

    return prisma.eventTypeTemplate.findMany({
      where: this.buildListWhere(userId, organizationId, teamIds, filters),
      orderBy: { updatedAt: "desc" },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
        team: { select: { id: true, name: true, slug: true } },
        organization: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  static async create(userId: number, input: TEventTypeTemplateCreate) {
    await this.assertCanManageTemplate(userId, input);

    return prisma.eventTypeTemplate.create({
      data: {
        name: input.name,
        description: input.description,
        instructions: input.instructions,
        attendeeMessaging: input.attendeeMessaging ?? undefined,
        length: input.length,
        locations: input.locations ?? undefined,
        metadata: input.metadata ?? undefined,
        scope: input.scope,
        teamId: input.teamId,
        organizationId: input.organizationId,
        createdById: userId,
      },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
        team: { select: { id: true, name: true, slug: true } },
        organization: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  static async update(userId: number, input: TEventTypeTemplateUpdate) {
    const existing = await this.assertCanAccessTemplate(userId, input.id);
    await this.assertCanManageTemplate(userId, {
      ...existing,
      ...input,
      scope: input.scope ?? existing.scope,
      teamId: input.teamId !== undefined ? input.teamId : existing.teamId,
      organizationId:
        input.organizationId !== undefined ? input.organizationId : existing.organizationId,
    });

    const isOwner = existing.createdById === userId;
    const isTeamOrOrgAdmin =
      existing.scope !== EventTypeTemplateScope.USER
        ? await (async () => {
            const teamId = existing.teamId ?? existing.organizationId;
            if (!teamId) return false;
            const membership = await this.getMembership({
              userId,
              teamId,
              roles: [MembershipRole.ADMIN, MembershipRole.OWNER],
            });
            return !!membership;
          })()
        : false;

    if (!isOwner && !isTeamOrOrgAdmin) {
      throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_manage_forbidden" });
    }

    return prisma.eventTypeTemplate.update({
      where: { id: input.id },
      data: {
        name: input.name,
        description: input.description,
        instructions: input.instructions,
        attendeeMessaging: input.attendeeMessaging ?? undefined,
        length: input.length,
        locations: input.locations ?? undefined,
        metadata: input.metadata ?? undefined,
        scope: input.scope,
        teamId: input.teamId,
        organizationId: input.organizationId,
      },
      include: {
        createdBy: { select: { id: true, name: true, username: true } },
        team: { select: { id: true, name: true, slug: true } },
        organization: { select: { id: true, name: true, slug: true } },
      },
    });
  }

  static async delete(userId: number, templateId: number) {
    const existing = await this.assertCanAccessTemplate(userId, templateId);
    await this.assertCanManageTemplate(userId, existing);

    if (existing.createdById !== userId && existing.scope === EventTypeTemplateScope.USER) {
      throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_manage_forbidden" });
    }

    return prisma.eventTypeTemplate.delete({ where: { id: templateId } });
  }

  static async applyToEventType(userId: number, templateId: number, eventTypeId: number) {
    const template = await this.assertCanAccessTemplate(userId, templateId);

    const eventType = await prisma.eventType.findUnique({
      where: { id: eventTypeId },
      include: {
        users: { select: { id: true } },
        team: { select: { id: true } },
      },
    });

    if (!eventType) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Event type not found" });
    }

    const isOwner = eventType.userId === userId || eventType.users.some((u) => u.id === userId);
    if (!isOwner && eventType.teamId) {
      const membership = await this.getMembership({ userId, teamId: eventType.teamId });
      if (!membership) {
        throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_apply_forbidden" });
      }
    } else if (!isOwner) {
      throw new TRPCError({ code: "FORBIDDEN", message: "event_type_template_apply_forbidden" });
    }

    const templateData = getEventTypeDataFromTemplate(template);

    return prisma.eventType.update({
      where: { id: eventTypeId },
      data: {
        description: templateData.description,
        length: templateData.length,
        locations: templateData.locations as Prisma.InputJsonValue,
        metadata: templateData.metadata,
      },
    });
  }
}
