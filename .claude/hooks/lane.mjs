// Keeps an agent in its lane. In the head of an agent's file, before Edit, Write and Bash:
//   node .claude/hooks/lane.mjs src/ tools/     it may only change files under these; without any, it may change none in the project
// Whatever an agent is told, some files belong to others, and what leaves this computer is decided by the user in the main chat.
import { isAbsolute, relative, resolve } from 'node:path';

const stop = (why) => { console.error(why); process.exit(2); };
let input;
try { let text = ''; for await (const part of process.stdin) text += part; input = JSON.parse(text); } catch { stop('The hook could not read what is about to happen, so it does not let it happen.'); }

const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd, mine = process.argv.slice(2), { file_path, notebook_path, command } = input.tool_input ?? {};
/** Owned by Falcon IDE, by the user, or by this machine. */
const OTHERS = ['src/falcon-game.ts', 'GAMEPLAY-IDEAS.md', 'GAMEPLAY-SCENARIOS.md', 'packages/', 'design/', '.git/', '.claude/', '.codex/', '.mcp.json', '.falcon/checks/', '.falcon/checkpoints/', '.falcon-publish/', 'node_modules/', 'dist/'];

const file = file_path ?? notebook_path;
if (file) {
  const path = relative(root, resolve(root, file)).replaceAll('\\', '/'), under = (list) => list.some((p) => (p.endsWith('/') ? path.toLowerCase().startsWith(p.toLowerCase()) : path.toLowerCase() === p.toLowerCase()));
  // outside of the project (notes in a temporary folder) the usual permissions decide
  if (path.startsWith('..') || isAbsolute(path)) process.exit(0);
  if (under(OTHERS)) stop(`${path} is not for agents to change. Say in your report what should be changed there, and why.`);
  if (!under(mine)) stop(`${path} is outside of your part (${mine.join(', ') || 'you only read'}). Say in your report what should be changed there, and why.`);
}
if (command && /\bgit\b(?:\s+-[-\w]+(?:[= ]\S+)?)*\s+(?:push|commit|reset|restore|checkout|switch|clean|stash|rebase|merge|tag|branch\s+-[dD])\b/.test(command)) stop('Agents do not commit, push, or throw changes away. Leave the changes in the working copy and report; the main chat commits.');
if (command && /\b(?:npm\s+publish|gh\s+(?:pr|release|repo)|chromium\.launch|puppeteer\.launch|playwright\s+(?:test|install)|chrome(?:\.exe)?\s.*--headless)\b/.test(command)) stop('Not from an agent: publishing is decided in the main chat, and browsers are only opened through tests/run.mjs, tests/look.mjs or the falcon-browser tool.');
