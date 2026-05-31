import { OPENAI_API_KEY, OPENAI_SCHEDULING_MODEL } from "@calcom/lib/constants";
import logger from "@calcom/lib/logger";

import type { BookingPatternSummary, ScoredTimeSlot } from "./types";

type EnhanceParams = {
  scoredSlots: ScoredTimeSlot[];
  patterns: BookingPatternSummary;
  eventTitle?: string;
  timeZone?: string;
};

type AiEnhancementResult = {
  rankedTimes: string[];
  summary: string;
};

export class OpenAiSchedulingProvider {
  static isConfigured(): boolean {
    return !!OPENAI_API_KEY;
  }

  static async enhanceRecommendations({
    scoredSlots,
    patterns,
    eventTitle,
    timeZone,
  }: EnhanceParams): Promise<AiEnhancementResult | null> {
    if (!OPENAI_API_KEY || scoredSlots.length === 0) {
      return null;
    }

    const slotContext = scoredSlots.map((slot, index) => ({
      rank: index + 1,
      time: slot.time,
      score: slot.score,
      reasons: slot.reasons,
    }));

    const systemPrompt = `You are a scheduling assistant. Given available meeting slots and booking history patterns, recommend the best times.
Respond with valid JSON only: { "rankedTimes": ["ISO8601", ...], "summary": "1-2 sentence explanation" }
Pick up to 5 times from the provided slots only. Do not invent times.`;

    const userPrompt = JSON.stringify({
      eventTitle,
      timeZone,
      patterns,
      candidateSlots: slotContext,
    });

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: OPENAI_SCHEDULING_MODEL,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
        }),
      });

      if (!response.ok) {
        logger.warn(`OpenAiSchedulingProvider: API returned ${response.status}`);
        return null;
      }

      const data = (await response.json()) as {
        choices?: { message?: { content?: string } }[];
      };

      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        return null;
      }

      const parsed = JSON.parse(content) as AiEnhancementResult;
      const validTimes = new Set(scoredSlots.map((slot) => slot.time));
      const rankedTimes = (parsed.rankedTimes ?? []).filter((time) => validTimes.has(time));

      if (rankedTimes.length === 0) {
        return null;
      }

      return {
        rankedTimes,
        summary: parsed.summary || "",
      };
    } catch (error) {
      logger.error("OpenAiSchedulingProvider.enhanceRecommendations() failed:", error);
      return null;
    }
  }
}
