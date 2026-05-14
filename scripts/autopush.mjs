#!/usr/bin/env node
import { spawnSync } from 'node:child_process';

const env = {
  ...process.env,
  GIT_TERMINAL_PROMPT: '0',
  GCM_INTERACTIVE: 'never',
};

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env,
    encoding: 'utf8',
    stdio: options.capture ? 'pipe' : 'inherit',
  });

  if (result.status !== 0) {
    const detail = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
    throw new Error(detail || `${command} ${args.join(' ')} failed`);
  }

  return (result.stdout || '').trim();
}

function timestamp() {
  const now = new Date();
  const pad = value => String(value).padStart(2, '0');
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
  ].join('-') + ' ' + [
    pad(now.getHours()),
    pad(now.getMinutes()),
  ].join(':');
}

try {
  const remote = run('git', ['config', '--get', 'remote.origin.url'], { capture: true });
  if (!remote) throw new Error('origin remote is not configured.');

  const branch = run('git', ['branch', '--show-current'], { capture: true }) || 'main';
  run('git', ['ls-remote', '--exit-code', 'origin', 'HEAD'], { capture: true });

  const porcelain = run('git', ['status', '--porcelain'], { capture: true });

  if (porcelain) {
    run('git', ['add', '-A']);
    const message = process.argv.slice(2).join(' ').trim() || `Update MAS project ${timestamp()}`;
    run('git', ['commit', '-m', message]);
  } else {
    console.log('No local changes to commit.');
  }

  run('git', ['push', '-u', 'origin', branch]);
  console.log(`Pushed ${branch} to ${remote}`);
} catch (error) {
  console.error('\nAuto push failed.');
  console.error(error.message);
  console.error('\nGit authentication is set to non-interactive mode, so no login window was opened.');
  process.exit(1);
}
