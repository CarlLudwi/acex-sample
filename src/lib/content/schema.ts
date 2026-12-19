/**
 * The format of every question in the bank (`content/items/**` and `content/drafts/**`).
 *
 * One JSON file holds one item. An "item" here is the unit a test presents together:
 * a passage with its questions, a conversation with its questions, a set of sentences to
 * repeat, or a single writing prompt.
 *
 * Change this file only together with FORMAT_VERSION and a migration of the existing files.
 */
import { z } from "zod";
import type { SectionId, TaskId } from "@config/format/toefl-ibt-2026";

export const FORMAT_VERSION = 1;

/** File-name prefix for each task, e.g. `rap-0001.json`. */
export const ID_PREFIX = {
  "complete-the-words": "ctw",
  "read-in-daily-life": "rdl",
  "read-an-academic-passage": "rap",
  "listen-and-choose-a-response": "lcr",
  "listen-to-a-conversation": "lcv",
  "listen-to-an-announcement": "lan",
  "listen-to-an-academic-talk": "lat",
  "build-a-sentence": "bas",
  "write-an-email": "wem",
  "write-for-an-academic-discussion": "wad",
  "listen-and-repeat": "lar",
  "take-an-interview": "tai",
} as const satisfies Record<TaskId, string>;

export const SECTION_OF_TASK = {
  "complete-the-words": "reading",
  "read-in-daily-life": "reading",
  "read-an-academic-passage": "reading",
  "listen-and-choose-a-response": "listening",
  "listen-to-a-conversation": "listening",
  "listen-to-an-announcement": "listening",
  "listen-to-an-academic-talk": "listening",
  "build-a-sentence": "writing",
  "write-an-email": "writing",
  "write-for-an-academic-discussion": "writing",
  "listen-and-repeat": "speaking",
  "take-an-interview": "speaking",
} as const satisfies Record<TaskId, SectionId>;

export const TASK_IDS = Object.keys(ID_PREFIX) as TaskId[];

const text = z.string().trim().min(1);
const isoDate = z.iso.date();
export const cefrLevel = z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]);
export type CefrLevel = z.infer<typeof cefrLevel>;

export const QUESTION_TYPES = [
  "main-idea",
  "detail",
  "inference",
  "vocabulary",
  "purpose",
  "reference",
  "organization",
  "negative-detail",
  "speaker-attitude",
  "prediction",
  "best-response",
  "function",
] as const;

/** A four-option multiple-choice question. `answer` is the index of the correct option. */
export const choiceQuestion = z
  .object({
    id: z.string().regex(/^q\d+$/, 'Question ids are "q1", "q2", …'),
    type: z.enum(QUESTION_TYPES),
    stem: text,
    options: z.array(text).length(4),
    answer: z.number().int().min(0).max(3),
    /** Why the answer is right and, briefly, why the others are wrong. Shown after answering. */
    explanation: text,
  })
  .strict();
export type ChoiceQuestion = z.infer<typeof choiceQuestion>;

/** A voice in a listening or speaking script. Used to pick text-to-speech voices. */
export const speaker = z
  .object({
    id: z.string().regex(/^[A-Z]$/, "Speaker ids are single capital letters"),
    name: text.optional(),
    role: text,
    gender: z.enum(["female", "male"]),
    accent: z.enum(["us", "ca", "uk", "au"]),
  })
  .strict();

const audio = z.object({ src: text, durationSec: z.number().positive() }).strict().optional();

const scriptLine = z.object({ speaker: z.string().regex(/^[A-Z]$/), text }).strict();

const listeningContent = (questions: { min: number; max: number }) =>
  z
    .object({
      /** One line shown before the audio, e.g. "Listen to a conversation between two students." */
      context: text,
      speakers: z.array(speaker).min(1).max(3),
      script: z.array(scriptLine).min(1),
      audio,
      questions: z.array(choiceQuestion).min(questions.min).max(questions.max),
    })
    .strict();

const hash = z.string().regex(/^[0-9a-f]{16}$/);

export const review = z
  .object({
    /** A solver that did not see the answer key answered the item. */
    blindCheck: z
      .object({
        by: text,
        date: isoDate,
        contentHash: hash,
        result: z.enum(["agree", "disagree", "ambiguous"]),
        notes: z.array(z.string()),
      })
      .strict()
      .optional(),
    /** A person read the item and approved it. Required for every item before launch. */
    human: z.object({ by: text, date: isoDate, contentHash: hash }).strict().optional(),
  })
  .strict();
export type Review = z.infer<typeof review>;

const source = z
  .object({
    kind: z.enum(["generated", "written"]),
    /** Who or what made it, e.g. "claude-code" or a contributor's name. */
    by: text,
    model: text.optional(),
    date: isoDate,
  })
  .strict();

function item<T extends TaskId, C extends z.ZodType>(task: T, content: C) {
  return z
    .object({
      id: z
        .string()
        .regex(
          new RegExp(`^${ID_PREFIX[task]}-\\d{4}$`),
          `Id must look like ${ID_PREFIX[task]}-0001`,
        ),
      task: z.literal(task),
      formatVersion: z.literal(FORMAT_VERSION),
      cefr: cefrLevel,
      /** 0 = easiest, 1 = hardest. A guess until real answers recalibrate it. */
      difficulty: z.number().min(0).max(1).nullable(),
      topic: text,
      source,
      content,
      review: review.default({}),
    })
    .strict();
}

export const completeTheWords = item(
  "complete-the-words",
  z
    .object({
      /**
       * The paragraph. Each damaged word is written `[[word]]`; other accepted spellings follow
       * a bar: `[[colour|color]]`. Learners see the first half of the word and type the rest.
       */
      passage: text,
    })
    .strict(),
);

export const readInDailyLife = item(
  "read-in-daily-life",
  z
    .object({
      genre: z.enum([
        "email",
        "notice",
        "sign",
        "menu",
        "schedule",
        "advertisement",
        "text-messages",
        "social-media-post",
        "flyer",
        "form",
        "instructions",
        "web-page",
      ]),
      title: text.optional(),
      /** Plain text. Line breaks are kept. */
      text,
      questions: z.array(choiceQuestion).min(2).max(3),
    })
    .strict(),
);

export const readAnAcademicPassage = item(
  "read-an-academic-passage",
  z.object({ title: text, passage: text, questions: z.array(choiceQuestion).length(5) }).strict(),
);

export const listenAndChooseAResponse = item(
  "listen-and-choose-a-response",
  listeningContent({ min: 1, max: 1 }),
);
export const listenToAConversation = item(
  "listen-to-a-conversation",
  listeningContent({ min: 1, max: 5 }),
);
export const listenToAnAnnouncement = item(
  "listen-to-an-announcement",
  listeningContent({ min: 1, max: 5 }),
);
export const listenToAnAcademicTalk = item(
  "listen-to-an-academic-talk",
  listeningContent({ min: 1, max: 6 }),
);

export const buildASentence = item(
  "build-a-sentence",
  z
    .object({
      /** What the first person says. */
      context: z.object({ speaker: text, text }).strict(),
      response: z
        .object({
          speaker: text,
          /** Fixed words shown before the blanks (may be empty). */
          before: z.string().default(""),
          /** Fixed words or punctuation shown after the blanks, e.g. "?". */
          after: z.string().default(""),
          /** The pieces in the correct order. They are shuffled when shown. */
          chunks: z.array(text).min(3).max(8),
        })
        .strict(),
      /** Extra pieces that do not belong in the sentence. */
      distractors: z.array(text).max(2).default([]),
      /** Other complete orders of `chunks` that are also correct. */
      alternatives: z.array(z.array(text)).default([]),
      explanation: text,
    })
    .strict(),
);

export const writeAnEmail = item(
  "write-an-email",
  z
    .object({
      scenario: text,
      recipient: z.object({ name: text, role: text }).strict(),
      /** What the email must do, shown as bullet points. */
      tasks: z.array(text).min(2).max(4),
    })
    .strict(),
);

const post = z.object({ name: text, post: text }).strict();

export const writeForAnAcademicDiscussion = item(
  "write-for-an-academic-discussion",
  z
    .object({
      course: text,
      professor: post,
      students: z.array(post).length(2),
    })
    .strict(),
);

export const listenAndRepeat = item(
  "listen-and-repeat",
  z
    .object({
      scenario: text,
      speaker,
      sentences: z.array(z.object({ text, audio }).strict()).length(7),
    })
    .strict(),
);

export const takeAnInterview = item(
  "take-an-interview",
  z
    .object({
      scenario: text,
      interviewer: speaker,
      questions: z.array(z.object({ text, audio }).strict()).length(4),
    })
    .strict(),
);

export const contentItem = z.discriminatedUnion("task", [
  completeTheWords,
  readInDailyLife,
  readAnAcademicPassage,
  listenAndChooseAResponse,
  listenToAConversation,
  listenToAnAnnouncement,
  listenToAnAcademicTalk,
  buildASentence,
  writeAnEmail,
  writeForAnAcademicDiscussion,
  listenAndRepeat,
  takeAnInterview,
]);

export type ContentItem = z.infer<typeof contentItem>;
export type ItemOf<T extends TaskId> = Extract<ContentItem, { task: T }>;

/** Items whose questions have one right answer, so a blind solver can check them. */
export type ChoiceItem = Extract<ContentItem, { content: { questions: ChoiceQuestion[] } }>;

export function isChoiceItem(item: ContentItem): item is ChoiceItem {
  return (
    "questions" in item.content &&
    item.content.questions.length > 0 &&
    typeof (item.content.questions[0] as { answer?: unknown }).answer === "number"
  );
}
