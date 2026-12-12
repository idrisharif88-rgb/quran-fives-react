import { describe, it, expect } from 'vitest';
import { SYNCED_LOCAL_KEYS } from './persistence';
import { DATA_SECTIONS } from '../../server/agent/myData.js';

// كل مفتاح محلي متزامن له قسم في «ما يراه المساعد» (وإلا وقع في «أقسام جديدة» المغلق)
describe('agent data sections', () => {
  it('cover every synced local key', () => {
    const mapped = new Set(DATA_SECTIONS.flatMap((s) => s.local || []));
    expect(SYNCED_LOCAL_KEYS.filter((k) => !mapped.has(k))).toEqual([]);
  });
});
