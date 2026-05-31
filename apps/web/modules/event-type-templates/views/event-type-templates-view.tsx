"use client";

import { EventTypeTemplateFormDialog } from "@calcom/web/modules/event-type-templates/components/EventTypeTemplateFormDialog";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { EventTypeTemplateScope } from "@calcom/prisma/enums";
import { trpc } from "@calcom/trpc/react";
import { Badge } from "@calcom/ui/components/badge";
import { Button } from "@calcom/ui/components/button";
import { ConfirmationDialogContent } from "@calcom/ui/components/dialog";
import { Dialog } from "@calcom/features/components/controlled-dialog";
import { EmptyScreen } from "@calcom/ui/components/empty-screen";
import { showToast } from "@calcom/ui/components/toast";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";

export default function EventTypeTemplatesView() {
  const { t } = useLocale();
  const { data: session } = useSession();
  const [formOpen, setFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<
    NonNullable<typeof templates>[number] | null
  >(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const organizationId =
    session?.user.profile?.organizationId ?? session?.user.organizationId ?? null;

  const { data: templates, isPending } = trpc.viewer.eventTypeTemplates.list.useQuery({});

  const { data: teamsAndProfiles } = trpc.viewer.loggedInViewerRouter.teamsAndUserProfilesQuery.useQuery(
    undefined,
    { enabled: !!session?.user }
  );

  const utils = trpc.useUtils();

  const deleteMutation = trpc.viewer.eventTypeTemplates.delete.useMutation({
    onSuccess: () => {
      utils.viewer.eventTypeTemplates.list.invalidate();
      showToast(t("event_type_template_deleted"), "success");
      setDeleteId(null);
    },
    onError: (err) => showToast(err.message, "error"),
  });

  const scopeLabel = (scope: EventTypeTemplateScope) => {
    switch (scope) {
      case EventTypeTemplateScope.USER:
        return t("personal");
      case EventTypeTemplateScope.TEAM:
        return t("team");
      case EventTypeTemplateScope.ORGANIZATION:
        return t("organization");
      default:
        return scope;
    }
  };

  const teams =
    teamsAndProfiles
      ?.filter((profile) => profile.teamId !== null)
      .map((profile) => ({
        id: profile.teamId as number,
        name: profile.name ?? "",
      })) ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Link href="/event-types" className="text-subtle text-sm hover:underline">
              {t("event_types_page_title")}
            </Link>
            <span className="text-subtle text-sm">/</span>
            <span className="text-emphasis text-sm font-medium">{t("event_type_templates")}</span>
          </div>
          <h1 className="text-emphasis text-2xl font-semibold">{t("event_type_templates")}</h1>
          <p className="text-subtle mt-1 text-sm">{t("event_type_templates_description")}</p>
        </div>
        <Button
          onClick={() => {
            setEditingTemplate(null);
            setFormOpen(true);
          }}>
          {t("create_event_type_template")}
        </Button>
      </div>

      {isPending ? (
        <p className="text-subtle text-sm">{t("loading")}</p>
      ) : !templates?.length ? (
        <EmptyScreen
          Icon="link"
          headline={t("event_type_templates_empty_title")}
          description={t("event_type_templates_empty_description")}
          buttonRaw={
            <Button
              onClick={() => {
                setEditingTemplate(null);
                setFormOpen(true);
              }}>
              {t("create_event_type_template")}
            </Button>
          }
        />
      ) : (
        <ul className="divide-subtle divide-y rounded-lg border border-subtle">
          {templates.map((template) => (
            <li key={template.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-emphasis font-medium">{template.name}</h2>
                  <Badge variant="gray">{scopeLabel(template.scope)}</Badge>
                  {template.team && (
                    <Badge variant="gray">{template.team.name}</Badge>
                  )}
                </div>
                {template.description && (
                  <p className="text-subtle mt-1 line-clamp-2 text-sm">{template.description}</p>
                )}
                <p className="text-subtle mt-2 text-xs">
                  {t("duration")}: {template.length} {t("minutes").toLowerCase()}
                  {template.createdBy.name ? ` · ${template.createdBy.name}` : ""}
                </p>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setEditingTemplate(template);
                    setFormOpen(true);
                  }}>
                  {t("edit")}
                </Button>
                <Button variant="outline" size="sm" color="destructive" onClick={() => setDeleteId(template.id)}>
                  {t("delete")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <EventTypeTemplateFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        template={editingTemplate}
        organizationId={organizationId}
        teams={teams}
      />

      <Dialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <ConfirmationDialogContent
          variety="danger"
          title={t("delete_event_type_template")}
          confirmBtnText={t("confirm")}
          onConfirm={() => {
            if (deleteId) deleteMutation.mutate({ id: deleteId });
          }}
          isPending={deleteMutation.isPending}>
          <p className="mt-2 text-sm">{t("delete_event_type_template_description")}</p>
        </ConfirmationDialogContent>
      </Dialog>
    </div>
  );
}
