#!/usr/bin/env node
/** Garde-fou : un nom de store déclaré dans `@egen-civitas/core-contracts` n'est réécrit dans aucun autre fichier source. */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const contracts = 'packages/contracts/src/index.ts';
const names = [...readFileSync(contracts, 'utf8').matchAll(/_STORE = '([^']+)'/g)].map((m) => m[1]);
const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'packages'], {
  encoding: 'utf8',
  maxBuffer: 32 * 1024 * 1024,
})
  .split('\n')
  .filter((f) => /\/src\/.*\.tsx?$/.test(f) && !/(\.test\.|mock)/.test(f) && f !== contracts);

const offenders = [];
for (const file of files) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, index) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return;
      for (const name of names) {
        if (line.includes(`'${name}'`)) offenders.push(`${file}:${index + 1} → ${name}`);
      }
    });
}

if (offenders.length) {
  console.error(`✗ store partagé redéclaré hors de @egen-civitas/core-contracts :\n  ${offenders.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ ${names.length} stores partagés, déclarés une seule fois`);
