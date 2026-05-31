import { createContainer } from "@calcom/features/di/di";

import type { IBookingActivityRepository } from "../lib/repository/IBookingActivityRepository";
import { moduleLoader as bookingActivityRepositoryModule } from "./BookingActivityRepository.module";

const container = createContainer();

export function getBookingActivityRepository() {
  bookingActivityRepositoryModule.loadModule(container);

  return container.get<IBookingActivityRepository>(bookingActivityRepositoryModule.token);
}
