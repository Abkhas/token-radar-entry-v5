import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { boardIssue, buildRadar, dataScript, modelCard, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
function option(name: string, fallback: string): string {
  const prefix = `--${name}=`;
  const equal = process.argv.find(arg => arg.startsWith(prefix));
  if (equal) return equal.slice(prefix.length);
  const index = process.argv.indexOf(`--${name}`);
  return index >= 0 && process.argv[index + 1] ? process.argv[index + 1]! : fallback;
}
const inputArg = option('input', '/input');
const inputPath = inputArg.endsWith('.json') ? inputArg : join(inputArg, 'snapshot.json');
const output = resolve(option('output', process.env.MAKEFUN_OUTPUT_DIR ?? '/output'));
if (!existsSync(inputPath)) throw new Error(`Missing snapshot: ${inputPath}`);
const snapshot = parseSnapshot(readFileSync(inputPath, 'utf8'));
const { board, radar } = buildRadar(snapshot);
const issue = boardIssue(board, snapshot);
if (issue) throw new Error(`Board validation failed: ${issue}`);
mkdirSync(output, { recursive: true });
writeFileSync(join(output, 'board.json'), `${JSON.stringify({ rows: board })}\n`);
writeFileSync(join(output, 'data.js'), dataScript(radar));
function copyTree(from: string, to: string) {
  if (!existsSync(from)) throw new Error(`Missing required directory: ${from}`);
  mkdirSync(to, { recursive: true });
  for (const name of readdirSync(from)) {
    if (name.startsWith('.')) continue;
    const source = join(from, name), target = join(to, name), stat = statSync(source);
    if (stat.isDirectory()) copyTree(source, target);
    else if (stat.isFile()) copyFileSync(source, target);
  }
}
copyTree(join(here, 'dashboard'), join(output, 'dashboard'));
copyTree(join(here, 'screenshots'), join(output, 'screenshots'));
// Named to sort first: the dossier's text stops at 65,536 bytes, so the model card
// must lead the source block to be read whole.
writeFileSync(join(output, 'dashboard', '00-model-card.md'), modelCard(radar));
const dossier = buildDossier(output, { text_max_bytes: 65_536, screenshots: { max: 4, max_bytes: 524_288 }, dashboard: { max_files: 400, max_bytes: 4_194_304 } });
writeFileSync(join(output, 'dossier.json'), dossier);
process.stdout.write(`Wrote ${board.length} ranked rows (${snapshot.watchlist.length} watchlist covered), ${radar.live_size} live-token references and dossier to ${output}\n`);
