/**
 * TOEFL iBT test format, 2026 update (effective 2026-01-21).
 *
 * Every number here comes from ETS's "TOEFL iBT Test: 2026 Update — Test Blueprint and
 * Specifications Document", read on 2026-11-11. ETS notes the specifications may see minor
 * revisions, so re-check them when ETS publishes a new version.
 *
 * Fields set to `null` are not stated in that document. They are listed in `unverified`
 * below and must be confirmed before the code relies on them.
 */

export type SectionId = "reading" | "listening" | "writing" | "speaking";
export type Cefr = "A1" | "A2" | "B1" | "B2" | "C1" | "C1+" | "C2";

export type TaskId =
  | "complete-the-words"
  | "read-in-daily-life"
  | "read-an-academic-passage"
  | "listen-and-choose-a-response"
  | "listen-to-a-conversation"
  | "listen-to-an-announcement"
  | "listen-to-an-academic-talk"
  | "build-a-sentence"
  | "write-an-email"
  | "write-for-an-academic-discussion"
  | "listen-and-repeat"
  | "take-an-interview";

export interface TaskSpec {
  id: TaskId;
  name: string;
  /** Lowest and highest CEFR level the task targets. */
  cefr: readonly [Cefr, Cefr];
  /** Number of items of this task in one test. */
  items: { min: number; max: number };
  /** "machine": right or wrong, checked in code. "ai": scored against a rubric. */
  scoredBy: "machine" | "ai";
  maxPointsPerItem: number;
  context: string;
  notes?: string;
}

export interface SectionSpec {
  id: SectionId;
  name: string;
  /** Two-stage adaptive: a router stage, then an easier or harder second module. */
  adaptive: boolean;
  /** Includes unscored trial items in Reading and Listening. */
  totalItems: number;
  rawPoints: number;
  timing:
    | {
        kind: "adaptive";
        routerMinutes: { min: number; max: number };
        moduleMinutes: { lower: number; upper: number };
      }
    | { kind: "linear"; minutes: number };
  tasks: readonly TaskSpec[];
}

export interface FormatSpec {
  id: string;
  effectiveFrom: string;
  sources: readonly { title: string; url: string; readOn: string }[];
  sectionOrder: readonly SectionId[];
  totals: { items: number; rawPoints: number; minMinutes: number; maxMinutes: number };
  sections: Record<SectionId, SectionSpec>;
  unverified: readonly string[];
}

export const toeflIbt2026: FormatSpec = {
  id: "toefl-ibt-2026",
  effectiveFrom: "2026-01-21",
  sources: [
    {
      title: "TOEFL iBT Test: 2026 Update — Test Blueprint and Specifications Document (ETS)",
      url: "https://www.ets.org/content/dam/ets-india/pdfs/toefl/toefl-ibt-test-specifications-2026.pdf",
      readOn: "2026-11-11",
    },
  ],
  sectionOrder: ["reading", "listening", "writing", "speaking"],
  totals: { items: 120, rawPoints: 145, minMinutes: 83, maxMinutes: 89 },
  sections: {
    reading: {
      id: "reading",
      name: "Reading",
      adaptive: true,
      totalItems: 50,
      rawPoints: 35,
      timing: {
        kind: "adaptive",
        routerMinutes: { min: 18, max: 21 },
        moduleMinutes: { lower: 9, upper: 9 },
      },
      tasks: [
        {
          id: "complete-the-words",
          name: "Complete the Words",
          cefr: ["B1", "C1+"],
          items: { min: 30, max: 30 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Academic",
          notes: "Fill in the missing letters of words in a short academic text.",
        },
        {
          id: "read-in-daily-life",
          name: "Read in Daily Life",
          cefr: ["A1", "C1"],
          items: { min: 5, max: 15 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Social and interpersonal",
          notes:
            "Short everyday texts (sign, menu, email, social media post), about 15–150 words, " +
            "in sets of 2 or 3 questions.",
        },
        {
          id: "read-an-academic-passage",
          name: "Read an Academic Passage",
          cefr: ["B1", "C2"],
          items: { min: 5, max: 15 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Academic",
          notes: "Passage of about 200 words followed by 5 questions.",
        },
      ],
    },
    listening: {
      id: "listening",
      name: "Listening",
      adaptive: true,
      totalItems: 47,
      rawPoints: 35,
      timing: {
        kind: "adaptive",
        routerMinutes: { min: 18, max: 18 },
        moduleMinutes: { lower: 7, upper: 11 },
      },
      tasks: [
        {
          id: "listen-and-choose-a-response",
          name: "Listen and Choose a Response",
          cefr: ["A1", "B2"],
          items: { min: 15, max: 19 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Social and interpersonal",
          notes: "A single spoken exchange; pick the best reply. Audio plays once.",
        },
        {
          id: "listen-to-a-conversation",
          name: "Listen to a Conversation",
          cefr: ["A2", "C1"],
          items: { min: 10, max: 10 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Social and interpersonal",
          notes: "Short conversation between two people.",
        },
        {
          id: "listen-to-an-announcement",
          name: "Listen to an Announcement",
          cefr: ["A2", "C1"],
          items: { min: 6, max: 10 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Campus and classroom",
          notes: "Classroom or campus announcement.",
        },
        {
          id: "listen-to-an-academic-talk",
          name: "Listen to an Academic Talk",
          cefr: ["A2", "C2"],
          items: { min: 8, max: 16 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Academic",
          notes: "Monologue of up to about 250 words.",
        },
      ],
    },
    writing: {
      id: "writing",
      name: "Writing",
      adaptive: false,
      totalItems: 12,
      rawPoints: 20,
      timing: { kind: "linear", minutes: 23 },
      tasks: [
        {
          id: "build-a-sentence",
          name: "Build a Sentence",
          cefr: ["A1", "C2"],
          items: { min: 10, max: 10 },
          scoredBy: "machine",
          maxPointsPerItem: 1,
          context: "Social and interpersonal",
          notes: "Put the given words in order to form a correct sentence.",
        },
        {
          id: "write-an-email",
          name: "Write an Email",
          cefr: ["B1", "C2"],
          items: { min: 1, max: 1 },
          scoredBy: "ai",
          maxPointsPerItem: 5,
          context: "Campus and classroom",
        },
        {
          id: "write-for-an-academic-discussion",
          name: "Write for an Academic Discussion",
          cefr: ["B1", "C2"],
          items: { min: 1, max: 1 },
          scoredBy: "ai",
          maxPointsPerItem: 5,
          context: "Academic",
        },
      ],
    },
    speaking: {
      id: "speaking",
      name: "Speaking",
      adaptive: false,
      totalItems: 11,
      rawPoints: 55,
      timing: { kind: "linear", minutes: 8 },
      tasks: [
        {
          id: "listen-and-repeat",
          name: "Listen and Repeat",
          cefr: ["A1", "C2"],
          items: { min: 7, max: 7 },
          scoredBy: "ai",
          maxPointsPerItem: 5,
          context: "Campus and classroom",
          notes: "Repeat a spoken sentence; sentences get longer and more complex.",
        },
        {
          id: "take-an-interview",
          name: "Take an Interview",
          cefr: ["A1", "C2"],
          items: { min: 4, max: 4 },
          scoredBy: "ai",
          maxPointsPerItem: 5,
          context: "Campus and classroom",
          notes: "Four questions on one topic, from factual to opinion.",
        },
      ],
    },
  },
  unverified: [
    "Time limit for each Writing task (the blueprint gives only 23 minutes for the section).",
    "Preparation and response time for each Speaking item.",
    "How many items are in the router stage versus the second-stage module.",
    "The routing rule (the score that sends a test taker to the upper module).",
    "Which items are unscored trial items in Reading and Listening.",
  ],
};

export const sectionsInOrder: readonly SectionSpec[] = toeflIbt2026.sectionOrder.map(
  (id) => toeflIbt2026.sections[id],
);
