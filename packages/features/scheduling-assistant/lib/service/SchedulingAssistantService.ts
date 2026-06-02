import type { PrismaClient } from "@calcom/prisma/client";

import { DEFAULT_RECOMMENDATION_COUNT } from "../constants";
import type { AvailableSlotInput, SchedulingRecommendation } from "../types";
import { BookingPatternAnalyzer } from "./BookingPatternAnalyzer";
import {
  getLLMSummary,
  mergeLLMEnhancements,
  SchedulingAssistantLLMClient,
} from "./SchedulingAssistantLLMClient";
import { rankAvailableSlots } from "./SlotRecommendationEngine";

type RecommendParams = {
  userId: number;
  eventTypeId: number;
  eventTypeTitle: string;
  attendeeEmails: string[];
  timeZone: string;
  availableSlots: AvailableSlotInput[];
  maxRecommendations?: number;
  useAI?: boolean;
};

interface SchedulingAssistantServiceDeps {
  prismaClient: PrismaClient;
  llmClient?: SchedulingAssistantLLMClient;
}

export class SchedulingAssistantService {
  private readonly patternAnalyzer: BookingPatternAnalyzer;
  private readonly llmClient: SchedulingAssistantLLMClient;

  constructor(deps: SchedulingAssistantServiceDeps) {
    this.patternAnalyzer = new BookingPatternAnalyzer({ prismaClient: deps.prismaClient });
    this.llmClient = deps.llmClient ?? new SchedulingAssistantLLMClient();
  }

  async recommend(params: RecommendParams): Promise<{
    recommendations: SchedulingRecommendation[];
    summary?: string;
    patternsUsed: {
      organizerBookings: number;
      attendeeBookings: number;
      eventTypeBookings: number;
    };
    aiEnhanced: boolean;
  }> {
    const limit = params.maxRecommendations ?? DEFAULT_RECOMMENDATION_COUNT;

    if (params.availableSlots.length === 0) {
      return {
        recommendations: [],
        patternsUsed: { organizerBookings: 0, attendeeBookings: 0, eventTypeBookings: 0 },
        aiEnhanced: false,
      };
    }

    const context = await this.patternAnalyzer.analyzePatterns({
      userId: params.userId,
      eventTypeId: params.eventTypeId,
      attendeeEmails: params.attendeeEmails,
    });

    const scoredSlots = rankAvailableSlots(params.availableSlots, context, params.timeZone, limit);

    let finalSlots = scoredSlots;
    let summary: string | undefined;
    let aiEnhanced = false;

    if (params.useAI !== false && this.llmClient.isConfigured()) {
      const llmResponse = await this.llmClient.enhanceRecommendations({
        scoredSlots,
        context,
        eventTypeTitle: params.eventTypeTitle,
        attendeeEmails: params.attendeeEmails,
        timeZone: params.timeZone,
      });

      if (llmResponse) {
        finalSlots = mergeLLMEnhancements(scoredSlots, llmResponse);
        summary = getLLMSummary(llmResponse);
        aiEnhanced = true;
      }
    }

    return {
      recommendations: finalSlots.map((slot) => ({
        startTime: slot.startTime,
        endTime: slot.endTime,
        score: slot.score,
        reasons: slot.reasons,
      })),
      summary,
      patternsUsed: {
        organizerBookings: context.organizerPatterns.totalBookings,
        attendeeBookings: context.attendeePatterns.totalBookings,
        eventTypeBookings: context.eventTypePatterns.totalBookings,
      },
      aiEnhanced,
    };
  }
}
