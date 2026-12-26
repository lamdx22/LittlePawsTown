// Finds words of the game that nobody has translated. Runs before every build. The sources speak English; every part of the
// game keeps its translation in the `vi.ts` beside it (src/core, src/town, src/modules/<id>), and may lean on that of core and town.
//   node tools/check-words.mjs          tells what is wrong, and fails
//   node tools/check-words.mjs --todo   prints what is still to be translated, part by part, ready to be filled in
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
/** Nothing in these is read by a player. */
const SILENT = /^(falcon-game|main|game)\.ts$|^core\/(assets|audio|bonus|words)\.ts$|vi\.ts$/;
/** Looks like words, but is a name for the code: keys, classes, fonts. */
const CODE = /^(Space|Enter|Escape|Arrow\w+|Key[A-Z]|[a-z]+[A-Z]\w*|[a-z0-9]+([_-][a-z0-9]+)+|\d+ \d+px .*|A|E|an|sel|[XYZ]{3}|btn( \w+)?|use strict)$|[<>#;{}=]|^\.|px|\\n|:\/\//;
/** What these hold is not said. */
const MUTE = new Set(['class', 'className', 'id', 'key', 'img', 'icon', 'style', 'role', 'at', 'host', 'stat', 'shift', 'trade', 'kind', 'type', 'cloth', 'textAlign', 'textBaseline', 'cursor', 'behavior', 'block', 'inline', 'translate', 'aria-hidden', 'aria-checked', 'viewBox', 'd', 'fill', 'grow', 'opens', 'model', 'roof', 'wall', 'who', 'face']);
const DEAF = /^(console\.\w+|.*\.(querySelector(All)?|addEventListener|removeEventListener|toggleAttribute|closest|matches|getElementById|getContext|createElement|load|strike|hold|tool|startsWith|endsWith|includes|toggle|add|remove|contains|setProperty|getObjectByName|useBooster)|document\.\w+|sfx|make|put|shot|shotNow|has|give|take|count|stat|bonus|addBonus|slice|place|icon|setObstacles|getAttribute|crop|scatter|quad)$/;

const parts = new Map();
const partOf = (f) => { const [a, b] = f.split('/'); return a === 'modules' ? (b === 'index.ts' ? null : `modules/${b}`) : a; };
const problems = [];
/** Every text in the sources, said or not: a list may also translate a word that comes along in a sentence. */
const texts = new Set();
const names = new Set(['Little Paws Town', 'Little', 'Paws', 'Town']);

for (const f of readdirSync(SRC, { recursive: true }).map((f) => String(f).replaceAll('\\', '/')).filter((f) => f.endsWith('.ts') && !SILENT.test(f))) {
  const id = partOf(f);
  if (!id) continue;
  const part = parts.get(id) ?? parts.set(id, new Map()).get(id);
  const file = ts.createSourceFile(f, readFileSync(join(SRC, f), 'utf8'), ts.ScriptTarget.Latest, true);
  const at = (n) => `src/${f}:${file.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
  const note = (n, s) => { const k = s.trim(); if (k && !part.has(k)) part.set(k, at(n)); };
  /** Where the value of `n` goes: through `a ? b : c`, lists and brackets up to who uses it. */
  const user = (n) => {
    let p = n.parent, c = n;
    while (ts.isParenthesizedExpression(p) || ts.isArrayLiteralExpression(p) || ts.isAsExpression(p) || ts.isSatisfiesExpression?.(p) || (ts.isConditionalExpression(p) && p.condition !== c) || (ts.isBinaryExpression(p) && ['||', '??', '&&'].includes(p.operatorToken.getText()) && (p.right === c || p.operatorToken.getText() !== '&&'))) { c = p; p = p.parent; }
    return [p, c];
  };
  const muted = (n) => {
    const [p, c] = user(n);
    if (ts.isPropertyAssignment(p)) return p.name === c || MUTE.has(p.name.text) || (p.name.text === 'text' && false);
    if (ts.isBinaryExpression(p)) return /^[=!]==?$/.test(p.operatorToken.getText()) || (p.operatorToken.kind === ts.SyntaxKind.EqualsToken && /\.(font|textAlign|className|style|fillStyle|strokeStyle|lineCap|cssText|src|href|id|visibility|animation)$|style\.\w+$/.test(p.left.getText()));
    if (ts.isCaseClause(p) || ts.isElementAccessExpression(p) || ts.isLiteralTypeNode(p) || ts.isPropertyName?.(p)) return true;
    if (ts.isCallExpression(p)) return DEAF.test(p.expression.getText()) || (p.expression.getText() === 'button' && p.arguments.indexOf(c) === 2) || (p.expression.getText() === 'el' && p.arguments.indexOf(c) === 0) || (p.expression.getText() === 'quick' && p.arguments.indexOf(c) === 0);
    return false;
  };
  /** Said for sure: a kid of an element, the name on a button, a toast. */
  const said = (n) => {
    const [p, c] = user(n), i = ts.isCallExpression(p) ? p.arguments.indexOf(c) : -1, fn = i < 0 ? '' : p.expression.getText().replace(/^.*\./, '');
    return (fn === 'el' && i > 1) || (['button', 'toast', 'fly', 'title', 'tr', 'pop'].includes(fn) && (i === 0 || fn === 'title')) || (['row', 'link'].includes(fn) && (i === 1 || i === 2)) || ts.isTemplateSpan(p);
  };
  const visit = (n) => {
    if (ts.isImportDeclaration(n) || ts.isExportDeclaration(n) || ts.isTypeNode(n) || ts.isThrowStatement(n) || ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)) return;
    // lists of names
    if (ts.isVariableDeclaration(n) && n.name.getText() === 'NAMES') { n.initializer.elements.forEach((e) => names.add(e.text)); return; }
    if (f === 'town/people.ts' && ts.isPropertyAssignment(n) && n.name.text === 'name') { names.add(n.initializer.text); return; }
    if (ts.isTaggedTemplateExpression(n) && n.tag.getText() === 'phrase') {
      const q = n.template, key = ts.isNoSubstitutionTemplateLiteral(q) ? q.text : q.head.text + q.templateSpans.map((s, i) => `{${i}}${s.literal.text}`).join('');
      if (/[a-z]/i.test(key.replace(/\{\d\}/g, ''))) note(n, key);
      q.templateSpans?.forEach((s) => visit(s));
      return;
    }
    if (ts.isTemplateExpression(n)) {
      const bare = [n.head.text, ...n.templateSpans.map((s) => s.literal.text)].join(' ');
      if (!muted(n) && !CODE.test(bare) && /(^|\s)[A-Z][a-z]|[a-z]{2,} [a-z]{2,}/.test(bare) && !/^(say|tip) /.test(bare)) problems.push(`${at(n)}: write phrase\`…\` in front of ${n.getText().slice(0, 70)}`);
    }
    if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) {
      const s = n.text.trim();
      texts.add(s);
      const looks = /^[A-Z“][\w’' ,“”-]*[a-z.!?…]|[a-z,] [a-z]|[a-z][!?.…]$|^[A-Z]{2,}!?$/.test(s);
      if (/[a-z]{2}|^[A-Z]{2}/i.test(s) && !CODE.test(s) && !muted(n) && (looks || (said(n) && /^[a-z ]+$/i.test(s)))) note(n, s);
    }
    ts.forEachChild(n, visit);
  };
  visit(file);
}

const book = async (id) => { const p = join(SRC, id, 'vi.ts'); return existsSync(p) ? (await import(pathToFileURL(p).href)).vi : {}; };
const books = new Map(await Promise.all([...parts.keys()].map(async (id) => [id, await book(id)])));
const shared = { ...books.get('core'), ...books.get('town') }, todo = [], meant = new Map();
const small = (s) => (/^[a-z]/.test(s) ? s[0].toUpperCase() + s.slice(1) : s);
let n = 0;
for (const [id, part] of parts) {
  const mine = books.get(id), open = [];
  for (const [k, where] of part) {
    if (names.has(k)) continue;
    n++;
    if (!(k in mine) && !(k in shared) && !(small(k) in mine) && !(small(k) in shared)) { open.push([k, where]); problems.push(`${where}: not translated: ${JSON.stringify(k)}`); }
  }
  if (open.length) todo.push([id, open]);
  for (const [k, v] of Object.entries(mine)) {
    const holes = (s) => new Set((s.match(/\{\d~?\}/g) ?? []).map((h) => h[1]));
    const own = id === 'core' || id === 'town' ? [...parts.values()] : [part];
    if (!own.some((p) => p.has(k)) && !texts.has(k) && !texts.has(k[0].toLowerCase() + k.slice(1))) problems.push(`src/${id}/vi.ts: nobody says ${JSON.stringify(k)} any more`);
    if ([...holes(v)].some((h) => !holes(k).has(h))) problems.push(`src/${id}/vi.ts: ${JSON.stringify(v)} puts in something that ${JSON.stringify(k)} does not have`);
    const other = meant.get(k);
    if (other && other[1] !== v) problems.push(`src/${id}/vi.ts and src/${other[0]}/vi.ts mean different things by ${JSON.stringify(k)}: say it in another way in one of them`);
    meant.set(k, [id, v]);
  }
}
if (process.argv.includes('--todo')) {
  for (const [id, open] of todo) console.log(`## ${id}\n${open.map(([k]) => JSON.stringify(k)).join('\n')}`);
} else if (problems.length) {
  console.error(`${problems.slice(0, 60).join('\n')}${problems.length > 60 ? `\n… and ${problems.length - 60} more` : ''}\nSee "Ngôn ngữ" in ARCHITECTURE.md.`);
  process.exit(1);
} else console.log(`Words: ${n} of them, and all are there in Vietnamese.`);
