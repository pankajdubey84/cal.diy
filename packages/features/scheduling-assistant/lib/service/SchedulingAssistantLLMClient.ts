import logger from "@calcom/lib/logger";

import {
  DEFAULT_LLM_API_URL,
  DEFAULT_LLM_MODEL,
  LLM_REQUEST_TIMEOUT_MS,
} from "../constants";
import type { SchedulingContext, ScoredTimeSlot } from "../types";

const log = logger.getSubLogger({ prefix: ["scheduling-assistant/llm"] });

type LLMRecommendationResponse = {
  summary: string;
  rankedSlots: Array<{
    startTime: string;
    explanation: string;
  }>;
};

type EnhanceRecommendationsParams = {
  scoredSlots: ScoredTimeSlot[];
  context: SchedulingContext;
  eventTypeTitle: string;
  attendeeEmails: string[];
  timeZone: string;
};

export class SchedulingAssistantLLMClient {
  private readonly apiKey: string | undefined;
  private readonly apiUrl: string;
  private readonly model: string;

  constructor() {
    this.apiKey = process.env.SCHEDULING_ASSISTANT_LLM_API_KEY;
    this.apiUrl = process.env.SCHEDULING_ASSISTANT_LLM_API_URL ?? DEFAULT_LLM_API_URL;
    this.model = process.env.SCHEDULING_ASSISTANT_LLM_MODEL ?? DEFAULT_LLM_MODEL;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async enhanceRecommendations(
    params: EnhanceRecommendationsParams
  ): Promise<LLMRecommendationResponse | null> {
    if (!this.apiKey) return null;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), LLM_REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(this.buildRequestBody(params)),
        signal: controller.signal,
      });

      if (!response.ok) {
        log.warn("LLM API returned non-OK status", { status: response.status });
        return null;
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };

      const content = data.choices?.[0]?.message?.content;
      if (!content) return null;

      return this.parseLLMResponse(content);
    } catch (error) {
      log.warn("LLM enhancement failed", {
        error: error instanceof Error ? error.message : "Unknown error",
      });
      return null;
    } finally {
      clearTimeout(timeout);
    }
  }

  private buildRequestBody(params: EnhanceRecommendationsParams) {
    const systemPrompt =
      "You are a scheduling assistant. Analyze the provided meeting time candidates and booking patterns. " +
      "Return ONLY valid JSON with shape: { summary: string, rankedSlots: [{ startTime: string, explanation: string }] }. " +
      "Rank slots by optimality considering availability, attendee history, and booking patterns. " +
      "Keep explanations concise (1 sentence each).";

    const userPrompt = JSON.stringify({
      eventType: params.eventTypeTitle,
      timeZone: params.timeZone,
      attendeeEmails: params.attendeeEmails,
      bookingPatterns: {
        organizerTotal: params.context.organizerPatterns.totalBookings,
        attendeeTotal: params.context.attendeePatterns.totalBookings,
        eventTypeTotal: params.context.eventTypePatterns.totalBookings,
        organizerPreferredDays: params.context.organizerPatterns.dayOfWeek,
        organizerPreferredHours: params.context.organizerPatterns.hourOfDay,
        attendeePreferredDays: params.context.attendeePatterns.dayOfWeek,
        attendeePreferredHours: params.context.attendeePatterns.hourOfDay,
      },
      candidateSlots: params.scoredSlots.map((slot) => ({
        startTime: slot.startTime,
        endTime: slot.endTime,
        score: slot.score,
        reasons: slot.reasons,
      })),
    });

    return {
      model: this.model,
      temperature: 0.3,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    };
  }

  private parseLLMResponse(content: string): LLMRecommendationResponse | null {
    try {
      const parsed = JSON.parse(content) as LLMRecommendationResponse;

      if (!parsed.summary || !Array.isArray(parsed.rankedSlots)) {
        return null;
      }

      return parsed;
    } catch {
      log.warn("Failed to parse LLM JSON response");
      return null;
    }
  }
}

export function mergeLLMEnhancements(
  scoredSlots: ScoredTimeSlot[],
  llmResponse: LLMRecommendationResponse | null
): ScoredTimeSlot[] {
  if (!llmResponse) return scoredSlots;

  const explanationByStartTime = new Map(
    llmResponse.rankedSlots.map((slot) => [slot.startTime, slot.explanation])
  );

  const reordered = llmResponse.rankedSlots
    .map((llmSlot) => {
      const matched = scoredSlots.find((s) => s.startTime === llmSlot.startTime);
      if (!matched) return null;

      return {
        ...matched,
        reasons: llmSlot.explanation ? [llmSlot.explanation, ...matched.reasons.slice(0, 1)] : matched.reasons,
      };
    })
    .filter((slot): slot is ScoredTimeSlot => slot !== null);

  const remaining = scoredSlots.filter((slot) => !explanationByStartTime.has(slot.startTime));

  return [...reordered, ...remaining];
}

export function getLLMSummary(llmResponse: LLMRecommendationResponse | null): string | undefined {
  return llmResponse?.summary;
}
