import type { PrismaClient } from "@calcom/prisma";
import { Prisma } from "@calcom/prisma/client";

import type {
  IBookingAuditRepository,
  BookingAuditCreateInput,
  BookingAuditWithActor,
  FindForOrganizationExportParams,
  OrganizationAuditExportRecord,
} from "./IBookingAuditRepository";
import { BookingAuditContextSchema } from "../dto/types";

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

  async findForOrganizationExport(
    params: FindForOrganizationExportParams
  ): Promise<{ records: OrganizationAuditExportRecord[]; totalCount: number }> {
    const { organizationTeamIds, afterTimestamp, beforeTimestamp, limit, offset, bookingUid } = params;

    if (organizationTeamIds.length === 0) {
      return { records: [], totalCount: 0 };
    }

    const teamIdsSql = Prisma.join(organizationTeamIds);
    const bookingUidFilter = bookingUid
      ? Prisma.sql`AND ba."bookingUid" = ${bookingUid}`
      : Prisma.empty;

    const scopeWhere = Prisma.sql`
      ba.timestamp >= ${afterTimestamp}
      AND ba.timestamp <= ${beforeTimestamp}
      AND (
        b."userId" IN (
          SELECT "userId" FROM "Membership"
          WHERE "teamId" IN (${teamIdsSql}) AND accepted = true
        )
        OR b."eventTypeId" IN (
          SELECT id FROM "EventType" WHERE "teamId" IN (${teamIdsSql})
        )
      )
      ${bookingUidFilter}
    `;

    type RawExportRow = {
      id: string;
      bookingUid: string;
      action: OrganizationAuditExportRecord["action"];
      type: OrganizationAuditExportRecord["type"];
      timestamp: Date;
      source: OrganizationAuditExportRecord["source"];
      operationId: string;
      data: Prisma.JsonValue;
      context: Prisma.JsonValue;
      actorId: string;
      actorType: OrganizationAuditExportRecord["actor"]["type"];
      actorUserUuid: string | null;
      actorAttendeeId: number | null;
      actorCredentialId: number | null;
      actorName: string | null;
      actorEmail: string | null;
      actorCreatedAt: Date;
    };

    const [countResult, rows] = await Promise.all([
      this.deps.prismaClient.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*)::bigint as count
        FROM "BookingAudit" ba
        INNER JOIN "Booking" b ON b.uid = ba."bookingUid"
        WHERE ${scopeWhere}
      `,
      this.deps.prismaClient.$queryRaw<RawExportRow[]>`
        SELECT
          ba.id,
          ba."bookingUid",
          ba.action,
          ba.type,
          ba.timestamp,
          ba.source,
          ba."operationId",
          ba.data,
          ba.context,
          aa.id as "actorId",
          aa.type as "actorType",
          aa."userUuid" as "actorUserUuid",
          aa."attendeeId" as "actorAttendeeId",
          aa."credentialId" as "actorCredentialId",
          aa.name as "actorName",
          aa.email as "actorEmail",
          aa."createdAt" as "actorCreatedAt"
        FROM "BookingAudit" ba
        INNER JOIN "Booking" b ON b.uid = ba."bookingUid"
        INNER JOIN "AuditActor" aa ON aa.id = ba."actorId"
        WHERE ${scopeWhere}
        ORDER BY ba.timestamp DESC
        LIMIT ${limit}
        OFFSET ${offset}
      `,
    ]);

    const records: OrganizationAuditExportRecord[] = rows.map((row) => ({
      id: row.id,
      bookingUid: row.bookingUid,
      action: row.action,
      type: row.type,
      timestamp: row.timestamp,
      source: row.source,
      operationId: row.operationId,
      data: row.data,
      context: row.context ? BookingAuditContextSchema.parse(row.context) : null,
      actor: {
        id: row.actorId,
        type: row.actorType,
        userUuid: row.actorUserUuid,
        attendeeId: row.actorAttendeeId,
        credentialId: row.actorCredentialId,
        name: row.actorName,
        email: row.actorEmail,
        createdAt: row.actorCreatedAt,
      },
    }));

    return {
      records,
      totalCount: Number(countResult[0]?.count ?? 0),
    };
  }
}
