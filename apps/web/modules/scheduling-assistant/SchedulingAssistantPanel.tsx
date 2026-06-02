"use client";

import dayjs from "@calcom/dayjs";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import type { RouterOutputs } from "@calcom/trpc/react";
import { trpc } from "@calcom/trpc/react";
import useMeQuery from "@calcom/trpc/react/hooks/useMeQuery";
import { Badge } from "@calcom/ui/components/badge";
import { Button } from "@calcom/ui/components/button";
import { Label, TextField } from "@calcom/ui/components/form";
import { Select } from "@calcom/ui/components/form";
import { EmptyScreen } from "@calcom/ui/components/empty-screen";
import { Icon } from "@calcom/ui/components/icon";
import { SkeletonText } from "@calcom/ui/components/skeleton";
import { useMemo, useState } from "react";

type RecommendationResult = RouterOutputs["viewer"]["schedulingAssistant"]["recommend"];

export function SchedulingAssistantPanel() {
  const { t } = useLocale();
  const { data: user } = useMeQuery();
  const { data: eventTypesData, isLoading: isLoadingEventTypes } =
    trpc.viewer.eventTypes.bulkEventFetch.useQuery();

  const [selectedEventTypeId, setSelectedEventTypeId] = useState<number | null>(null);
  const [attendeeEmailsInput, setAttendeeEmailsInput] = useState("");
  const [result, setResult] = useState<RecommendationResult | null>(null);

  const timeZone = user?.timeZone ?? "UTC";

  const eventTypeOptions = useMemo(() => {
    if (!eventTypesData?.eventTypes) return [];

    return eventTypesData.eventTypes.map((eventType) => ({
      label: `${eventType.title} (${eventType.length} min)`,
      value: eventType.id,
    }));
  }, [eventTypesData]);

  const recommendMutation = trpc.viewer.schedulingAssistant.recommend.useQuery(
    {
      eventTypeId: selectedEventTypeId ?? 0,
      attendeeEmails: parseAttendeeEmails(attendeeEmailsInput),
      timeZone,
      startTime: dayjs().add(1, "hour").startOf("hour").toISOString(),
      endTime: dayjs().add(14, "day").endOf("day").toISOString(),
      maxRecommendations: 5,
      useAI: true,
    },
    { enabled: false }
  );

  const handleGetRecommendations = async () => {
    if (!selectedEventTypeId) return;

    const response = await recommendMutation.refetch();
    if (response.data) {
      setResult(response.data);
    }
  };

  const isSubmitting = recommendMutation.isFetching;

  return (
    <div className="space-y-6">
      <div className="rounded-lg border p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Icon name="sparkles" className="h-5 w-5 text-emphasis" />
          <h2 className="text-lg font-semibold">{t("scheduling_assistant_title")}</h2>
        </div>
        <p className="text-sm text-subtle">{t("scheduling_assistant_description")}</p>

        <div className="space-y-4">
          <div>
            <Label htmlFor="event-type-select">{t("event_type")}</Label>
            {isLoadingEventTypes ? (
              <SkeletonText className="h-10 w-full mt-1" />
            ) : (
              <Select
                id="event-type-select"
                options={eventTypeOptions}
                value={eventTypeOptions.find((opt) => opt.value === selectedEventTypeId) ?? null}
                onChange={(option) => setSelectedEventTypeId(option?.value ?? null)}
                placeholder={t("scheduling_assistant_select_event_type")}
              />
            )}
          </div>

          <div>
            <Label htmlFor="attendee-emails">{t("scheduling_assistant_attendee_emails")}</Label>
            <TextField
              id="attendee-emails"
              value={attendeeEmailsInput}
              onChange={(e) => setAttendeeEmailsInput(e.target.value)}
              placeholder={t("scheduling_assistant_attendee_emails_placeholder")}
            />
            <p className="text-xs text-subtle mt-1">{t("scheduling_assistant_attendee_emails_hint")}</p>
          </div>

          <Button
            color="primary"
            loading={isSubmitting}
            disabled={!selectedEventTypeId || isSubmitting}
            onClick={handleGetRecommendations}
            StartIcon="sparkles">
            {t("scheduling_assistant_get_recommendations")}
          </Button>
        </div>
      </div>

      {recommendMutation.error && (
        <div className="rounded-lg border border-error bg-error p-4 text-sm text-error">
          {recommendMutation.error.message}
        </div>
      )}

      {isSubmitting && (
        <div className="space-y-3">
          <SkeletonText className="h-24 w-full" />
          <SkeletonText className="h-24 w-full" />
          <SkeletonText className="h-24 w-full" />
        </div>
      )}

      {result && !isSubmitting && (
        <RecommendationResults result={result} />
      )}

      {!result && !isSubmitting && !recommendMutation.error && (
        <EmptyScreen
          Icon="calendar"
          headline={t("scheduling_assistant_empty_headline")}
          description={t("scheduling_assistant_empty_description")}
        />
      )}
    </div>
  );
}

function RecommendationResults({ result }: { result: RecommendationResult }) {
  const { t } = useLocale();

  if (result.recommendations.length === 0) {
    return (
      <EmptyScreen
        Icon="calendar-x-2"
        headline={t("scheduling_assistant_no_slots_headline")}
        description={t("scheduling_assistant_no_slots_description")}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="gray">
          {t("scheduling_assistant_available_slots_count", { count: result.totalAvailableSlots })}
        </Badge>
        {result.aiEnhanced && (
          <Badge variant="green">{t("scheduling_assistant_ai_enhanced")}</Badge>
        )}
        <Badge variant="gray">
          {t("scheduling_assistant_patterns_analyzed", {
            organizer: result.patternsUsed.organizerBookings,
            attendee: result.patternsUsed.attendeeBookings,
            eventType: result.patternsUsed.eventTypeBookings,
          })}
        </Badge>
      </div>

      {result.summary && (
        <div className="rounded-lg bg-subtle p-4 text-sm">{result.summary}</div>
      )}

      <div className="space-y-3">
        {result.recommendations.map((rec, index) => (
          <div
            key={rec.startTime}
            className="rounded-lg border p-4 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-subtle">#{index + 1}</span>
                <span className="font-medium">{rec.formattedStart}</span>
                <span className="text-subtle">– {rec.formattedEnd}</span>
              </div>
              <ul className="text-sm text-subtle space-y-0.5">
                {rec.reasons.map((reason) => (
                  <li key={reason}>• {reason}</li>
                ))}
              </ul>
            </div>
            <Badge variant={index === 0 ? "green" : "gray"}>
              {t("scheduling_assistant_score", { score: rec.score })}
            </Badge>
          </div>
        ))}
      </div>
    </div>
  );
}

function parseAttendeeEmails(input: string): string[] {
  return input
    .split(/[,;\s]+/)
    .map((email) => email.trim())
    .filter((email) => email.length > 0 && email.includes("@"));
}
