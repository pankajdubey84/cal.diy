import { BookingActivityTimelineService } from "@calcom/features/booking-activity/lib/service/BookingActivityTimelineService";
import { BOOKING_ACTIVITY_DI_TOKENS } from "@calcom/features/booking-activity/di/tokens";
import { moduleLoader as bookingAuditViewerServiceModuleLoader } from "@calcom/features/booking-audit/di/BookingAuditViewerService.module";
import { moduleLoader as bookingRepositoryModuleLoader } from "@calcom/features/di/modules/Booking";
import { moduleLoader as membershipRepositoryModuleLoader } from "@calcom/features/users/di/MembershipRepository.module";
import { bindModuleToClassOnToken, createModule } from "@calcom/features/di/di";
import { moduleLoader as prismaModuleLoader } from "@calcom/features/di/modules/Prisma";

export const bookingActivityTimelineServiceModule = createModule();
const token = BOOKING_ACTIVITY_DI_TOKENS.BOOKING_ACTIVITY_TIMELINE_SERVICE;
const moduleToken = BOOKING_ACTIVITY_DI_TOKENS.BOOKING_ACTIVITY_TIMELINE_SERVICE_MODULE;

const loadModule = bindModuleToClassOnToken({
  module: bookingActivityTimelineServiceModule,
  moduleToken,
  token,
  classs: BookingActivityTimelineService,
  depsMap: {
    bookingAuditViewerService: bookingAuditViewerServiceModuleLoader,
    bookingRepository: bookingRepositoryModuleLoader,
    membershipRepository: membershipRepositoryModuleLoader,
    prismaClient: prismaModuleLoader,
  },
});

export const moduleLoader = {
  token,
  loadModule,
};
