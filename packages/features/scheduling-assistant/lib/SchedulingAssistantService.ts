import type { IGetAvailableSlots } from "@calcom/features/bookings/Booker/hooks/useAvailableTimeSlots";
import type { PrismaClient } from "@calcom/prisma/client";

import { BookingPatternAnalyzer } from "./BookingPatternAnalyzer";
import { HeuristicSchedulingRecommender } from "./HeuristicSchedulingRecommender";
import { OpenAiSchedulingProvider } from "./OpenAiSchedulingProvider";
import type { SchedulingAssistantResult, SchedulingRecommendation } from "./types";

type RecommendParams = {
  schedule: IGetAvailableSlots;
  eventTypeId: number;
  hostUserId?: number | null;
  eventTitle?: string;
  attendeeEmail?: string;
  timeZone?: string;
};

function flattenAvailableSlots(schedule: IGetAvailableSlots): string[] {
  const slots: string[] = [];

  for (const daySlots of Object.values(schedule.slots ?? {})) {
    for (const slot of daySlots) {
      if (!slot.away && slot.time) {
        slots.push(slot.time);
      }
    }
  }

  return slots;
}

function toRecommendations(scoredSlots: { time: string; score: number; reasons: string[] }[]): SchedulingRecommendation[] {
  return scoredSlots.map((slot, index) => ({
    time: slot.time,
    score: slot.score,
    reasons: slot.reasons,
    rank: index + 1,
  }));
}

export class SchedulingAssistantService {
  private readonly patternAnalyzer: BookingPatternAnalyzer;
  private readonly recommender: HeuristicSchedulingRecommender;

  constructor(prisma: PrismaClient) {
    this.patternAnalyzer = new BookingPatternAnalyzer(prisma);
    this.recommender = new HeuristicSchedulingRecommender();
  }

  async recommend({
    schedule,
    eventTypeId,
    hostUserId,
    eventTitle,
    attendeeEmail,
    timeZone,
  }: RecommendParams): Promise<SchedulingAssistantResult> {
    const availableSlots = flattenAvailableSlots(schedule);

    const patterns = await this.patternAnalyzer.analyze({
      eventTypeId,
      hostUserId,
      attendeeEmail,
    });

    const heuristicScores = this.recommender.recommend({
      availableSlots,
      patterns,
      timeZone,
    });

    let usedAi = false;
    let summary = this.recommender.buildSummary(patterns, heuristicScores.length);
    let finalScores = heuristicScores;

    if (OpenAiSchedulingProvider.isConfigured()) {
      const aiResult = await OpenAiSchedulingProvider.enhanceRecommendations({
        scoredSlots: heuristicScores,
        patterns,
        eventTitle,
        timeZone,
      });

      if (aiResult) {
        usedAi = true;
        if (aiResult.summary) {
          summary = aiResult.summary;
        }

        const scoreByTime = new Map(heuristicScores.map((slot) => [slot.time, slot]));
        finalScores = aiResult.rankedTimes
          .map((time) => scoreByTime.get(time))
          .filter((slot): slot is (typeof heuristicScores)[number] => !!slot);
      }
    }

    return {
      recommendations: toRecommendations(finalScores),
      summary,
      patterns,
      usedAi,
    };
  }
}
