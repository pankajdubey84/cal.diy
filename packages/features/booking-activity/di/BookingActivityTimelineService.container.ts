import { createContainer } from "@calcom/features/di/di";

import type { BookingActivityTimelineService } from "../lib/service/BookingActivityTimelineService";
import { moduleLoader as bookingActivityTimelineServiceModule } from "./BookingActivityTimelineService.module";

const container = createContainer();

export function getBookingActivityTimelineService() {
  bookingActivityTimelineServiceModule.loadModule(container);

  return container.get<BookingActivityTimelineService>(bookingActivityTimelineServiceModule.token);
}
