/** Reading and writing the item files in /content. Node only. */
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ZodError } from "zod";
import { contentItem, SECTION_OF_TASK, type ContentItem } from "./schema";

export type Stage = "items" | "drafts";

export function contentRoot(root = process.cwd()): string {
  return path.join(root, "content");
}

/** content/items/<section>/<task>/<id>.json or content/drafts/<task>/<id>.json */
export function itemPath(
  item: Pick<ContentItem, "id" | "task">,
  stage: Stage,
  root?: string,
): string {
  const base = contentRoot(root);
  return stage === "items"
    ? path.join(base, "items", SECTION_OF_TASK[item.task], item.task, `${item.id}.json`)
    : path.join(base, "drafts", item.task, `${item.id}.json`);
}

export interface LoadedFile {
  file: string;
  stage: Stage;
  item?: ContentItem;
  /** Parse or format errors. When present, `item` is undefined. */
  errors: string[];
}

async function listJson(dir: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true, recursive: true });
  } catch {
    return [];
  }
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".json"))
    .map((e) => path.join(e.parentPath, e.name))
    .sort();
}

function describe(error: ZodError): string[] {
  return error.issues.map((issue) => `${issue.path.join(".") || "(file)"}: ${issue.message}`);
}

export async function loadFile(file: string, stage: Stage): Promise<LoadedFile> {
  let raw: unknown;
  try {
    raw = JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    return { file, stage, errors: [`Not valid JSON: ${(error as Error).message}`] };
  }
  const result = contentItem.safeParse(raw);
  if (!result.success) return { file, stage, errors: describe(result.error) };
  return { file, stage, item: result.data, errors: [] };
}

export async function loadStage(stage: Stage, root?: string): Promise<LoadedFile[]> {
  const files = await listJson(path.join(contentRoot(root), stage));
  return Promise.all(files.map((file) => loadFile(file, stage)));
}

/** Stable JSON: object keys sorted, so the same content always hashes the same. */
export function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => a.localeCompare(b));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Changes whenever what learners see or the answer key changes; review notes do not count. */
export function contentHash(item: Pick<ContentItem, "task" | "cefr" | "content">): string {
  return createHash("sha256")
    .update(stable({ task: item.task, cefr: item.cefr, content: item.content }))
    .digest("hex")
    .slice(0, 16);
}

/** Writes an item with a fixed key order and two-space indents. */
export async function writeItem(file: string, item: ContentItem): Promise<void> {
  const ordered = {
    id: item.id,
    task: item.task,
    formatVersion: item.formatVersion,
    cefr: item.cefr,
    difficulty: item.difficulty,
    topic: item.topic,
    source: item.source,
    content: item.content,
    review: item.review,
  };
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(ordered, null, 2)}\n`);
}

export async function moveItem(from: string, to: string, item: ContentItem): Promise<void> {
  await mkdir(path.dirname(to), { recursive: true });
  await rename(from, to);
  await writeItem(to, item);
}
