import { OrganizationAuditExportService } from "@calcom/features/booking-audit/lib/service/OrganizationAuditExportService";
import { BOOKING_AUDIT_DI_TOKENS } from "@calcom/features/booking-audit/di/tokens";
import { moduleLoader as bookingAuditRepositoryModuleLoader } from "@calcom/features/booking-audit/di/BookingAuditRepository.module";
import { moduleLoader as userRepositoryModuleLoader } from "@calcom/features/di/modules/User";
import { moduleLoader as bookingRepositoryModuleLoader } from "@calcom/features/di/modules/Booking";
import { moduleLoader as attendeeRepositoryModuleLoader } from "@calcom/features/bookings/di/Attendee.module";
import { moduleLoader as credentialRepositoryModuleLoader } from "@calcom/features/credentials/di/CredentialRepository.module";

import { createModule, bindModuleToClassOnToken } from "../../di/di";

export const organizationAuditExportServiceModule = createModule();
const token = BOOKING_AUDIT_DI_TOKENS.ORGANIZATION_AUDIT_EXPORT_SERVICE;
const moduleToken = BOOKING_AUDIT_DI_TOKENS.ORGANIZATION_AUDIT_EXPORT_SERVICE_MODULE;

export { OrganizationAuditExportService };

const loadModule = bindModuleToClassOnToken({
  module: organizationAuditExportServiceModule,
  moduleToken,
  token,
  classs: OrganizationAuditExportService,
  depsMap: {
    bookingAuditRepository: bookingAuditRepositoryModuleLoader,
    bookingRepository: bookingRepositoryModuleLoader,
    userRepository: userRepositoryModuleLoader,
    attendeeRepository: attendeeRepositoryModuleLoader,
    credentialRepository: credentialRepositoryModuleLoader,
  },
});

export const moduleLoader = {
  token,
  loadModule,
};
