import type { TrpcSessionUser } from "@calcom/trpc/server/types";
import { MembershipRole } from "@calcom/prisma/enums";

type ListScopeOptionsParams = {
  ctx: {
    user: NonNullable<TrpcSessionUser>;
    prisma: import("@calcom/prisma").PrismaClient;
  };
};

export async function listScopeOptionsHandler({ ctx }: ListScopeOptionsParams) {
  const memberships = await ctx.prisma.membership.findMany({
    where: {
      userId: ctx.user.id,
      accepted: true,
      role: { in: [MembershipRole.ADMIN, MembershipRole.OWNER] },
    },
    select: {
      team: {
        select: {
          id: true,
          name: true,
          slug: true,
          isOrganization: true,
          parentId: true,
        },
      },
    },
  });

  const teams = memberships
    .filter((m) => !m.team.isOrganization)
    .map((m) => ({
      id: m.team.id,
      name: m.team.name ?? m.team.slug ?? String(m.team.id),
      parentId: m.team.parentId,
    }));

  const organizations = memberships
    .filter((m) => m.team.isOrganization)
    .map((m) => ({
      id: m.team.id,
      name: m.team.name ?? m.team.slug ?? String(m.team.id),
    }));

  return { teams, organizations };
}
