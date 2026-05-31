import type { PrismaClient } from "@calcom/prisma/client";

import type {
  BookingActivityCreateInput,
  BookingActivityRecord,
  IBookingActivityRepository,
} from "./IBookingActivityRepository";

interface PrismaBookingActivityRepositoryDeps {
  prismaClient: PrismaClient;
}

export class PrismaBookingActivityRepository implements IBookingActivityRepository {
  constructor(private readonly deps: PrismaBookingActivityRepositoryDeps) {}

  async create(input: BookingActivityCreateInput): Promise<BookingActivityRecord> {
    const created = await this.deps.prismaClient.bookingActivity.create({
      data: {
        bookingUid: input.bookingUid,
        category: input.category,
        eventType: input.eventType,
        status: input.status ?? "SUCCESS",
        timestamp: input.timestamp,
        actorType: input.actorType ?? undefined,
        actorName: input.actorName ?? undefined,
        actorEmail: input.actorEmail ?? undefined,
        source: input.source ?? undefined,
        titleKey: input.titleKey,
        titleParams: input.titleParams === null ? undefined : input.titleParams,
        details: input.details === null ? undefined : input.details,
      },
    });

    return created;
  }

  async findAllForBooking(bookingUid: string): Promise<BookingActivityRecord[]> {
    return this.deps.prismaClient.bookingActivity.findMany({
      where: { bookingUid },
      orderBy: { timestamp: "desc" },
    });
  }
}
