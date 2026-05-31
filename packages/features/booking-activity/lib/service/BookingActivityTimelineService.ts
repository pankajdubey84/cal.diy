import type { BookingAuditViewerService, DisplayBookingAuditLog } from "@calcom/features/booking-audit/lib/service/BookingAuditViewerService";
import { BookingAuditAccessService } from "@calcom/features/booking-audit/lib/service/BookingAuditAccessService";
import type { BookingRepository } from "@calcom/features/bookings/repositories/BookingRepository";
import type { MembershipRepository } from "@calcom/features/membership/repositories/MembershipRepository";
import type { PrismaClient } from "@calcom/prisma/client";

import { ATTENDEE_AUDIT_ACTIONS, type TimelineEvent } from "../types";
import { buildDerivedTimelineEvents } from "./buildDerivedTimelineEvents";

interface BookingActivityTimelineServiceDeps {
  bookingAuditViewerService: BookingAuditViewerService;
  bookingRepository: BookingRepository;
  membershipRepository: MembershipRepository;
  prismaClient: PrismaClient;
}

function mapAuditLogToTimelineEvent(log: DisplayBookingAuditLog): TimelineEvent {
  const category = ATTENDEE_AUDIT_ACTIONS.has(log.action) ? "attendee" : "lifecycle";

  return {
    id: `audit-${log.id}`,
    category,
    eventType: log.action,
    status: log.hasError ? "failed" : "success",
    timestamp: log.timestamp,
    source: log.source,
    actionDisplayTitle: log.actionDisplayTitle,
    displayFields: log.displayFields,
    displayJson: log.displayJson,
    actor: {
      type: log.actor.type,
      displayName: log.actor.displayName,
      displayEmail: log.actor.displayEmail,
      displayAvatar: log.actor.displayAvatar,
    },
    impersonatedBy: log.impersonatedBy,
    operationId: log.operationId,
    hasError: log.hasError,
  };
}

export class BookingActivityTimelineService {
  private readonly bookingAuditViewerService: BookingAuditViewerService;
  private readonly bookingRepository: BookingRepository;
  private readonly accessService: BookingAuditAccessService;
  private readonly prismaClient: PrismaClient;

  constructor(private readonly deps: BookingActivityTimelineServiceDeps) {
    this.bookingAuditViewerService = deps.bookingAuditViewerService;
    this.bookingRepository = deps.bookingRepository;
    this.accessService = new BookingAuditAccessService({
      bookingRepository: deps.bookingRepository,
      membershipRepository: deps.membershipRepository,
    });
    this.prismaClient = deps.prismaClient;
  }

  async getTimelineForBooking(params: {
    bookingUid: string;
    userId: number;
    userEmail: string;
    userTimeZone: string;
    organizationId: number | null;
  }): Promise<{ bookingUid: string; events: TimelineEvent[] }> {
    const { bookingUid } = params;

    await this.accessService.assertPermissions({
      bookingUid,
      userId: params.userId,
      organizationId: params.organizationId,
    });

    const booking = await this.prismaClient.booking.findUnique({
      where: { uid: bookingUid },
      select: {
        id: true,
        uid: true,
        createdAt: true,
        creationSource: true,
        status: true,
      },
    });
    if (!booking) {
      return { bookingUid, events: [] };
    }

    const { auditLogs } = await this.bookingAuditViewerService.getAuditLogsForBooking(params);
    const auditEvents = auditLogs.map(mapAuditLogToTimelineEvent);

    const existingEventIds = new Set(auditEvents.map((event) => event.id));

    const derivedEvents = await buildDerivedTimelineEvents({
      prisma: this.prismaClient,
      bookingUid,
      bookingId: booking.id,
      bookingCreatedAt: booking.createdAt,
      existingEventIds,
    });

    const mergedEvents = [...auditEvents, ...derivedEvents];

    // Deduplicate by id, prefer audit/recorded events over derived
    const seen = new Set<string>();
    const uniqueEvents = mergedEvents.filter((event) => {
      if (seen.has(event.id)) return false;
      seen.add(event.id);
      return true;
    });

    uniqueEvents.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    const hasCreatedEvent = uniqueEvents.some(
      (event) => event.category === "lifecycle" && event.eventType === "CREATED"
    );

    if (!hasCreatedEvent) {
      uniqueEvents.push({
        id: `synthetic-created-${booking.uid}`,
        category: "lifecycle",
        eventType: "CREATED",
        status: "success",
        timestamp: booking.createdAt.toISOString(),
        source: booking.creationSource ?? undefined,
        actionDisplayTitle: {
          key: "booking_activity.booking_created",
        },
        displayFields: [
          {
            labelKey: "timestamp",
            fieldValue: {
              type: "rawValue",
              value: booking.createdAt.toISOString(),
            },
          },
          ...(booking.creationSource
            ? [
                {
                  labelKey: "booking_audit_action.source",
                  fieldValue: {
                    type: "rawValue" as const,
                    value: booking.creationSource,
                  },
                },
              ]
            : []),
        ],
        displayJson: {
          bookingUid: booking.uid,
          status: booking.status,
          creationSource: booking.creationSource,
          synthetic: true,
        },
        actor: {
          type: "SYSTEM",
          displayName: "System",
          displayEmail: null,
          displayAvatar: null,
        },
      });
      uniqueEvents.sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
    }

    return {
      bookingUid,
      events: uniqueEvents,
    };
  }
}
