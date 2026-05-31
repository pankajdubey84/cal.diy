import { createContainer } from "@calcom/features/di/di";

import {
  type OrganizationAuditExportService,
  moduleLoader as organizationAuditExportServiceModule,
} from "./OrganizationAuditExportService.module";

const container = createContainer();

export function getOrganizationAuditExportService() {
  organizationAuditExportServiceModule.loadModule(container);

  return container.get<OrganizationAuditExportService>(organizationAuditExportServiceModule.token);
}
