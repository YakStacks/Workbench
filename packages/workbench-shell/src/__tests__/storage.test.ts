// @ts-nocheck — exercises the main-process helper, which needs Node types the Shell build doesn't load
import fs from 'fs';
import os from 'os';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { readJson } from '../../../../storage';

describe('readJson', () => {
  it('reads both the wrapped v2-dev format and the bare format', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wb-'));
    const file = path.join(dir, 'x.json');
    for (const saved of [{ version: 1, data: [] }, []]) {
      fs.writeFileSync(file, JSON.stringify(saved));
      expect(await readJson(file, null)).toEqual([]);
    }
    fs.rmSync(dir, { recursive: true });
  });
});
