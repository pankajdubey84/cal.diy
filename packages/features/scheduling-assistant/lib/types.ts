export type BookingPatternSummary = {
  totalPastBookings: number;
  preferredHours: number[];
  preferredDaysOfWeek: number[];
  attendeePreferredHours: number[];
  attendeePastBookingCount: number;
};

export type ScoredTimeSlot = {
  time: string;
  score: number;
  reasons: string[];
};

export type SchedulingRecommendation = {
  time: string;
  score: number;
  reasons: string[];
  rank: number;
};

export type SchedulingAssistantResult = {
  recommendations: SchedulingRecommendation[];
  summary: string;
  patterns: BookingPatternSummary;
  usedAi: boolean;
};
