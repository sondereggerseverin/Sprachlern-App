import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  State,
  type Card as FsrsCard,
  type FSRS,
  type FSRSParameters,
  type Grade,
} from "ts-fsrs";
import type { CardState, Rating, ReviewLogEntry } from "@sprachlern/schema";

/** The FSRS part of a card. Pure data, derived from the review log. */
export interface MemoryState {
  due: Date;
  stability: number;
  difficulty: number;
  state: CardState;
  reps: number;
  lapses: number;
  learningSteps: number;
  scheduledDays: number;
  lastReviewAt: Date | null;
}

export interface SchedulerOptions {
  /** Target probability of recall at the due date. Default 0.9. */
  desiredRetention?: number;
  /** Per-user optimised FSRS-6 weights (21 values). Defaults to the library's. */
  weights?: readonly number[];
  /** Fuzz spreads due dates; disabled for deterministic replay and tests. */
  enableFuzz?: boolean;
}

const STATE_TO_FSRS: Readonly<Record<CardState, State>> = {
  new: State.New,
  learning: State.Learning,
  review: State.Review,
  relearning: State.Relearning,
};

const FSRS_TO_STATE: Readonly<Record<State, CardState>> = {
  [State.New]: "new",
  [State.Learning]: "learning",
  [State.Review]: "review",
  [State.Relearning]: "relearning",
};

export class MemoryScheduler {
  private readonly engine: FSRS;

  constructor(options: SchedulerOptions = {}) {
    const overrides: Partial<FSRSParameters> = {
      request_retention: options.desiredRetention ?? 0.9,
      enable_fuzz: options.enableFuzz ?? false,
    };
    if (options.weights) overrides.w = [...options.weights];
    this.engine = fsrs(generatorParameters(overrides));
  }

  /** A card that has never been reviewed, due immediately. */
  newMemoryState(now: Date): MemoryState {
    return fromFsrs(createEmptyCard(now));
  }

  /** Applies one review and returns the next memory state. */
  review(state: MemoryState, rating: Rating, at: Date): MemoryState {
    const result = this.engine.next(toFsrs(state), at, rating as Grade);
    return fromFsrs(result.card);
  }

  /** Probability (0–1) that the learner can recall the card at `at`. */
  retrievability(state: MemoryState, at: Date): number {
    if (state.state === "new" || state.lastReviewAt === null) return 0;
    return this.engine.get_retrievability(toFsrs(state), at, false);
  }

  /**
   * Rebuilds a card's memory state from its review log.
   *
   * The log is the source of truth across devices: entries are de-duplicated by id and
   * replayed in time order, so merging two offline devices can never conflict.
   */
  replay(createdAt: Date, log: readonly ReviewLogEntry[]): MemoryState {
    const unique = new Map<string, ReviewLogEntry>();
    for (const entry of log) unique.set(entry.id, entry);
    const ordered = [...unique.values()].sort(
      (a, b) => a.reviewedAt.getTime() - b.reviewedAt.getTime() || a.id.localeCompare(b.id),
    );
    return ordered.reduce(
      (state, entry) => this.review(state, entry.rating, entry.reviewedAt),
      this.newMemoryState(createdAt),
    );
  }
}

function toFsrs(state: MemoryState): FsrsCard {
  const card: FsrsCard = {
    due: state.due,
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: 0,
    scheduled_days: state.scheduledDays,
    learning_steps: state.learningSteps,
    reps: state.reps,
    lapses: state.lapses,
    state: STATE_TO_FSRS[state.state],
  };
  if (state.lastReviewAt) card.last_review = state.lastReviewAt;
  return card;
}

function fromFsrs(card: FsrsCard): MemoryState {
  return {
    due: card.due,
    stability: card.stability,
    difficulty: card.difficulty,
    state: FSRS_TO_STATE[card.state],
    reps: card.reps,
    lapses: card.lapses,
    learningSteps: card.learning_steps,
    scheduledDays: card.scheduled_days,
    lastReviewAt: card.last_review ?? null,
  };
}
