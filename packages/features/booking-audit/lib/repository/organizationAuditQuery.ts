import { Prisma } from "@calcom/prisma/client";

/**
 * SQL fragment that scopes booking audit logs to an organization.
 * Matches bookings owned by org members, org profile users, or org/child-team event types.
 */
export function organizationBookingAuditExistsSql(organizationId: number) {
  return Prisma.sql`
    EXISTS (
      SELECT 1
      FROM "Booking" b
      LEFT JOIN "EventType" et ON b."eventTypeId" = et.id
      WHERE b.uid = ba."bookingUid"
      AND (
        EXISTS (
          SELECT 1 FROM "Profile" p
          WHERE p."userId" = b."userId" AND p."organizationId" = ${organizationId}
        )
        OR et."teamId" IN (
          SELECT id FROM "Team" WHERE id = ${organizationId} OR "parentId" = ${organizationId}
        )
        OR EXISTS (
          SELECT 1 FROM "Membership" m
          WHERE m."userId" = b."userId"
          AND m.accepted = true
          AND m."teamId" IN (
            SELECT id FROM "Team" WHERE id = ${organizationId} OR "parentId" = ${organizationId}
          )
        )
      )
    )
  `;
}
