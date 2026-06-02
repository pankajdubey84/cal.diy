export type TimePatternHistogram = {
  dayOfWeek: Record<number, number>;
  hourOfDay: Record<number, number>;
  totalBookings: number;
};

export type SchedulingContext = {
  organizerPatterns: TimePatternHistogram;
  attendeePatterns: TimePatternHistogram;
  eventTypePatterns: TimePatternHistogram;
};

export type ScoredTimeSlot = {
  startTime: string;
  endTime: string;
  score: number;
  reasons: string[];
};

export type SchedulingRecommendation = {
  startTime: string;
  endTime: string;
  score: number;
  reasons: string[];
  aiSummary?: string;
};

export type AvailableSlotInput = {
  time: string;
  durationMinutes: number;
};
