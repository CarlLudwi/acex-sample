/**
 * How to write good questions for each task, and the limits the checker enforces.
 *
 * Numbers marked in `unverified` are reasonable choices, not ETS facts. Everything else follows
 * the ETS 2026 test blueprint (see config/format/toefl-ibt-2026.ts).
 *
 * Generators (people, the Claude Code skill, scripts) read `guidelines`; the checker reads the
 * numeric limits. Keep both in step.
 */
import type { TaskId } from "./format/toefl-ibt-2026";

export interface Range {
  min: number;
  max: number;
}

export interface Blueprint {
  task: TaskId;
  /** Word limits for the main text. The checker reports an error outside them. */
  words?: { field: string; range: Range };
  /** Flesch–Kincaid grade the checker expects for B1–B2 and for C1–C2 texts (warning only). */
  readability?: { medium: Range; high: Range };
  topics: readonly string[];
  guidelines: readonly string[];
  unverified: readonly string[];
}

const academicTopics = [
  "biology",
  "ecology",
  "geology",
  "astronomy",
  "oceanography",
  "meteorology",
  "chemistry",
  "physics",
  "history",
  "archaeology",
  "anthropology",
  "psychology",
  "linguistics",
  "sociology",
  "economics",
  "business",
  "art history",
  "architecture",
  "music",
  "literature",
  "film and media",
  "environmental science",
  "agriculture",
  "urban planning",
  "public health",
  "education",
  "technology",
] as const;

const campusTopics = [
  "library",
  "housing",
  "registration",
  "dining",
  "fitness center",
  "study group",
  "lab safety",
  "internship",
  "club event",
  "transport",
  "health center",
  "IT help desk",
  "course deadline",
  "field trip",
  "career fair",
] as const;

// From the ETS blueprint: medium texts 7.4–10.5, harder texts 10.5–20.0 (Flesch–Kincaid).
const readingLevels = { medium: { min: 7.4, max: 10.5 }, high: { min: 10.5, max: 20 } };

const choiceRules = [
  "Exactly four options, one clearly correct. Every wrong option must be wrong for a reason a teacher could state in one sentence.",
  "Wrong options should be plausible: use words from the text, half-true statements, or the right idea with one detail changed. Never use joke options.",
  "Keep options similar in length and grammar so the answer is not given away by its form. Avoid 'all of the above' and 'none of the above'.",
  "Spread correct answers across positions A–D across the bank.",
  "The explanation says why the answer is right, quoting or pointing to the text, and briefly why each other option is wrong.",
];

export const blueprints: Record<TaskId, Blueprint> = {
  "complete-the-words": {
    task: "complete-the-words",
    words: { field: "passage", range: { min: 55, max: 110 } },
    readability: readingLevels,
    topics: academicTopics,
    guidelines: [
      "A short, self-contained academic paragraph, like the opening of a textbook section.",
      "The first sentence is complete, with no damaged words.",
      "From the second sentence on, damage every second word until there are exactly 10 damaged words, then leave the rest of the paragraph complete.",
      "Mark damaged words as [[word]]. Learners see the first half of the letters (rounded down) and type the rest.",
      "Do not damage proper nouns, numbers, or one-letter words. Skip them and damage the next suitable word.",
      "Each damaged word must have one answer that fits its letters, grammar and meaning. If another spelling is also right, list it: [[colour|color]].",
    ],
    unverified: [
      "10 damaged words per paragraph (three paragraphs make the 30 items in the ETS blueprint).",
      "The every-second-word rule and the paragraph length (55–110 words).",
    ],
  },
  "read-in-daily-life": {
    task: "read-in-daily-life",
    words: { field: "text", range: { min: 15, max: 150 } },
    topics: [
      ...campusTopics,
      "shopping",
      "restaurant",
      "apartment",
      "travel",
      "workplace",
      "community event",
    ],
    guidelines: [
      "A realistic everyday text: an email, notice, sign, menu, schedule, advertisement, text-message chat, social media post, flyer, form, instructions, or web page.",
      "Easier texts are short (15–50 words) and literal; harder texts are longer and need inference about purpose, tone or what happens next.",
      "Two or three questions per text. Mix detail, purpose and inference questions.",
      ...choiceRules,
    ],
    unverified: [
      "Word limits: the ETS blueprint gives 15–50 words for easy texts and up to 200 for reading overall.",
    ],
  },
  "read-an-academic-passage": {
    task: "read-an-academic-passage",
    words: { field: "passage", range: { min: 150, max: 210 } },
    readability: readingLevels,
    topics: academicTopics,
    guidelines: [
      "An academic passage of about 200 words with a title, in the style of an introductory university textbook.",
      "One clear main idea, supported by specific details, an example, and at least one relationship (cause–effect, contrast, or sequence).",
      "Exactly five questions, in this mix: one main-idea or purpose question, two detail questions, one inference question, and one vocabulary or reference question.",
      "A vocabulary question quotes the word: 'The word \"X\" in the passage is closest in meaning to'. The word must have a meaning a B2–C1 learner can infer from context.",
      ...choiceRules,
    ],
    unverified: ["The question mix within the five questions."],
  },
  "listen-and-choose-a-response": {
    task: "listen-and-choose-a-response",
    words: { field: "script", range: { min: 3, max: 30 } },
    topics: campusTopics,
    guidelines: [
      "One speaker says one short line, as in a real campus exchange.",
      "The options are four possible replies. Only one is a natural, relevant reply; the others are off-topic, answer a different question, or misread the tone.",
      ...choiceRules,
    ],
    unverified: ["Line length."],
  },
  "listen-to-a-conversation": {
    task: "listen-to-a-conversation",
    words: { field: "script", range: { min: 35, max: 150 } },
    topics: campusTopics,
    guidelines: [
      "A short, natural conversation between two people in a social or campus situation.",
      "Include natural spoken features: contractions, short replies, a change of plan or a problem to solve.",
      ...choiceRules,
    ],
    unverified: ["Script length and questions per conversation."],
  },
  "listen-to-an-announcement": {
    task: "listen-to-an-announcement",
    words: { field: "script", range: { min: 35, max: 120 } },
    topics: campusTopics,
    guidelines: [
      "A classroom or campus announcement by one speaker: a change, a deadline, an event, or instructions.",
      ...choiceRules,
    ],
    unverified: ["Script length and questions per announcement."],
  },
  "listen-to-an-academic-talk": {
    task: "listen-to-an-academic-talk",
    words: { field: "script", range: { min: 120, max: 250 } },
    topics: academicTopics,
    guidelines: [
      "A short lecture or academic talk by one speaker, up to about 250 words.",
      "Spoken style: signposting ('So, today…', 'Now, here's the interesting part'), an example, and a conclusion.",
      ...choiceRules,
    ],
    unverified: ["Questions per talk."],
  },
  "build-a-sentence": {
    task: "build-a-sentence",
    topics: [...campusTopics, "daily life", "plans", "opinions"],
    guidelines: [
      "A two-line exchange: person A says something, person B replies. B's reply is the sentence to build.",
      "Split B's reply into 4–7 pieces (single words or short phrases). Fixed words at the start or end go in `before` / `after`.",
      "The reply must test one grammar point, e.g. question word order, an embedded question, a relative clause, a passive, or a conditional.",
      "Exactly one order of the pieces should be correct. If another order is also fully correct, list it in `alternatives`.",
      "Optionally add one distractor piece that looks possible but is ungrammatical in every position. Check that the distractor cannot replace other pieces to make a different correct sentence (e.g. 'said' replacing 'told us').",
      "Do not make a piece optional: if the sentence is still correct without a piece (such as 'that' after 'suggested'), leave that piece out.",
    ],
    unverified: ["Number of pieces and the use of distractors."],
  },
  "write-an-email": {
    task: "write-an-email",
    topics: campusTopics,
    guidelines: [
      "A campus or academic situation where the learner writes to a professor, staff member, or classmate.",
      "Three tasks for the email, such as explain a problem, ask for something, and suggest a solution.",
      "The situation needs a polite, semi-formal tone and gives enough detail to write 80–150 words.",
    ],
    unverified: ["Time limit and expected length."],
  },
  "write-for-an-academic-discussion": {
    task: "write-for-an-academic-discussion",
    topics: academicTopics,
    guidelines: [
      "A professor posts a question on a class discussion board (60–120 words) that invites an opinion with reasons.",
      "Two students reply (40–90 words each) with different views and different reasons, so the learner can agree, disagree, or add a new point.",
      "The question must be open: reasonable people could argue either side.",
    ],
    unverified: ["Time limit and expected length (about 100 words is widely reported)."],
  },
  "listen-and-repeat": {
    task: "listen-and-repeat",
    topics: campusTopics,
    guidelines: [
      "A setting (for example a guide showing new students around the library) and seven sentences the guide says.",
      "Sentences grow from about 4 words to about 20 words, from one simple clause to sentences with relative or dependent clauses.",
      "Natural spoken English with contractions; no rare words.",
    ],
    unverified: ["Sentence lengths."],
  },
  "take-an-interview": {
    task: "take-an-interview",
    topics: academicTopics,
    guidelines: [
      "An interviewer is researching a topic and asks the learner four questions about it.",
      "Questions move from personal and factual to opinion, explanation and prediction.",
    ],
    unverified: ["Preparation and answer time."],
  },
};
