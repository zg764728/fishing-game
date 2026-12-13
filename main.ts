// Mallowmere: Last Light Angler — hand-in program for make.fun's best fishing game bounty.
//
// The game itself is the static site under game/ (index.html plus ES modules, no build step,
// no network). This program copies game/ and screenshots/ beside this file into the output
// directory (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json
// there with the vendored make.fun library, so the judge reads exactly what was handed in.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: 160 KiB of source text in the dossier, at most four
// screenshots of 256 KiB each, and game/ held to 993 entries / 48 MiB / 1000-byte paths.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Preflight: fail loudly here, with the path named, rather than handing the
// grader a half-copied entry. The dossier library re-checks the caps itself.
function preflight(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(repoDir, 'game', 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const shotsDir = join(repoDir, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > caps.screenshots.max) {
    problems.push(`screenshots/ holds ${shots.length} images, the gate wants 3 or 4`);
  }
  for (const shot of shots) {
    const bytes = statSync(join(shotsDir, shot)).size;
    if (bytes > caps.screenshots.max_bytes) {
      problems.push(`screenshots/${shot} is ${bytes} bytes, over the ${caps.screenshots.max_bytes} cap`);
    }
    if (!/\.(png|jpe?g)$/i.test(shot)) {
      problems.push(`screenshots/${shot} is not a PNG or JPEG`);
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const shotCount = readdirSync(join(outputDir, 'screenshots'))
    .filter((name) => !name.startsWith('.')).length;
  console.log(
    `main.ts: handed in game/ with ${shotCount} screenshots; ` +
    `dossier.json is ${Buffer.byteLength(dossier)} bytes.`,
  );
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
