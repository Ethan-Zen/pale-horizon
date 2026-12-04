// Pale Horizon's hand-in program (Node 22, standard library only).
//
// The game itself is game/: plain static files a desktop browser opens offline, no build step and
// no network request. This program only hands the entry in — it lays game/ and screenshots/ beside
// dossier.json in the output directory, and writes that dossier with the vendored make.fun library,
// which is the one summary the judge reads.
//
// Locally, MAKEFUN_OUTPUT_DIR stands in for the grader's /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The caps below are the scorer's own (reference/gate.json). Where they disagree with a file we
// ship, buildDossier refuses the whole entry rather than trimming it, so a local run is where the
// refusal is read.

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const target = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Copies one directory of the entry into the output, keeping its tree shape. */
function stage(name: string): void {
  const from = join(root, name);
  if (!existsSync(from)) return;
  cpSync(from, join(target, name), { recursive: true, force: true });
}

/** What buildDossier will refuse, in one line each, so a local run names every file at fault. */
function audit(): string[] {
  const notes: string[] = [];
  const gameDir = join(target, 'game');
  if (!existsSync(gameDir)) {
    notes.push('game/ is missing from the output: the entry has no game to judge');
    return notes;
  }
  let entries = 0;
  let bytes = 0;
  const walk = (dir: string, prefix: string): void => {
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      const path = prefix === '' ? item.name : `${prefix}/${item.name}`;
      entries += 1;
      const stat = lstatSync(join(dir, item.name));
      if (stat.isSymbolicLink()) notes.push(`game/${path} is a link: game/ holds plain files only`);
      else if (stat.isDirectory()) walk(join(dir, item.name), path);
      else bytes += stat.size;
      if (Buffer.byteLength(path) > CAPS.game_path_max_bytes) notes.push(`game/${path} is a path over ${CAPS.game_path_max_bytes} bytes`);
    }
  };
  walk(gameDir, '');
  if (entries > CAPS.game_max_files) notes.push(`game/ holds ${entries} files and directories, over ${CAPS.game_max_files}`);
  if (bytes > CAPS.game_max_bytes) notes.push(`game/ comes to ${bytes} bytes, over ${CAPS.game_max_bytes}`);

  const shots = join(target, 'screenshots');
  if (existsSync(shots)) {
    const names = readdirSync(shots).filter((name) => !name.startsWith('.')).sort();
    if (names.length > CAPS.screenshots.max) notes.push(`screenshots/ holds ${names.length} images, over ${CAPS.screenshots.max}`);
    for (const name of names) {
      const size = lstatSync(join(shots, name)).size;
      if (size > CAPS.screenshots.max_bytes) notes.push(`screenshots/${name} is ${size} bytes, over ${CAPS.screenshots.max_bytes}`);
      const head = Buffer.alloc(3);
      const fd = openSync(join(shots, name), 'r');
      try {
        readSync(fd, head, 0, 3, 0);
      } finally {
        closeSync(fd);
      }
      const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
      const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!png && !jpeg) notes.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
    if (names.length < 3) notes.push(`screenshots/ holds ${names.length} images; the bounty asks for 3 or 4`);
  } else {
    notes.push('screenshots/ is missing: the judge reads the game through those frames');
  }
  return notes;
}

mkdirSync(target, { recursive: true });
stage('game');
mkdirSync(join(target, 'screenshots'), { recursive: true });
stage('screenshots');

try {
  writeFileSync(join(target, 'dossier.json'), buildDossier(target, CAPS));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  const notes = audit();
  console.error('main.ts: dossier.json not written — buildDossier refuses this entry:');
  for (const note of notes) console.error(`  ${note}`);
  console.error(`  (it stopped at: ${error.message})`);
  process.exitCode = 1;
}
