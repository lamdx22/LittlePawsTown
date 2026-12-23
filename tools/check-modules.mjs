// Keeps the parts of the game apart. Runs before every build; fails when a file reaches where it may not:
//   src/core     knows neither the town nor any module
//   src/town     knows core, but no module
//   src/modules  know core and town, but never each other (only modules/index.ts lists them all)
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const ALLOWED = { core: ['core'], town: ['core', 'town'], modules: ['core', 'town'] };
/** Files outside the three folders that anybody may use. */
const SHARED = ['falcon-game', 'assets'];

const problems = [];
const lines = {};
for (const file of readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith('.ts'))) {
  const text = readFileSync(join(SRC, file), 'utf8');
  const [layer, part] = file.split(sep);
  if (!ALLOWED[layer]) continue;
  const mine = layer === 'modules' ? part : null;
  if (mine === 'index.ts') continue;
  if (mine) lines[mine] = (lines[mine] ?? 0) + text.split('\n').length;
  for (const [, path] of text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.[^'"]+)['"]/g)) {
    const [toLayer, toPart] = relative(SRC, resolve(SRC, dirname(file), path)).split(sep);
    if (ALLOWED[layer].includes(toLayer) || SHARED.includes(toLayer) || (mine && toLayer === 'modules' && toPart === mine)) continue;
    problems.push(`src/${file.split(sep).join('/')} may not import ${path}`);
  }
}
if (problems.length) {
  console.error(`${problems.join('\n')}\nModules meet through src/town (slots.ts, stats.ts) and src/core/bonus.ts. See ARCHITECTURE.md.`);
  process.exit(1);
}
console.log(`Modules keep apart: ${Object.entries(lines).map(([m, n]) => `${m} ${n}`).join(', ')}`);
