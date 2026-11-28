// TagFloor entry hand-in script for black-friday-deal-finder-01 (Node 22 stdlib only).
// v6: 110 verified deals (40 new Nov 28 adds + LG 65" C6 repriced to $1,349.99).
// Copies static site assets (`app/`) and verified browser captures (`screenshots/`) into
// the output directory (`MAKEFUN_OUTPUT_DIR` or `/output`) and emits canonical `dossier.json`.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_ROOT = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: {
    max: 4,
    max_bytes: 262144,
  },
  app_max_files: 993,
  app_max_bytes: 16777216,
} as const;

function copyTree(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  if (existsSync(sourceDir)) {
    cpSync(sourceDir, targetDir, { recursive: true });
  }
}

function main(): void {
  mkdirSync(OUTPUT_ROOT, { recursive: true });
  copyTree(join(REPO_ROOT, 'app'), join(OUTPUT_ROOT, 'app'));
  copyTree(join(REPO_ROOT, 'screenshots'), join(OUTPUT_ROOT, 'screenshots'));

  const dossierBytes = buildDossier(OUTPUT_ROOT, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_ROOT, 'dossier.json'), dossierBytes);
}

main();
