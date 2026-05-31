import type { BookingRepository } from "@calcom/features/bookings/repositories/BookingRepository";
import type { IAttendeeRepository } from "@calcom/features/bookings/repositories/IAttendeeRepository";
import type { CredentialRepository } from "@calcom/features/credentials/repositories/CredentialRepository";
import type { UserRepository } from "@calcom/features/users/repositories/UserRepository";
import { safeStringify } from "@calcom/lib/safeStringify";

import type { AuditActorType } from "../repository/IAuditActorRepository";
import type {
  BookingAuditAction,
  BookingAuditType,
  BookingAuditWithFullActor,
  IBookingAuditRepository,
} from "../repository/IBookingAuditRepository";
import type { ActionSource } from "../types/actionSource";
import { enrichActor, getActorDataRequirements } from "./ActorStrategies";
import { type DataRequirements, EnrichmentDataStore } from "./EnrichmentDataStore";

export type OrganizationAuditExportRecord = {
  id: string;
  bookingUid: string;
  bookingTitle: string | null;
  bookingOwnerEmail: string | null;
  timestamp: string;
  createdAt: string;
  type: BookingAuditType;
  action: BookingAuditAction;
  source: ActionSource;
  operationId: string;
  actorId: string;
  actorType: AuditActorType;
  actorName: string | null;
  actorEmail: string | null;
  actorPhone: string | null;
  impersonatedByUserUuid: string | null;
  data: string | null;
  context: string | null;
};

interface OrganizationAuditExportServiceDeps {
  bookingAuditRepository: IBookingAuditRepository;
  bookingRepository: BookingRepository;
  userRepository: UserRepository;
  attendeeRepository: IAttendeeRepository;
  credentialRepository: CredentialRepository;
}

type ExportParams = {
  organizationId: number;
  fromDate: Date;
  toDate: Date;
  actions?: BookingAuditAction[];
  limit: number;
  offset: number;
};

export class OrganizationAuditExportService {
  private readonly bookingAuditRepository: IBookingAuditRepository;
  private readonly bookingRepository: BookingRepository;
  private readonly userRepository: UserRepository;
  private readonly attendeeRepository: IAttendeeRepository;
  private readonly credentialRepository: CredentialRepository;

  constructor(deps: OrganizationAuditExportServiceDeps) {
    this.bookingAuditRepository = deps.bookingAuditRepository;
    this.bookingRepository = deps.bookingRepository;
    this.userRepository = deps.userRepository;
    this.attendeeRepository = deps.attendeeRepository;
    this.credentialRepository = deps.credentialRepository;
  }

  async exportAuditLogs(params: ExportParams): Promise<{
    records: OrganizationAuditExportRecord[];
    totalCount: number;
  }> {
    const { auditLogs, totalCount } = await this.bookingAuditRepository.findForOrganization(params);

    if (auditLogs.length === 0) {
      return { records: [], totalCount };
    }

    const bookingUids = [...new Set(auditLogs.map((log) => log.bookingUid))];
    const bookings = await this.bookingRepository.findAuditExportMetadataByUids({ bookingUids });
    const bookingByUid = new Map(
      bookings.map((booking) => [
        booking.uid,
        {
          title: booking.title,
          userEmail: booking.userPrimaryEmail ?? booking.user?.email ?? null,
        },
      ])
    );

    const dataRequirements = this.collectDataRequirements(auditLogs);
    const dbStore = await this.buildEnrichmentDataStore(dataRequirements);

    const records = auditLogs.map((log) => this.toExportRecord(log, bookingByUid.get(log.bookingUid), dbStore));

    return { records, totalCount };
  }

  private toExportRecord(
    log: BookingAuditWithFullActor,
    booking: { title: string; userEmail: string | null } | undefined,
    dbStore: EnrichmentDataStore
  ): OrganizationAuditExportRecord {
    const enrichedActor = enrichActor(log.actor, dbStore);

    return {
      id: log.id,
      bookingUid: log.bookingUid,
      bookingTitle: booking?.title ?? null,
      bookingOwnerEmail: booking?.userEmail ?? null,
      timestamp: log.timestamp.toISOString(),
      createdAt: log.createdAt.toISOString(),
      type: log.type,
      action: log.action,
      source: log.source,
      operationId: log.operationId,
      actorId: log.actor.id,
      actorType: log.actor.type,
      actorName: enrichedActor.displayName ?? log.actor.name,
      actorEmail: enrichedActor.displayEmail ?? log.actor.email,
      actorPhone: log.actor.phone,
      impersonatedByUserUuid: log.context?.impersonatedBy ?? null,
      data: log.data ? safeStringify(log.data) : null,
      context: log.context ? safeStringify(log.context) : null,
    };
  }

  private collectDataRequirements(auditLogs: BookingAuditWithFullActor[]): DataRequirements {
    const requirements: DataRequirements = {
      userUuids: [],
      attendeeIds: [],
      credentialIds: [],
    };

    for (const log of auditLogs) {
      const actorRequirements = getActorDataRequirements(log.actor);
      requirements.userUuids?.push(...(actorRequirements.userUuids ?? []));
      requirements.attendeeIds?.push(...(actorRequirements.attendeeIds ?? []));
      requirements.credentialIds?.push(...(actorRequirements.credentialIds ?? []));

      if (log.context?.impersonatedBy) {
        requirements.userUuids?.push(log.context.impersonatedBy);
      }
    }

    return requirements;
  }

  private async buildEnrichmentDataStore(requirements: DataRequirements): Promise<EnrichmentDataStore> {
    const dbStore = new EnrichmentDataStore(requirements, {
      userRepository: this.userRepository,
      attendeeRepository: this.attendeeRepository,
      credentialRepository: this.credentialRepository,
    });
    await dbStore.fetch();
    return dbStore;
  }
}
