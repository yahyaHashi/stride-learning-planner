import { spawnSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
const result = spawnSync('supabase', ['gen', 'types', 'typescript', '--local'], { encoding: 'utf8', shell: process.platform === 'win32' });
if (result.error || result.status !== 0 || !result.stdout.trim()) {
  console.error(result.error?.message ?? result.stderr ?? 'Could not generate database types. Start local Supabase first.');
  process.exit(1);
}
await writeFile(new URL('../lib/supabase/database.types.ts', import.meta.url), result.stdout);
console.log('Database types updated from local Supabase.');
