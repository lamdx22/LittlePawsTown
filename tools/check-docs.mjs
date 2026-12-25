// Do the documents still tell the truth about where things are? Every file they name must exist, every `NAME` they place in a file
// must be there, and every module must have its row in ARCHITECTURE.md. Run it with `npm run check:docs`.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const agents = join(ROOT, '.claude/agents');
const DOCS = ['ARCHITECTURE.md', 'PROJECT-STATUS.md', 'README.md', ...(existsSync(agents) ? readdirSync(agents).map((f) => `.claude/agents/${f}`) : [])];
/** The documents write `farm/data.ts` for src/modules/farm/data.ts, and so on. */
const BASES = ['', 'src', 'src/modules', 'src/core', 'src/town', 'src/assets', 'tests', 'tools', 'tools/art'];
/** Made by a build or by a run, so not always there; and the example module of ARCHITECTURE.md, which is not part of the game. */
const MADE = /^(dist|node_modules|tests\/out|src\/modules\/forage)\b/;
const find = (path) => BASES.map((b) => join(ROOT, b, path)).find((f) => existsSync(f));

const wrong = [];
let files = 0, names = 0;
for (const doc of DOCS) {
  const text = readFileSync(join(ROOT, doc), 'utf8').replace(/```[\s\S]*?```/g, (code) => code.replace(/[^\n]/g, ' '));
  const line = (at) => `${doc}:${text.slice(0, at).split('\n').length}`;
  // `path/to/file.ts`, `path/to/folder/` and [links](file.md)
  for (const m of text.matchAll(/`([\w.-]+(?:\/[\w.-]+)*(?:\.(?:ts|mjs|py|css|glb|md|json|html)|\/))(?::\d+)?`|\]\((?!https?:|#)([^)\s#]+)/g)) {
    const path = m[1] ?? m[2];
    if (MADE.test(path)) continue;
    files++;
    // a bare data.ts or style.css is meant for each module
    if (!find(path) && !/^(data\.ts|style\.css|index\.ts)$/.test(path)) wrong.push(`${line(m.index)} names ${path}, which is not there`);
  }
  // `NAME` trong `file.ts`, `NAME` của `file.ts`
  for (const m of text.matchAll(/((?:`\w+`(?:, | và )?)+) (?:trong|của|ở) `([\w./-]+\.(?:ts|mjs))`/g)) {
    const file = find(m[2]);
    if (!file) continue;
    const code = readFileSync(file, 'utf8');
    for (const [, name] of m[1].matchAll(/`(\w+)`/g)) { names++; if (!new RegExp(`\\b${name}\\b`).test(code)) wrong.push(`${line(m.index)} looks for ${name} in ${m[2]}, which does not have it`); }
  }
}
const modules = readdirSync(join(ROOT, 'src/modules')).filter((m) => statSync(join(ROOT, 'src/modules', m)).isDirectory()), rows = readFileSync(join(ROOT, 'ARCHITECTURE.md'), 'utf8').split('\n').filter((l) => l.startsWith('| `')).map((l) => l.split('|')[1]).join();
for (const m of modules) if (!rows.includes(`\`${m}\``)) wrong.push(`ARCHITECTURE.md has no row for the module ${m}`);

if (wrong.length) { console.error(`Documents:\n  ${wrong.join('\n  ')}`); process.exit(1); }
console.log(`Documents: ${files} files and ${names} names are where ${DOCS.length} documents say, and all ${modules.length} modules are described.`);
