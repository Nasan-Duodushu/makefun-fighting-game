// Hands in Midnight Kitchen Duel (Node 22, standard library only): validates
// the entry against the gate caps first, copies game/ and screenshots/ from
// beside this file to /output, writes /output/dossier.json with the vendored
// make.fun library, then reads the dossier back and checks the copied tree
// matches the source — a partial copy refuses loudly instead of handing over
// a bad entry. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Gate caps (competition rules): game/ at most 993 entries / 48 MiB, index.html
// at most 1 MiB, 3–4 screenshots at most 256 KiB each, dossier at most 1.5 MiB.
const GAME_MAX_FILES = 993;
const GAME_MAX_BYTES = 50331648;
const INDEX_MAX_BYTES = 1048576;
const SHOT_MAX = 4;
const SHOT_MAX_BYTES = 262144;

function fail(message: string): never {
  console.error(`main.ts: refusing to hand in: ${message}`);
  process.exit(1);
}

function surveyTree(dir: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      entries += 1;
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) bytes += statSync(path).size;
      else fail(`${path} is not a plain file or directory`);
    }
  }
  return { entries, bytes };
}

function isImage(path: string): boolean {
  const head = readFileSync(path).subarray(0, 8);
  const png = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
  const jpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  return png || jpeg;
}

// ---- validate before copying anything ----
const indexPath = join(here, 'game', 'index.html');
if (!existsSync(indexPath)) fail('game/index.html is missing');
if (statSync(indexPath).size > INDEX_MAX_BYTES) fail(`game/index.html is over ${INDEX_MAX_BYTES} bytes`);
const gameSurvey = surveyTree(join(here, 'game'));
if (gameSurvey.entries > GAME_MAX_FILES) fail(`game/ has ${gameSurvey.entries} entries (max ${GAME_MAX_FILES})`);
if (gameSurvey.bytes > GAME_MAX_BYTES) fail(`game/ is ${gameSurvey.bytes} bytes (max ${GAME_MAX_BYTES})`);
if (!existsSync(join(here, 'LICENSE'))) fail('LICENSE is missing (the repo needs an OSI-approved license)');

const shotNames = readdirSync(join(here, 'screenshots'))
  .filter((name) => !name.startsWith('.'))
  .sort();
if (shotNames.length < 3 || shotNames.length > SHOT_MAX) fail(`screenshots/ holds ${shotNames.length} images (need 3–4)`);
for (const name of shotNames) {
  if (!/^[A-Za-z0-9._-]{1,128}$/.test(name) || name.startsWith('-')) fail(`screenshots/${name}: illegal screenshot name`);
  const path = join(here, 'screenshots', name);
  if (statSync(path).size > SHOT_MAX_BYTES) fail(`screenshots/${name} is over ${SHOT_MAX_BYTES} bytes`);
  if (!isImage(path)) fail(`screenshots/${name} is neither a PNG nor a JPEG`);
}

// ---- copy, then write the dossier ----
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: SHOT_MAX, max_bytes: SHOT_MAX_BYTES },
  game_max_files: GAME_MAX_FILES,
  game_max_bytes: GAME_MAX_BYTES,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) fail(`buildDossier refused the entry: ${err.message}`);
  throw err;
}

// ---- verify what was handed over ----
const dossierPath = join(out, 'dossier.json');
const dossierBytes = statSync(dossierPath).size;
if (dossierBytes > 1572864) fail(`dossier.json is ${dossierBytes} bytes (max 1.5 MiB)`);
const dossier = JSON.parse(readFileSync(dossierPath, 'utf8'));
const dossierNames = (dossier.images ?? []).map((image: { name: string }) => image.name);
if (dossierNames.length !== shotNames.length) fail(`dossier.json holds ${dossierNames.length} screenshots, but screenshots/ holds ${shotNames.length}`);
for (let i = 0; i < shotNames.length; i += 1) {
  if (dossierNames[i] !== shotNames[i]) fail(`dossier.json names screenshot ${i + 1} as ${dossierNames[i] ?? '(missing)'}, expected ${shotNames[i]}`);
}
if (dossier.cover !== 0) fail(`dossier.json cover is ${dossier.cover}, expected 0 (the first screenshot by name)`);
const copied = surveyTree(join(out, 'game'));
if (copied.entries !== gameSurvey.entries || copied.bytes !== gameSurvey.bytes) {
  fail(`copied game/ (${copied.entries} entries, ${copied.bytes} bytes) does not match the source (${gameSurvey.entries} entries, ${gameSurvey.bytes} bytes)`);
}
console.log(`handed over game/ (${gameSurvey.entries} entries, ${gameSurvey.bytes} bytes) + ${shotNames.length} screenshots — dossier.json ${dossierBytes} bytes`);
