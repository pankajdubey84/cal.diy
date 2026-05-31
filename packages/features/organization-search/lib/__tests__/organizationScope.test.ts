import { describe, expect, it } from "vitest";

import {
  getOrganizationBookingWhere,
  getOrganizationEventTypeWhere,
  getOrganizationMembershipWhere,
  getOrganizationTeamWhere,
} from "../organizationScope";

describe("organizationScope", () => {
  const organizationId = 42;

  it("scopes teams to the organization and its child teams", () => {
    expect(getOrganizationTeamWhere(organizationId)).toEqual({
      OR: [{ id: organizationId }, { parentId: organizationId }],
    });
  });

  it("builds booking scope with profile, event type, and membership paths", () => {
    const where = getOrganizationBookingWhere(organizationId);

    expect(where.OR).toHaveLength(3);
    expect(where.OR?.[0]).toEqual({
      user: {
        profiles: {
          some: { organizationId },
        },
      },
    });
  });

  it("builds event type and membership scopes from the organization team filter", () => {
    const teamWhere = getOrganizationTeamWhere(organizationId);

    expect(getOrganizationEventTypeWhere(organizationId).OR).toEqual([
      { team: teamWhere },
      {
        user: {
          profiles: {
            some: { organizationId },
          },
        },
      },
    ]);

    expect(getOrganizationMembershipWhere(organizationId)).toEqual({
      accepted: true,
      team: teamWhere,
    });
  });
});
