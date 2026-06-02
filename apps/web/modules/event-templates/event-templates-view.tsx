"use client";

import { useLocale } from "@calcom/lib/hooks/useLocale";
import slugify from "@calcom/lib/slugify";
import { EventTemplateScope, SchedulingType } from "@calcom/prisma/enums";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import { Badge } from "@calcom/ui/components/badge";
import { Button } from "@calcom/ui/components/button";
import { Dialog, DialogClose, DialogContent, DialogFooter } from "@calcom/ui/components/dialog";
import {
  Dropdown,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@calcom/ui/components/dropdown";
import { EmptyScreen } from "@calcom/ui/components/empty-screen";
import { Label, Select, TextAreaField, TextField } from "@calcom/ui/components/form";
import { showToast } from "@calcom/ui/components/toast";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

type EventTemplate = RouterOutputs["viewer"]["eventTemplates"]["list"]["templates"][number];

type TemplateFormValues = {
  title: string;
  description: string;
  instructions: string;
  attendeeMessaging: string;
  length: number;
  scope: EventTemplateScope;
  teamId: string;
  organizationId: string;
  sharedTeamIds: string;
};

const scopeOptions = [
  EventTemplateScope.PERSONAL,
  EventTemplateScope.TEAM,
  EventTemplateScope.ORGANIZATION,
] as const;

function scopeLabel(scope: EventTemplateScope, t: (key: string) => string) {
  switch (scope) {
    case EventTemplateScope.PERSONAL:
      return t("event_template_scope_personal");
    case EventTemplateScope.TEAM:
      return t("event_template_scope_team");
    case EventTemplateScope.ORGANIZATION:
      return t("event_template_scope_organization");
    default:
      return scope;
  }
}

function TemplateFormDialog({
  open,
  onOpenChange,
  template,
  teams,
  organizations,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: EventTemplate;
  teams: { id: number; name: string }[];
  organizations: { id: number; name: string }[];
}) {
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const isEdit = !!template;

  const form = useForm<TemplateFormValues>({
    defaultValues: {
      title: template?.title ?? "",
      description: template?.description ?? "",
      instructions: template?.instructions ?? "",
      attendeeMessaging: template?.attendeeMessaging ?? "",
      length: template?.length ?? 30,
      scope: template?.scope ?? EventTemplateScope.PERSONAL,
      teamId: template?.teamId?.toString() ?? "",
      organizationId: template?.organizationId?.toString() ?? "",
      sharedTeamIds: template?.teamShares?.map((s) => s.teamId).join(",") ?? "",
    },
  });

  const scope = form.watch("scope");

  const createMutation = trpc.viewer.eventTemplates.create.useMutation({
    onSuccess: async () => {
      await utils.viewer.eventTemplates.list.invalidate();
      showToast(t("event_template_saved"), "success");
      onOpenChange(false);
    },
    onError: (err) => showToast(err.message, "error"),
  });

  const updateMutation = trpc.viewer.eventTemplates.update.useMutation({
    onSuccess: async () => {
      await utils.viewer.eventTemplates.list.invalidate();
      showToast(t("event_template_saved"), "success");
      onOpenChange(false);
    },
    onError: (err) => showToast(err.message, "error"),
  });

  const parseSharedTeamIds = (value: string) =>
    value
      .split(",")
      .map((id) => parseInt(id.trim(), 10))
      .filter((id) => !Number.isNaN(id));

  const onSubmit = (values: TemplateFormValues) => {
    const payload = {
      title: values.title.trim(),
      description: values.description || null,
      instructions: values.instructions || null,
      attendeeMessaging: values.attendeeMessaging || null,
      length: values.length,
      scope: values.scope,
      teamId: values.teamId ? parseInt(values.teamId, 10) : undefined,
      organizationId: values.organizationId ? parseInt(values.organizationId, 10) : undefined,
      sharedTeamIds:
        values.scope === EventTemplateScope.ORGANIZATION
          ? parseSharedTeamIds(values.sharedTeamIds)
          : undefined,
    };

    if (isEdit && template) {
      updateMutation.mutate({ id: template.id, ...payload });
    } else {
      createMutation.mutate(payload);
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={isEdit ? t("event_template_edit") : t("event_template_create")}
        description={t("event_template_form_description")}>
        <form className="stack-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <TextField label={t("title")} {...form.register("title", { required: true })} />
          <TextAreaField
            label={t("event_template_description_label")}
            {...form.register("description")}
            rows={3}
          />
          <TextAreaField
            label={t("event_template_instructions_label")}
            placeholder={t("event_template_instructions_placeholder")}
            {...form.register("instructions")}
            rows={3}
          />
          <TextAreaField
            label={t("event_template_attendee_messaging_label")}
            placeholder={t("event_template_attendee_messaging_placeholder")}
            {...form.register("attendeeMessaging")}
            rows={3}
          />
          <TextField
            type="number"
            label={t("duration")}
            {...form.register("length", { valueAsNumber: true, min: 1 })}
          />
          <div>
            <Label>{t("event_template_visibility")}</Label>
            <Select<{ label: string; value: EventTemplateScope }>
              options={scopeOptions.map((value) => ({
                label: scopeLabel(value, t),
                value,
              }))}
              value={{
                label: scopeLabel(scope, t),
                value: scope,
              }}
              onChange={(option) => {
                if (option) form.setValue("scope", option.value);
              }}
            />
          </div>
          {scope === EventTemplateScope.TEAM && (
            <div>
              <Label>{t("team")}</Label>
              <Select<{ label: string; value: string }>
                options={teams.map((team) => ({ label: team.name, value: team.id.toString() }))}
                value={
                  teams.find((team) => team.id.toString() === form.watch("teamId"))
                    ? {
                        label: teams.find((team) => team.id.toString() === form.watch("teamId"))!.name,
                        value: form.watch("teamId"),
                      }
                    : undefined
                }
                onChange={(option) => form.setValue("teamId", option?.value ?? "")}
              />
            </div>
          )}
          {scope === EventTemplateScope.ORGANIZATION && (
            <>
              <div>
                <Label>{t("organization")}</Label>
                <Select<{ label: string; value: string }>
                  options={organizations.map((org) => ({
                    label: org.name,
                    value: org.id.toString(),
                  }))}
                  value={
                    organizations.find((org) => org.id.toString() === form.watch("organizationId"))
                      ? {
                          label: organizations.find(
                            (org) => org.id.toString() === form.watch("organizationId")
                          )!.name,
                          value: form.watch("organizationId"),
                        }
                      : undefined
                  }
                  onChange={(option) => form.setValue("organizationId", option?.value ?? "")}
                />
              </div>
              <TextField
                label={t("event_template_shared_teams_label")}
                placeholder={t("event_template_shared_teams_placeholder")}
                {...form.register("sharedTeamIds")}
              />
            </>
          )}
          <DialogFooter showDivider>
            <DialogClose />
            <Button type="submit" loading={isPending}>
              {t("save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ApplyTemplateDialog({
  template,
  open,
  onOpenChange,
}: {
  template: EventTemplate;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLocale();
  const router = useRouter();
  const [title, setTitle] = useState(template.title);
  const [slug, setSlug] = useState(slugify(template.title));
  const [teamId, setTeamId] = useState(template.teamId?.toString() ?? "");

  const applyMutation = trpc.viewer.eventTemplates.apply.useMutation({
    onSuccess: ({ eventType }) => {
      showToast(t("event_type_created_successfully", { eventTypeTitle: eventType.title }), "success");
      onOpenChange(false);
      router.push(`/event-types/${eventType.id}${teamId ? "?tabName=team" : ""}`);
    },
    onError: (err) => showToast(err.message, "error"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={t("event_template_apply")} description={t("event_template_apply_description")}>
        <div className="stack-y-4">
          <TextField
            label={t("title")}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              setSlug(slugify(e.target.value));
            }}
          />
          <TextField label={t("url")} value={slug} onChange={(e) => setSlug(slugify(e.target.value))} />
        </div>
        <DialogFooter showDivider>
          <DialogClose />
          <Button
            loading={applyMutation.isPending}
            onClick={() =>
              applyMutation.mutate({
                templateId: template.id,
                title: title.trim(),
                slug,
                teamId: teamId ? parseInt(teamId, 10) : undefined,
                schedulingType: teamId ? SchedulingType.COLLECTIVE : undefined,
              })
            }>
            {t("continue")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function EventTemplatesView() {
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<EventTemplate | undefined>();
  const [applyingTemplate, setApplyingTemplate] = useState<EventTemplate | undefined>();

  const { data, isLoading } = trpc.viewer.eventTemplates.list.useQuery({});
  const { data: scopeOptions } = trpc.viewer.eventTemplates.listScopeOptions.useQuery();

  const teams = scopeOptions?.teams ?? [];
  const organizations = scopeOptions?.organizations ?? [];

  const deleteMutation = trpc.viewer.eventTemplates.delete.useMutation({
    onSuccess: async () => {
      await utils.viewer.eventTemplates.list.invalidate();
      showToast(t("event_template_deleted"), "success");
    },
    onError: (err) => showToast(err.message, "error"),
  });

  const templates = data?.templates ?? [];

  const openCreate = () => {
    setEditingTemplate(undefined);
    setDialogOpen(true);
  };

  const openEdit = (template: EventTemplate) => {
    setEditingTemplate(template);
    setDialogOpen(true);
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-4">
        <Button variant="icon" color="minimal" StartIcon="arrow-left" href="/event-types">
          {t("event_types_page_title")}
        </Button>
        <Button onClick={openCreate} StartIcon="plus">
          {t("event_template_create")}
        </Button>
      </div>

      {isLoading ? (
        <p className="text-subtle text-sm">{t("loading")}</p>
      ) : templates.length === 0 ? (
        <EmptyScreen
          Icon="file-text"
          headline={t("event_templates_empty_title")}
          description={t("event_templates_empty_description")}
          buttonRaw={
            <Button onClick={openCreate}>{t("event_template_create")}</Button>
          }
        />
      ) : (
        <ul className="border-subtle divide-subtle divide-y rounded-md border">
          {templates.map((template) => (
            <li
              key={template.id}
              className="hover:bg-cal-muted flex flex-wrap items-center justify-between gap-3 p-4 transition">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-emphasis font-medium">{template.title}</p>
                  <Badge variant="gray">{scopeLabel(template.scope, t)}</Badge>
                  <span className="text-subtle text-sm">
                    {t("multiple_duration_mins", { count: template.length })}
                  </span>
                </div>
                {template.description && (
                  <p className="text-subtle mt-1 line-clamp-2 text-sm">{template.description}</p>
                )}
                {template.team && (
                  <p className="text-subtle mt-1 text-xs">
                    {t("team")}: {template.team.name}
                  </p>
                )}
                {template.organization && (
                  <p className="text-subtle mt-1 text-xs">
                    {t("organization")}: {template.organization.name}
                  </p>
                )}
              </div>
              <Dropdown>
                <DropdownMenuTrigger asChild>
                  <Button variant="icon" color="secondary" StartIcon="ellipsis" />
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onClick={() => setApplyingTemplate(template)}>
                    {t("event_template_use")}
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => openEdit(template)}>{t("edit")}</DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-error"
                    onClick={() => deleteMutation.mutate({ id: template.id })}>
                    {t("delete")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </Dropdown>
            </li>
          ))}
        </ul>
      )}

      <TemplateFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        template={editingTemplate}
        teams={teams}
        organizations={organizations}
      />

      {applyingTemplate && (
        <ApplyTemplateDialog
          template={applyingTemplate}
          open={!!applyingTemplate}
          onOpenChange={(open) => {
            if (!open) setApplyingTemplate(undefined);
          }}
        />
      )}
    </div>
  );
}
