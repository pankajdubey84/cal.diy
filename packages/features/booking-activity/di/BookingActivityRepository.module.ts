import { PrismaBookingActivityRepository } from "@calcom/features/booking-activity/lib/repository/PrismaBookingActivityRepository";
import { BOOKING_ACTIVITY_DI_TOKENS } from "@calcom/features/booking-activity/di/tokens";
import { bindModuleToClassOnToken, createModule } from "@calcom/features/di/di";
import { moduleLoader as prismaModuleLoader } from "@calcom/features/di/modules/Prisma";

export const bookingActivityRepositoryModule = createModule();
const token = BOOKING_ACTIVITY_DI_TOKENS.BOOKING_ACTIVITY_REPOSITORY;
const moduleToken = BOOKING_ACTIVITY_DI_TOKENS.BOOKING_ACTIVITY_REPOSITORY_MODULE;

const loadModule = bindModuleToClassOnToken({
  module: bookingActivityRepositoryModule,
  moduleToken,
  token,
  classs: PrismaBookingActivityRepository,
  depsMap: {
    prismaClient: prismaModuleLoader,
  },
});

export const moduleLoader = {
  token,
  loadModule,
};
