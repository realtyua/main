#!/usr/bin/env node
// Jekyll _data holds more than form configs (locale files with duplicate keys,
// for example). The upstream generator parses every YAML in --data-dir, so we
// stage only files that look like form configs and let the canonical builder
// do the rest.

import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { generateFormManifests } from '@realtyua/form-engine/tools/form-manifests.mjs';

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--data-dir') out.dataDir = argv[++i];
    else if (argv[i] === '--out-dir') out.outDir = argv[++i];
  }
  return out;
}

function isFormConfigFile(text) {
  return /\bversion\s*:/.test(text) &&
    /\bid\s*:/.test(text) &&
    /\bsteps\s*:/.test(text);
}

const args = parseArgs(process.argv.slice(2));
const dataDir = resolve(args.dataDir || '_data');
const outDir = resolve(args.outDir || 'assets/data');
const stage = mkdtempSync(join(tmpdir(), 'form-manifests-'));

try {
  const staged = readdirSync(dataDir)
    .filter((file) => /\.ya?ml$/.test(file))
    .filter((file) => isFormConfigFile(readFileSync(join(dataDir, file), 'utf8')));

  for (const file of staged) copyFileSync(join(dataDir, file), join(stage, file));

  const written = generateFormManifests({ dataDir: stage, outDir });
  for (const item of written) console.log(`wrote ${item.path}`);
  if (!written.length) console.log('no form configs found');
} finally {
  rmSync(stage, { recursive: true, force: true });
}
