/** Valid sample items for tests. Not part of the question bank. */
import type { ContentItem, ItemOf } from "./schema";

const meta = {
  formatVersion: 1 as const,
  difficulty: 0.5,
  source: { kind: "written" as const, by: "tests", date: "2026-11-11" },
  review: {},
};

export const passageItem: ItemOf<"read-an-academic-passage"> = {
  ...meta,
  id: "rap-0001",
  task: "read-an-academic-passage",
  cefr: "B2",
  topic: "ecology",
  content: {
    title: "Seed Dispersal by Ants",
    passage:
      "Many plants depend on animals to move their seeds away from the parent plant. One of the most surprising partners is the ant. Some plants attach a small, fatty structure called an elaiosome to each seed. Ants carry the seed back to their nest, eat the elaiosome, and then discard the seed in a waste chamber or just outside the nest. This behavior benefits the plant in several ways. The seed travels a short distance, which reduces competition with the parent. It is also placed in soil that is rich in nutrients from the ants' waste. Finally, seeds hidden underground are less likely to be eaten by birds or mice. Researchers estimate that thousands of plant species use this strategy, which suggests that it evolved independently many times. The relationship is not entirely one-sided, however: ants gain a reliable source of food, especially in early spring when other resources are scarce.",
    questions: [
      {
        id: "q1",
        type: "main-idea",
        stem: "What is the passage mainly about?",
        options: [
          "How ants build their nests",
          "A partnership in which ants spread plant seeds",
          "Why birds and mice eat seeds",
          "The nutrients found in forest soil",
        ],
        answer: 1,
        explanation: "The passage describes how ants move seeds and how both sides benefit.",
      },
      {
        id: "q2",
        type: "detail",
        stem: "What do ants eat?",
        options: ["The whole seed", "The elaiosome", "Other insects", "Leaves of the parent plant"],
        answer: 1,
        explanation: "Ants eat the elaiosome and discard the seed.",
      },
      {
        id: "q3",
        type: "detail",
        stem: "Which is NOT given as a benefit to the plant?",
        options: [
          "Less competition with the parent plant",
          "Nutrient-rich soil",
          "Protection from seed-eating animals",
          "Faster growth of the parent plant",
        ],
        answer: 3,
        explanation: "The passage names the other three benefits, not faster growth of the parent.",
      },
      {
        id: "q4",
        type: "inference",
        stem: "What can be inferred about the strategy?",
        options: [
          "It appeared in one ancestor plant only",
          "It developed separately in different plant groups",
          "It is harmful to ants",
          "It only works in dry climates",
        ],
        answer: 1,
        explanation: "It 'evolved independently many times'.",
      },
      {
        id: "q5",
        type: "vocabulary",
        stem: 'The word "scarce" in the passage is closest in meaning to',
        options: ["plentiful", "limited", "expensive", "hidden"],
        answer: 1,
        explanation: "Scarce means in short supply.",
      },
    ],
  },
};

export const gapsItem: ItemOf<"complete-the-words"> = {
  ...meta,
  id: "ctw-0001",
  task: "complete-the-words",
  cefr: "B2",
  topic: "geology",
  content: {
    passage:
      "Volcanoes form where melted rock rises to the surface of the Earth. Most [[of]] them are [[found]] along the [[edges]] of tectonic [[plates]], where the [[crust]] is thin [[or]] broken. When [[pressure]] builds up [[inside]] the magma [[chamber]], [[an]] eruption can begin. Scientists watch these mountains closely so that they can warn nearby towns in time.",
  },
};

export const sentenceItem: ItemOf<"build-a-sentence"> = {
  ...meta,
  id: "bas-0001",
  task: "build-a-sentence",
  cefr: "B1",
  topic: "library",
  content: {
    context: { speaker: "Maya", text: "I can't find the reading for tomorrow's class." },
    response: {
      speaker: "Leo",
      before: "Do you know",
      after: "?",
      chunks: ["where", "the professor", "posted", "it"],
    },
    distractors: ["did"],
    alternatives: [],
    explanation: "An embedded question keeps statement word order: where + subject + verb.",
  },
};

export const emailItem: ItemOf<"write-an-email"> = {
  ...meta,
  id: "wem-0001",
  task: "write-an-email",
  cefr: "B2",
  topic: "course deadline",
  content: {
    scenario:
      "You are taking an introductory economics course. The final project is due on Friday, but you were sick for most of this week and could not finish the data analysis section.",
    recipient: { name: "Professor Chen", role: "your economics professor" },
    tasks: [
      "Explain why your project is not finished",
      "Ask for an extension",
      "Suggest a new date and explain what you will do by then",
    ],
  },
};

export const repeatItem: ItemOf<"listen-and-repeat"> = {
  id: "lar-0001",
  task: "listen-and-repeat",
  formatVersion: 1,
  cefr: "B1",
  difficulty: 0.4,
  topic: "library",
  source: { kind: "written", by: "tests", date: "2026-11-11" },
  review: {},
  content: {
    scenario: "A librarian is showing you around. Listen and repeat what she says.",
    speaker: { id: "A", role: "librarian", gender: "female", accent: "uk" },
    sentences: [
      { text: "Welcome to the library." },
      { text: "The library opens at nine." },
      { text: "You can't bring food upstairs." },
      { text: "Study rooms are on the second floor." },
      { text: "Please return your books before the end of term." },
      { text: "If you need help, ask at the desk by the entrance." },
      { text: "The printers, which are next to the stairs, take both cash and student cards." },
    ],
  },
};

export const interviewItem: ItemOf<"take-an-interview"> = {
  id: "tai-0001",
  task: "take-an-interview",
  formatVersion: 1,
  cefr: "B1",
  difficulty: 0.4,
  topic: "education",
  source: { kind: "written", by: "tests", date: "2026-11-11" },
  review: {},
  content: {
    scenario: "A researcher is asking students about how they study.",
    interviewer: { id: "A", role: "researcher", gender: "female", accent: "us" },
    questions: [
      { text: "Where do you usually study?" },
      { text: "Tell me about a time you studied with other people." },
      { text: "Do you think studying at night is a good idea? Why?" },
      { text: "How might studying change in the future?" },
    ],
  },
};

export function clone<T extends ContentItem>(item: T): T {
  return structuredClone(item);
}
