import type { BookingActivityCategory, BookingActivityStatus, Prisma } from "@calcom/prisma/client";

export type BookingActivityRecord = {
  id: string;
  bookingUid: string;
  category: BookingActivityCategory;
  eventType: string;
  status: BookingActivityStatus;
  timestamp: Date;
  createdAt: Date;
  actorType: string | null;
  actorName: string | null;
  actorEmail: string | null;
  source: string | null;
  titleKey: string;
  titleParams: Prisma.JsonValue | null;
  details: Prisma.JsonValue | null;
};

export type BookingActivityCreateInput = {
  bookingUid: string;
  category: BookingActivityCategory;
  eventType: string;
  status?: BookingActivityStatus;
  timestamp: Date;
  actorType?: string | null;
  actorName?: string | null;
  actorEmail?: string | null;
  source?: string | null;
  titleKey: string;
  titleParams?: Prisma.JsonValue | null;
  details?: Prisma.JsonValue | null;
};

export interface IBookingActivityRepository {
  create(input: BookingActivityCreateInput): Promise<BookingActivityRecord>;
  findAllForBooking(bookingUid: string): Promise<BookingActivityRecord[]>;
}
