// @ts-nocheck — exercises main-process code, which needs types the Shell build doesn't load
import { describe, it, expect, vi } from 'vitest';
vi.mock('electron', () => ({ safeStorage: {}, BrowserWindow: class {} }));
import { RunManager } from '../../../../src/runtime/run-manager';
import { SecretsManager } from '../../../../secrets-manager';

const KEYS = [
  'sk-or-v1-' + '0123456789abcdef'.repeat(4),
  'sk-ant-api03-' + 'aB3dE5fG7h_aB3dE5fG7h-'.repeat(4),
];

function setup(saved?: unknown) {
  const data: Record<string, unknown> = saved ? { runManager: saved } : {};
  const store = {
    get: (k: string, d?: unknown) => data[k] ?? d,
    // electron-store serialises on write
    set: (k: string, v: unknown) => { data[k] = JSON.parse(JSON.stringify(v)); },
  };
  const secrets = new SecretsManager(store);
  return { data, secrets, runs: new RunManager(store, (v) => secrets.redactSecretsFromObject(v)) };
}

describe('run history redaction', () => {
  it.each(KEYS)('keeps keys out of saved input, output and errors', (key) => {
    const { data, runs } = setup();
    const input = { apiKey: key, note: `use ${key}`, city: 'Berlin' };
    const output = { content: `sent ${key}` };
    runs.completeRun(runs.createRun('t', input), output, `sent ${key}`);
    runs.failRun(runs.createRun('t', input), `bad key ${key}`);

    expect(JSON.stringify(data) + JSON.stringify(runs.getAllRuns())).not.toContain(key.slice(0, 30));
    expect(runs.getAllRuns()[0].toolInput.city).toBe('Berlin');
    // the caller still runs the tool with, and returns, the originals
    expect(input.apiKey).toBe(key);
    expect(output.content).toContain(key);
  });

  it('cleans records saved before redaction existed', () => {
    const { data, runs } = setup({ activeRuns: [], history: [{ runId: 'old', toolInput: { apiKey: KEYS[0] } }] });
    expect(runs.getHistory()).toHaveLength(1);
    expect(JSON.stringify(data)).not.toContain(KEYS[0]);
  });

  it('stays fast on large text full of trigger words', () => {
    const start = Date.now();
    setup().secrets.redactSecrets('"' + 'token key '.repeat(50000));
    expect(Date.now() - start).toBeLessThan(2000);
  });
});
