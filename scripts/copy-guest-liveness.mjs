import { copyFile, mkdir, stat } from 'node:fs/promises';

const source = new URL('../apps/guest/registration/assets/', import.meta.url);
const target = new URL('../public/assets/', import.meta.url);
await mkdir(target, { recursive: true });
for (const file of ['liveness.js', 'liveness.css']) {
  const input = new URL(file, source);
  if (!(await stat(input)).size) throw new Error(`Empty guest asset: ${file}`);
  await copyFile(input, new URL(file, target));
}
