import { BookingAuditExportService } from "@calcom/features/booking-audit/lib/service/BookingAuditExportService";
import { BOOKING_AUDIT_DI_TOKENS } from "@calcom/features/booking-audit/di/tokens";
import { moduleLoader as bookingAuditRepositoryModuleLoader } from "@calcom/features/booking-audit/di/BookingAuditRepository.module";
import { moduleLoader as prismaModuleLoader } from "@calcom/features/di/modules/Prisma";

import { createModule, bindModuleToClassOnToken } from "../../di/di";

export const bookingAuditExportServiceModule = createModule();
const token = BOOKING_AUDIT_DI_TOKENS.BOOKING_AUDIT_EXPORT_SERVICE;
const moduleToken = BOOKING_AUDIT_DI_TOKENS.BOOKING_AUDIT_EXPORT_SERVICE_MODULE;

export { BookingAuditExportService };

const loadModule = bindModuleToClassOnToken({
  module: bookingAuditExportServiceModule,
  moduleToken,
  token,
  classs: BookingAuditExportService,
  depsMap: {
    bookingAuditRepository: bookingAuditRepositoryModuleLoader,
    prismaClient: prismaModuleLoader,
  },
});

export const moduleLoader = {
  token,
  loadModule,
};
