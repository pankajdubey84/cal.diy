import type { PrismaClient } from "@calcom/prisma";
import { Prisma } from "@calcom/prisma/client";

import type {
  IBookingAuditRepository,
  BookingAuditCreateInput,
  BookingAuditWithActor,
  BookingAuditWithFullActor,
  FindForOrganizationParams,
} from "./IBookingAuditRepository";
import { BookingAuditContextSchema } from "../dto/types";
import { organizationBookingAuditExistsSql } from "./organizationAuditQuery";

type Dependencies = {
  prismaClient: PrismaClient;
};

/**
 * Safe actor fields to expose in audit logs
 * Excludes PII fields like email and phone that aren't needed for display
 */
const safeActorSelect = {
  id: true,
  type: true,
  userUuid: true,
  attendeeId: true,
  credentialId: true,
  name: true,
  createdAt: true,
} as const;

const exportActorSelect = {
  ...safeActorSelect,
  email: true,
  phone: true,
} as const;

const safeBookingAuditSelect = {
  id: true,
  bookingUid: true,
  actorId: true,
  action: true,
  type: true,
  timestamp: true,
  source: true,
  operationId: true,
  data: true,
  context: true,
  createdAt: true,
  updatedAt: true,
} as const;

export class PrismaBookingAuditRepository implements IBookingAuditRepository {
  constructor(private readonly deps: Dependencies) {}

  private parsed<T extends { context: Prisma.JsonValue }>(auditLog: T) {
    return {
      ...auditLog,
      context: auditLog.context ? BookingAuditContextSchema.parse(auditLog.context) : null,
    };
  }

  async create(bookingAudit: BookingAuditCreateInput) {
    const created = await this.deps.prismaClient.bookingAudit.create({
      data: {
        bookingUid: bookingAudit.bookingUid,
        actorId: bookingAudit.actorId,
        action: bookingAudit.action,
        type: bookingAudit.type,
        timestamp: bookingAudit.timestamp,
        source: bookingAudit.source,
        operationId: bookingAudit.operationId,
        data: bookingAudit.data === null ? undefined : bookingAudit.data,
        context: bookingAudit.context ?? undefined,
      },
    });

    return this.parsed(created);
  }

  async createMany(bookingAudits: BookingAuditCreateInput[]) {
    const result = await this.deps.prismaClient.bookingAudit.createMany({
      data: bookingAudits.map((bookingAudit) => ({
        bookingUid: bookingAudit.bookingUid,
        actorId: bookingAudit.actorId,
        action: bookingAudit.action,
        type: bookingAudit.type,
        timestamp: bookingAudit.timestamp,
        source: bookingAudit.source,
        operationId: bookingAudit.operationId,
        data: bookingAudit.data === null ? undefined : bookingAudit.data,
        context: bookingAudit.context === undefined ? undefined : bookingAudit.context,
      })),
    });
    return { count: result.count };
  }

  async findAllForBooking(bookingUid: string): Promise<BookingAuditWithActor[]> {
    const results = await this.deps.prismaClient.bookingAudit.findMany({
      where: {
        bookingUid,
      },
      select: {
        ...safeBookingAuditSelect,
        actor: {
          select: safeActorSelect,
        },
      },
      orderBy: {
        timestamp: "desc",
      },
    });

    return results.map(this.parsed);
  }

  async findRescheduledLogsOfBooking(bookingUid: string): Promise<BookingAuditWithActor[]> {
    const results = await this.deps.prismaClient.bookingAudit.findMany({
      where: {
        bookingUid,
        action: "RESCHEDULED",
      },
      select: {
        ...safeBookingAuditSelect,
        actor: {
          select: safeActorSelect,
        },
      },
      orderBy: { timestamp: "desc" },
    });

    return results.map(this.parsed);
  }

  async findForOrganization({
    organizationId,
    fromDate,
    toDate,
    actions,
    limit,
    offset,
  }: FindForOrganizationParams): Promise<{
    auditLogs: BookingAuditWithFullActor[];
    totalCount: number;
  }> {
    const orgScopeSql = organizationBookingAuditExistsSql(organizationId);
    const actionFilterSql =
      actions && actions.length > 0
        ? Prisma.sql`AND ba.action IN (${Prisma.join(
            actions.map((action) => Prisma.sql`${action}::"BookingAuditAction"`)
          )})`
        : Prisma.empty;

    const [{ count }] = await this.deps.prismaClient.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*)::bigint AS count
      FROM "BookingAudit" ba
      WHERE ba.timestamp >= ${fromDate}
        AND ba.timestamp <= ${toDate}
        ${actionFilterSql}
        AND ${orgScopeSql}
    `;

    const idRows = await this.deps.prismaClient.$queryRaw<{ id: string }[]>`
      SELECT ba.id
      FROM "BookingAudit" ba
      WHERE ba.timestamp >= ${fromDate}
        AND ba.timestamp <= ${toDate}
        ${actionFilterSql}
        AND ${orgScopeSql}
      ORDER BY ba.timestamp DESC
      LIMIT ${limit}
      OFFSET ${offset}
    `;

    if (idRows.length === 0) {
      return { auditLogs: [], totalCount: Number(count) };
    }

    const results = await this.deps.prismaClient.bookingAudit.findMany({
      where: {
        id: { in: idRows.map((row) => row.id) },
      },
      select: {
        ...safeBookingAuditSelect,
        actor: {
          select: exportActorSelect,
        },
      },
      orderBy: { timestamp: "desc" },
    });

    return {
      auditLogs: results.map(this.parsed) as BookingAuditWithFullActor[],
      totalCount: Number(count),
    };
  }
}
