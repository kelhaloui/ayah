import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Rebuild descriptive metadata and the scoped cache after editing the TV files.
const root = fileURLToPath(new URL('../270/', import.meta.url));
function filesIn(directory, prefix = '') {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const relative = prefix + entry.name;
    return entry.isDirectory() ? filesIn(join(directory, entry.name), relative + '/') : [relative];
  }).sort();
}
const files = filesIn(root);
const digest = createHash('sha256');
for (const file of files) {
  if (['build-info.json', 'SHA256SUMS.txt', 'README.md'].includes(file)) continue;
  let bytes = readFileSync(join(root, file));
  if (file === 'service-worker.js') {
    bytes = Buffer.from(bytes.toString().replace(/var CACHE = CACHE_PREFIX \+ '[^']+';/, "var CACHE = CACHE_PREFIX + 'REVISION';"));
  }
  digest.update(file + '\0').update(bytes).update('\0');
}
const revision = digest.digest('hex').slice(0, 16);
const infoPath = join(root, 'build-info.json');
const info = JSON.parse(readFileSync(infoPath, 'utf8'));
info.version = readFileSync(join(root, '../VERSION'), 'utf8').trim();
info.letter_recordings = readdirSync(join(root, '../sounds-190')).filter(file => file.endsWith('.mp3')).length;
info.revision = revision;
info.colour_remote_controls = true;
info.number_key_fallback = '1–9';
writeFileSync(infoPath, JSON.stringify(info, null, 2) + '\n');
const workerPath = join(root, 'service-worker.js');
writeFileSync(workerPath, readFileSync(workerPath, 'utf8').replace(/var CACHE = CACHE_PREFIX \+ '[^']+';/, "var CACHE = CACHE_PREFIX + '" + revision + "';"));
const readmePath = join(root, 'README.md');
writeFileSync(readmePath, readFileSync(readmePath, 'utf8').replace(/^Version [^;]+; export revision [^.]+\./m, 'Version ' + info.version + '; export revision ' + revision + '.'));
const sums = files.filter(file => file !== 'SHA256SUMS.txt').map(file => createHash('sha256').update(readFileSync(join(root, file))).digest('hex') + '  ' + file);
writeFileSync(join(root, 'SHA256SUMS.txt'), sums.join('\n') + '\n');
console.log('Updated TV ' + info.version + ', revision ' + revision + ', ' + sums.length + ' file checksums.');
