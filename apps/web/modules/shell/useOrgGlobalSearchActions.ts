import { checkAdminOrOwner } from "@calcom/features/auth/lib/checkAdminOrOwner";
import dayjs from "@calcom/dayjs";
import { useDebounce } from "@calcom/lib/hooks/useDebounce";
import { trpc } from "@calcom/trpc/react";
import type { Action } from "kbar";
import { useRegisterActions, useKBar } from "kbar";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useMemo } from "react";

const MIN_QUERY_LENGTH = 2;

export function useOrgGlobalSearchActions(): void {
  const router = useRouter();
  const { searchQuery } = useKBar((state) => ({ searchQuery: state.searchQuery }));
  const debouncedQuery = useDebounce(searchQuery?.trim() ?? "", 300);
  const session = useSession();
  const isOrgAdmin = checkAdminOrOwner(session.data?.user?.org?.role);

  const { data } = trpc.viewer.organizationSearch.global.useQuery(
    { query: debouncedQuery },
    {
      enabled: isOrgAdmin && debouncedQuery.length >= MIN_QUERY_LENGTH,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    }
  );

  const actions: Action[] = useMemo(() => {
    if (!data || !isOrgAdmin) {
      return [];
    }

    const results: Action[] = [];

    for (const booking of data.bookings) {
      const startTime = dayjs(booking.startTime);
      const subtitle = booking.attendeeSummary ? ` — ${booking.attendeeSummary}` : "";

      results.push({
        id: `org-booking-${booking.uid}`,
        name: `${booking.title} · ${startTime.format("MMM D, h:mm A")}${subtitle}`,
        section: { name: "org_global_search_bookings", priority: 10 },
        keywords: `booking ${booking.title} ${booking.uid} ${booking.attendeeSummary ?? ""}`,
        perform: () => router.push(`/booking/${booking.uid}`),
      });
    }

    for (const attendee of data.attendees) {
      const bookingLabel = attendee.bookingTitle ? ` · ${attendee.bookingTitle}` : "";

      results.push({
        id: `org-attendee-${attendee.id}`,
        name: `${attendee.name} (${attendee.email})${bookingLabel}`,
        section: { name: "org_global_search_attendees", priority: 9 },
        keywords: `attendee ${attendee.name} ${attendee.email} ${attendee.bookingUid}`,
        perform: () => router.push(`/booking/${attendee.bookingUid}`),
      });
    }

    for (const eventType of data.eventTypes) {
      const teamLabel = eventType.teamName ? ` · ${eventType.teamName}` : "";

      results.push({
        id: `org-event-type-${eventType.id}`,
        name: `${eventType.title}${teamLabel}`,
        section: { name: "org_global_search_event_types", priority: 8 },
        keywords: `event type ${eventType.title} ${eventType.slug}`,
        perform: () => router.push(`/event-types/${eventType.id}`),
      });
    }

    for (const user of data.users) {
      const displayName = user.name ?? user.username ?? user.email;

      results.push({
        id: `org-user-${user.id}`,
        name: `${displayName} (${user.email})`,
        section: { name: "org_global_search_users", priority: 7 },
        keywords: `user member ${user.name ?? ""} ${user.email} ${user.username ?? ""}`,
        perform: () => router.push(user.username ? `/${user.username}` : "/members"),
      });
    }

    return results;
  }, [data, isOrgAdmin, router]);

  useRegisterActions(actions, [actions]);
}
