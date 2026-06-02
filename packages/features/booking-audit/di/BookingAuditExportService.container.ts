import { createContainer } from "@calcom/features/di/di";

import {
  type BookingAuditExportService,
  moduleLoader as bookingAuditExportServiceModule,
} from "./BookingAuditExportService.module";

const container = createContainer();

export function getBookingAuditExportService() {
  bookingAuditExportServiceModule.loadModule(container);

  return container.get<BookingAuditExportService>(bookingAuditExportServiceModule.token);
}
