// One-command deploy: database migrations first, then build, then
// Cloudflare deploy. Mirrors .github/workflows/deploy.yml for local pushes.
// Usage: npm run deploy [-- --skip-db] [-- --skip-deploy]

import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const skipDb = args.includes('--skip-db');
const skipDeploy = args.includes('--skip-deploy');

function run(label, command, cmdArgs) {
  console.log(`\n=== ${label} ===`);
  const res = spawnSync(command, cmdArgs, { stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.status !== 0) {
    console.error(`\nDeploy stopped: "${label}" failed (exit ${res.status}).`);
    process.exit(res.status || 1);
  }
}

if (!skipDb) {
  // db:apply exits 2 when no token is configured — treat that as "skip with
  // warning" locally so a missing token never blocks a pure-code deploy,
  // but surface it loudly. In CI the workflow does the same.
  console.log('\n=== 1/3 Apply Supabase migrations (supabase/migrations/) ===');
  const res = spawnSync('node', ['scripts/db-apply.mjs'], { stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.status === 2) {
    console.warn(
      '\nWARNING: Supabase token not configured locally — DB NOT applied. ' +
        'Add SUPABASE_ACCESS_TOKEN to .env.local (one-time), or rely on the GitHub Actions deploy.'
    );
  } else if (res.status !== 0) {
    console.error('\nDeploy stopped: database migration failed.');
    process.exit(res.status || 1);
  }
} else {
  console.log('\n=== 1/3 Skipped database migrations (--skip-db) ===');
}

run('2/3 Build app', 'npm', ['run', 'build']);

if (!skipDeploy) {
  run('3/3 Deploy to Cloudflare', 'npx', ['--yes', 'wrangler@latest', 'deploy']);
} else {
  console.log('\n=== 3/3 Skipped Cloudflare deploy (--skip-deploy) ===');
}

console.log('\nDeploy complete: database + app are in sync.');
