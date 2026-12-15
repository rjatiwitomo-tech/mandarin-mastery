export type Rating = 1 | 2 | 3 | 4; // 1: Lupa, 2: Sulit, 3: Ingat, 4: Mudah

export interface SRSState {
  status: 'new' | 'learning' | 'review' | 'mastered';
  ease_factor: number;
  interval_days: number;
  repetitions: number;
}

export interface SRSResult extends SRSState {
  next_review_date: string;
}

export function calculateSM2(rating: Rating, prev?: Partial<SRSState>): SRSResult {
  let ease_factor = prev?.ease_factor ?? 2.5;
  let interval_days = prev?.interval_days ?? 0;
  let repetitions = prev?.repetitions ?? 0;

  if (rating === 1) {
    repetitions = 0;
    interval_days = 0;
    ease_factor = Math.max(1.3, ease_factor - 0.2);
  } else {
    if (repetitions === 0) {
      interval_days = rating === 4 ? 3 : 1;
    } else if (repetitions === 1) {
      interval_days = rating === 2 ? 3 : rating === 3 ? 6 : 8;
    } else {
      const multiplier = rating === 2 ? 0.8 : rating === 4 ? 1.3 : 1.0;
      interval_days = Math.round(interval_days * ease_factor * multiplier);
    }

    repetitions += 1;

    if (rating === 2) ease_factor = Math.max(1.3, ease_factor - 0.15);
    if (rating === 4) ease_factor = ease_factor + 0.15;
  }

  let status: SRSState['status'] = 'learning';
  if (interval_days >= 21) {
    status = 'mastered';
  } else if (interval_days >= 1) {
    status = 'review';
  }

  const nextDate = new Date();
  if (interval_days === 0) {
    nextDate.setMinutes(nextDate.getMinutes() + 10);
  } else {
    nextDate.setDate(nextDate.getDate() + interval_days);
  }

  return {
    status,
    ease_factor: Number(ease_factor.toFixed(2)),
    interval_days,
    repetitions,
    next_review_date: nextDate.toISOString(),
  };
}