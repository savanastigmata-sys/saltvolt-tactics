// SALTVOLT — entry point. Copies the static game and its screenshots into the
// output directory, then writes the dossier the scorer rebuilds and compares.
import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTreeIntoOutput(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) throw new Error(`missing ${name}/ next to main.ts`);
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyTreeIntoOutput('game');
copyTreeIntoOutput('screenshots');

// Fail loudly here rather than at the grader if the hand-in is incomplete:
// the game must boot from game/index.html with 3-4 screenshots beside it.
if (!existsSync(join(outputDir, 'game', 'index.html'))) {
  throw new Error('game/index.html missing from output');
}
const shotCount = readdirSync(join(outputDir, 'screenshots'))
  .filter((name) => /\.(png|jpe?g)$/i.test(name)).length;
if (shotCount < 3 || shotCount > 4) {
  throw new Error(`expected 3-4 screenshots, found ${shotCount}`);
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
const shotNames = readdirSync(join(outputDir, 'screenshots')).sort();
console.log(`SALTVOLT dossier written: ${dossier.length} bytes to ${outputDir}`);
console.log(`screenshots: ${shotNames.join(', ')} (cover: ${shotNames[0]})`);
