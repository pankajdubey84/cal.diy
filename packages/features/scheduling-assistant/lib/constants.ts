export const DEFAULT_RECOMMENDATION_COUNT = 5;
export const MAX_RECOMMENDATION_COUNT = 10;
export const MIN_RECOMMENDATION_COUNT = 1;

export const DEFAULT_LOOKBACK_DAYS = 180;
export const MAX_BOOKING_HISTORY_RECORDS = 100;

export const MAX_ATTENDEE_EMAILS = 10;
export const MAX_DATE_RANGE_DAYS = 14;

export const LLM_REQUEST_TIMEOUT_MS = 30_000;
export const DEFAULT_LLM_MODEL = "gpt-4o-mini";
export const DEFAULT_LLM_API_URL = "https://api.openai.com/v1/chat/completions";

export const SCORE_WEIGHTS = {
  attendeeDayMatch: 25,
  attendeeHourMatch: 25,
  organizerDayMatch: 20,
  organizerHourMatch: 20,
  eventTypePatternMatch: 15,
  midDayPreference: 5,
} as const;
