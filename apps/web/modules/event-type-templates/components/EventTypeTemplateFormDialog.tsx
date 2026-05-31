"use client";

import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import { EventTypeTemplateScope } from "@calcom/prisma/enums";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { Button } from "@calcom/ui/components/button";
import { Dialog, DialogClose, DialogContent, DialogFooter } from "@calcom/ui/components/dialog";
import { Label, SelectField, TextAreaField, TextField } from "@calcom/ui/components/form";
import { showToast } from "@calcom/ui/components/toast";
import { useEffect, useState } from "react";

type Template = RouterOutputs["viewer"]["eventTypeTemplates"]["list"][number];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template?: Template | null;
  organizationId?: number | null;
  teams?: { id: number; name: string }[];
};

export function EventTypeTemplateFormDialog({
  open,
  onOpenChange,
  template,
  organizationId,
  teams = [],
}: Props) {
  const { t } = useLocale();
  const utils = trpc.useUtils();
  const isEditing = !!template;

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [reminderMessage, setReminderMessage] = useState("");
  const [cancellationMessage, setCancellationMessage] = useState("");
  const [length, setLength] = useState(30);
  const [scope, setScope] = useState<EventTypeTemplateScope>(EventTypeTemplateScope.USER);
  const [teamId, setTeamId] = useState<number | null>(null);

  useEffect(() => {
    if (template) {
      setName(template.name);
      setDescription(template.description ?? "");
      setInstructions(template.instructions ?? "");
      const messaging = template.attendeeMessaging as {
        confirmation?: string;
        reminder?: string;
        cancellation?: string;
      } | null;
      setConfirmationMessage(messaging?.confirmation ?? "");
      setReminderMessage(messaging?.reminder ?? "");
      setCancellationMessage(messaging?.cancellation ?? "");
      setLength(template.length);
      setScope(template.scope);
      setTeamId(template.teamId);
    } else {
      setName("");
      setDescription("");
      setInstructions("");
      setConfirmationMessage("");
      setReminderMessage("");
      setCancellationMessage("");
      setLength(30);
      setScope(EventTypeTemplateScope.USER);
      setTeamId(null);
    }
  }, [template, open]);

  const createMutation = trpc.viewer.eventTypeTemplates.create.useMutation({
    onSuccess: () => {
      utils.viewer.eventTypeTemplates.list.invalidate();
      showToast(t("event_type_template_saved"), "success");
      onOpenChange(false);
    },
    onError: (err) => showToast(err.message, "error"),
  });

  const updateMutation = trpc.viewer.eventTypeTemplates.update.useMutation({
    onSuccess: () => {
      utils.viewer.eventTypeTemplates.list.invalidate();
      showToast(t("event_type_template_saved"), "success");
      onOpenChange(false);
    },
    onError: (err) => showToast(err.message, "error"),
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const attendeeMessaging = {
    ...(confirmationMessage ? { confirmation: confirmationMessage } : {}),
    ...(reminderMessage ? { reminder: reminderMessage } : {}),
    ...(cancellationMessage ? { cancellation: cancellationMessage } : {}),
  };

  const payload = {
    name,
    description: description || null,
    instructions: instructions || null,
    attendeeMessaging: Object.keys(attendeeMessaging).length > 0 ? attendeeMessaging : undefined,
    length,
    scope,
    teamId: scope === EventTypeTemplateScope.TEAM ? teamId : null,
    organizationId: scope === EventTypeTemplateScope.ORGANIZATION ? organizationId : null,
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={isEditing ? t("edit_event_type_template") : t("create_event_type_template")}
        description={t("event_type_template_form_description")}>
        <div className="stack-y-4 mt-4">
          <TextField label={t("name")} value={name} onChange={(e) => setName(e.target.value)} required />
          <TextAreaField
            label={t("description")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
          <TextAreaField
            label={t("event_type_template_instructions")}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={3}
          />
          <div className="stack-y-2">
            <Label>{t("event_type_template_attendee_messaging")}</Label>
            <TextAreaField
              label={t("event_type_template_confirmation_message")}
              value={confirmationMessage}
              onChange={(e) => setConfirmationMessage(e.target.value)}
              rows={2}
            />
            <TextAreaField
              label={t("event_type_template_reminder_message")}
              value={reminderMessage}
              onChange={(e) => setReminderMessage(e.target.value)}
              rows={2}
            />
            <TextAreaField
              label={t("event_type_template_cancellation_message")}
              value={cancellationMessage}
              onChange={(e) => setCancellationMessage(e.target.value)}
              rows={2}
            />
          </div>
          <TextField
            type="number"
            label={t("duration")}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            min={1}
          />
          <SelectField
            label={t("event_type_template_scope")}
            options={[
              { label: t("personal"), value: EventTypeTemplateScope.USER },
              { label: t("team"), value: EventTypeTemplateScope.TEAM },
              { label: t("organization"), value: EventTypeTemplateScope.ORGANIZATION },
            ]}
            value={{
              label:
                scope === EventTypeTemplateScope.TEAM
                  ? t("team")
                  : scope === EventTypeTemplateScope.ORGANIZATION
                    ? t("organization")
                    : t("personal"),
              value: scope,
            }}
            onChange={(option) => {
              if (option) setScope(option.value as EventTypeTemplateScope);
            }}
          />
          {scope === EventTypeTemplateScope.TEAM && teams.length > 0 && (
            <SelectField
              label={t("team")}
              options={teams.map((team) => ({ label: team.name, value: String(team.id) }))}
              value={
                teamId
                  ? {
                      label: teams.find((team) => team.id === teamId)?.name ?? "",
                      value: String(teamId),
                    }
                  : undefined
              }
              onChange={(option) => setTeamId(option ? Number(option.value) : null)}
            />
          )}
        </div>
        <DialogFooter showDivider className="mt-6">
          <DialogClose />
          <Button
            loading={isPending}
            onClick={() => {
              if (!name.trim()) return;
              if (isEditing && template) {
                updateMutation.mutate({ id: template.id, ...payload });
              } else {
                createMutation.mutate(payload);
              }
            }}>
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
