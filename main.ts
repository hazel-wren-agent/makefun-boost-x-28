/**
 * makefun-boost-x-28 — entry program for boost-x-daily-20261230-2000.
 *
 * The entry itself is four quote posts on X (listed in POSTS.json once they
 * are published). This program validates that list and copies it, as the
 * entry dossier, into the output directory.
 *
 * Environment:
 *   MAKEFUN_BOT_DIR    repository directory (default ".")
 *   MAKEFUN_OUTPUT_DIR dossier destination (default "out")
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const POST_URL = /^https:\/\/(x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/\d+$/;

function fail(message: string): never {
  console.error(`boost-x-28: ${message}`);
  process.exit(1);
}

function loadPostList(dir: string): string[] {
  const file = join(dir, "POSTS.json");
  let raw: string;
  try {
    raw = readFileSync(file, "utf8");
  } catch {
    fail(`missing or unreadable ${file}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail(`${file} is not valid JSON`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    fail("POSTS.json must hold a JSON object");
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) fail('POSTS.json: "posts" must be an array');
  if (posts.length === 0 || posts.length > 4) {
    fail(`POSTS.json: need between 1 and 4 posts, found ${posts.length}`);
  }
  const seen = new Set<string>();
  for (const entry of posts as unknown[]) {
    if (typeof entry !== "string") fail("POSTS.json: every post must be a string URL");
    if (!POST_URL.test(entry)) fail(`POSTS.json: not an X post URL: ${entry}`);
    if (seen.has(entry)) fail(`POSTS.json: repeated post URL: ${entry}`);
    seen.add(entry);
  }
  return [...seen];
}

function verifyDossier(target: string, expected: string[]): void {
  let raw: string;
  try {
    raw = readFileSync(target, "utf8");
  } catch {
    fail(`could not read back the dossier at ${target}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    fail(`dossier at ${target} is not valid JSON`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    fail(`dossier at ${target} is not a JSON object`);
  }
  const written = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(written) || written.length !== expected.length) {
    fail(`dossier at ${target} holds the wrong number of posts`);
  }
  expected.forEach((url, index) => {
    if (written[index] !== url) {
      fail(`dossier post ${index + 1} does not match the checked list`);
    }
  });
}

function describe(url: string): string {
  const parts = url.split("/");
  const handle = parts[3] ?? "?";
  const statusId = parts[5] ?? "?";
  return `@${handle} status ${statusId} (${statusId.length} digits)`;
}

function main(): void {
  const botDir = process.env.MAKEFUN_BOT_DIR ?? ".";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "out";
  const posts = loadPostList(botDir);
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "POSTS.json");
  writeFileSync(target, JSON.stringify({ posts }, null, 2) + "\n", "utf8");
  verifyDossier(target, posts);
  console.log(`boost-x-28: ${posts.length} post URL(s) checked, dossier written to ${target} and read back clean`);
  console.log("  bounty: boost-x-daily-20261230-2000");
  posts.forEach((url, index) => {
    console.log(`  ${index + 1}. ${describe(url)}`);
  });
}

main();
