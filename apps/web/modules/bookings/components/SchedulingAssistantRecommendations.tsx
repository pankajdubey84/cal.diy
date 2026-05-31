import { useMemo } from "react";

import dayjs from "@calcom/dayjs";
import { useBookerStoreContext } from "@calcom/features/bookings/Booker/BookerStoreProvider";
import { useBookerTime } from "@calcom/features/bookings/Booker/hooks/useBookerTime";
import { getQueryParam } from "@calcom/features/bookings/Booker/utils/query-param";
import { SCHEDULING_ASSISTANT_ENABLED } from "@calcom/lib/constants";
import { useLocale } from "@calcom/lib/hooks/useLocale";
import { trpc } from "@calcom/trpc/react";
import classNames from "@calcom/ui/classNames";
import { Button } from "@calcom/ui/components/button";
import { SkeletonText } from "@calcom/ui/components/skeleton";
import { SparklesIcon } from "@coss/ui/icons";
import { shallow } from "zustand/shallow";

type SchedulingAssistantRecommendationsProps = {
  startTime: string | null;
  endTime: string | null;
  onSelectTime: (time: string) => void;
  className?: string;
};

export function SchedulingAssistantRecommendations({
  startTime,
  endTime,
  onSelectTime,
  className,
}: SchedulingAssistantRecommendationsProps) {
  const { t } = useLocale();
  const { timezone, timeFormat } = useBookerTime();
  const [eventId, username, eventSlug, isTeamEvent, org] = useBookerStoreContext(
    (state) => [state.eventId, state.username, state.eventSlug, state.isTeamEvent, state.org],
    shallow
  );

  const attendeeEmail = getQueryParam("email") ?? undefined;

  const queryInput = useMemo(
    () => ({
      ...(eventId ? { eventTypeId: eventId } : {}),
      ...(eventSlug ? { eventTypeSlug: eventSlug } : {}),
      ...(username ? { usernameList: [username] } : {}),
      startTime: startTime ?? "",
      endTime: endTime ?? "",
      timeZone: timezone,
      attendeeEmail,
      isTeamEvent,
      orgSlug: org ?? undefined,
    }),
    [eventId, eventSlug, username, startTime, endTime, timezone, attendeeEmail, isTeamEvent, org]
  );

  const isEnabled =
    SCHEDULING_ASSISTANT_ENABLED &&
    !!startTime &&
    !!endTime &&
    (!!eventId || (!!username && !!eventSlug));

  const { data, isLoading } = trpc.viewer.schedulingAssistant.recommendTimes.useQuery(queryInput, {
    enabled: isEnabled,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
  });

  if (!SCHEDULING_ASSISTANT_ENABLED || !isEnabled) {
    return null;
  }

  if (isLoading) {
    return (
      <div className={classNames("border-subtle mb-4 rounded-lg border p-4", className)}>
        <SkeletonText className="mb-2 h-4 w-48" />
        <SkeletonText className="mb-3 h-3 w-full" />
        <div className="flex flex-wrap gap-2">
          <SkeletonText className="h-8 w-24 rounded-md" />
          <SkeletonText className="h-8 w-24 rounded-md" />
          <SkeletonText className="h-8 w-24 rounded-md" />
        </div>
      </div>
    );
  }

  if (!data?.recommendations.length) {
    return null;
  }

  return (
    <div
      className={classNames("border-subtle bg-subtle mb-4 rounded-lg border p-4", className)}
      data-testid="scheduling-assistant-recommendations">
      <div className="mb-2 flex items-center gap-2">
        <SparklesIcon className="text-emphasis h-4 w-4" />
        <p className="text-emphasis text-sm font-medium">{t("scheduling_assistant_title")}</p>
        {data.usedAi && (
          <span className="bg-emphasis text-emphasis-foreground rounded-full px-2 py-0.5 text-xs">
            {t("scheduling_assistant_ai_powered")}
          </span>
        )}
      </div>
      <p className="text-muted mb-3 text-xs leading-relaxed">{data.summary}</p>
      <div className="flex flex-wrap gap-2">
        {data.recommendations.map((recommendation) => {
          const formattedTime = dayjs(recommendation.time).tz(timezone).format(timeFormat);
          const formattedDate = dayjs(recommendation.time).tz(timezone).format("MMM D");
          const primaryReason = recommendation.reasons[0];

          return (
            <Button
              key={recommendation.time}
              type="button"
              color="secondary"
              variant="button"
              className="h-auto flex-col items-start gap-0.5 px-3 py-2 text-left"
              onClick={() => onSelectTime(recommendation.time)}
              title={primaryReason}>
              <span className="text-emphasis text-sm font-medium">
                {formattedDate} · {formattedTime}
              </span>
              {primaryReason && <span className="text-muted text-xs font-normal">{primaryReason}</span>}
            </Button>
          );
        })}
      </div>
    </div>
  );
}
