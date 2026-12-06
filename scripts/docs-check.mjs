// Prüft die Doku: Markdown-Links, Pflichtdateien und das Anforderungs-Backlog.
// Aufruf: npm run docs:check
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const errors = [];
const err = (m) => errors.push(m);

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    if (['node_modules', 'dist', '.git', 'coverage'].includes(n)) continue;
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.md')) out.push(p);
  }
  return out;
}

// 1) Relative Links in allen Markdown-Dateien müssen existieren
const mdFiles = walk(root);
for (const f of mdFiles) {
  const text = readFileSync(f, 'utf8').replace(/```[\s\S]*?```/g, '');
  for (const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const href = m[1];
    if (/^(https?:|mailto:|#)/.test(href)) continue;
    const target = resolve(dirname(f), href.split('#')[0]);
    if (!existsSync(target)) err(`${relative(root, f)}: Link ins Leere: ${href}`);
  }
}

// 2) Pflichtdateien
const required = [
  'README.md', 'AGENTS.md', 'CONTRIBUTING.md', 'CHANGELOG.md', 'docs/README.md', 'docs/onboarding.md',
  'docs/req42/00-vision-ziele.md', 'docs/req42/01-stakeholder.md', 'docs/req42/02-scope-kontext.md', 'docs/req42/03-backlog.md', 'docs/req42/04-glossar.md',
  ...[
    '01-einfuehrung-ziele', '02-randbedingungen', '03-kontext', '04-loesungsstrategie', '05-bausteine', '06-laufzeit',
    '07-verteilung', '08-konzepte', '09-entscheidungen', '10-qualitaet', '11-risiken-schulden', '12-glossar',
  ].map((c) => `docs/arc42/${c}.md`),
];
for (const r of required) if (!existsSync(join(root, r))) err(`Pflichtdatei fehlt: ${r}`);

// 3) Backlog: IDs eindeutig, Status gültig, Nachweis und Code vorhanden und existent (Rückverfolgbarkeit)
const backlog = join(root, 'docs/req42/03-backlog.md');
const trace = { done: 0, tested: 0, manualOnly: [] };
if (existsSync(backlog)) {
  const ids = new Set();
  const valid = ['geplant', 'später', 'in Arbeit', 'umgesetzt'];
  for (const line of readFileSync(backlog, 'utf8').split('\n')) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 7 || !/^(FR|QR)-\d+$/.test(cells[1])) continue;
    const [, id, , status, proof, code] = cells;
    if (ids.has(id)) err(`Backlog: ID doppelt: ${id}`);
    ids.add(id);
    if (!valid.includes(status)) err(`Backlog ${id}: ungültiger Status "${status}"`);
    if (status === 'umgesetzt') {
      trace.done++;
      if (!proof) err(`Backlog ${id}: umgesetzt, aber ohne Nachweis`);
      if (!code) err(`Backlog ${id}: umgesetzt, aber ohne Code-Verweis`);
      const tests = [...proof.matchAll(/\b(tests\/[\w./-]+)/g)];
      if (tests.length > 0) trace.tested++;
      else trace.manualOnly.push(id);
      for (const m of proof.matchAll(/\b((?:tests|scripts|src)\/[\w./-]+)/g)) if (!existsSync(join(root, m[1]))) err(`Backlog ${id}: Nachweis-Datei fehlt: ${m[1]}`);
      for (const m of code.matchAll(/\b((?:src|scripts)\/[\w./-]+)/g)) if (!existsSync(join(root, m[1]))) err(`Backlog ${id}: Code-Datei fehlt: ${m[1]}`);
    }
  }
  if (ids.size === 0) err('Backlog: keine Anforderungen gefunden');
}

// 4) ADR-Index vollständig
const adrDir = join(root, 'docs/adr');
const adrIndex = readFileSync(join(adrDir, 'README.md'), 'utf8');
for (const f of readdirSync(adrDir)) if (/^\d{4}-.*\.md$/.test(f) && !adrIndex.includes(f)) err(`ADR nicht im Index: ${f}`);

if (errors.length) {
  console.error(`Doku-Prüfung: ${errors.length} Problem(e)\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Doku-Prüfung ok (${mdFiles.length} Markdown-Dateien).`);
console.log(`Rückverfolgbarkeit: ${trace.done} umgesetzte Anforderungen, ${trace.tested} mit automatischem Test, ohne Test: ${trace.manualOnly.join(', ') || 'keine'}.`);
