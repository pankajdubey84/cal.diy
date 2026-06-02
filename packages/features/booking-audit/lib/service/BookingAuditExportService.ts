import type { PrismaClient } from "@calcom/prisma/client";

import type {
  FindForOrganizationExportParams,
  IBookingAuditRepository,
  OrganizationAuditExportRecord,
} from "../repository/IBookingAuditRepository";

export type OrganizationAuditExportRow = {
  id: string;
  bookingUid: string;
  action: string;
  type: string;
  timestamp: string;
  source: string;
  operationId: string;
  actorId: string;
  actorType: string;
  actorName: string;
  actorEmail: string;
  actorUserUuid: string;
  impersonatedBy: string;
  data: string;
  context: string;
};

const MAX_EXPORT_RANGE_DAYS = 365;
const MAX_PAGE_SIZE = 100;

export type ExportOrganizationAuditLogsParams = {
  organizationId: number;
  afterTimestamp: Date;
  beforeTimestamp: Date;
  limit: number;
  offset: number;
  bookingUid?: string;
};

interface BookingAuditExportServiceDeps {
  bookingAuditRepository: IBookingAuditRepository;
  prismaClient: PrismaClient;
}

export class BookingAuditExportService {
  private readonly bookingAuditRepository: IBookingAuditRepository;
  private readonly prismaClient: PrismaClient;

  constructor(deps: BookingAuditExportServiceDeps) {
    this.bookingAuditRepository = deps.bookingAuditRepository;
    this.prismaClient = deps.prismaClient;
  }

  validateDateRange(afterTimestamp: Date, beforeTimestamp: Date): void {
    if (beforeTimestamp < afterTimestamp) {
      throw new Error("INVALID_DATE_RANGE");
    }

    const rangeMs = beforeTimestamp.getTime() - afterTimestamp.getTime();
    const maxRangeMs = MAX_EXPORT_RANGE_DAYS * 24 * 60 * 60 * 1000;
    if (rangeMs > maxRangeMs) {
      throw new Error("DATE_RANGE_TOO_LARGE");
    }
  }

  clampPageSize(limit: number): number {
    if (limit <= 0) {
      return 50;
    }
    return Math.min(limit, MAX_PAGE_SIZE);
  }

  async getOrganizationTeamIds(organizationId: number): Promise<number[]> {
    const childTeams = await this.prismaClient.team.findMany({
      where: { parentId: organizationId },
      select: { id: true },
    });

    return [organizationId, ...childTeams.map((team) => team.id)];
  }

  async exportOrganizationAuditLogs(params: ExportOrganizationAuditLogsParams): Promise<{
    records: OrganizationAuditExportRow[];
    totalCount: number;
  }> {
    this.validateDateRange(params.afterTimestamp, params.beforeTimestamp);

    const limit = this.clampPageSize(params.limit);
    const organizationTeamIds = await this.getOrganizationTeamIds(params.organizationId);

    const queryParams: FindForOrganizationExportParams = {
      organizationTeamIds,
      afterTimestamp: params.afterTimestamp,
      beforeTimestamp: params.beforeTimestamp,
      limit,
      offset: params.offset,
      bookingUid: params.bookingUid,
    };

    const { records, totalCount } =
      await this.bookingAuditRepository.findForOrganizationExport(queryParams);

    return {
      records: records.map((record) => this.toExportRow(record)),
      totalCount,
    };
  }

  private toExportRow(record: OrganizationAuditExportRecord): OrganizationAuditExportRow {
    return {
      id: record.id,
      bookingUid: record.bookingUid,
      action: record.action,
      type: record.type,
      timestamp: record.timestamp.toISOString(),
      source: record.source,
      operationId: record.operationId,
      actorId: record.actor.id,
      actorType: record.actor.type,
      actorName: record.actor.name ?? "",
      actorEmail: record.actor.email ?? "",
      actorUserUuid: record.actor.userUuid ?? "",
      impersonatedBy: record.context?.impersonatedBy ?? "",
      data: JSON.stringify(record.data ?? null),
      context: JSON.stringify(record.context ?? null),
    };
  }
}
