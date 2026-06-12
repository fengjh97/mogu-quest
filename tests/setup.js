import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach } from 'vitest';
import { useGame } from '../src/game/store.js';

// 每个用例前把 store 重置回出厂状态,避免用例间互相污染
const initial = {
  targets: { p: 140, c: 225, f: 60, kcal: 2000 },
  tdee: 2900,
  xp: 0,
  coins: 0,
  totalClears: 0,
  saltGuardDays: 0,
  buildings: {},
  achievements: {},
  days: {},
  festivals: {},
  geminiKey: '',
  gistToken: '',
  gistId: '',
  savedAt: 0,
  syncState: { status: 'idle', msg: '' },
};

beforeEach(() => {
  localStorage.clear();
  useGame.setState({ ...initial, targets: { ...initial.targets }, days: {}, buildings: {}, achievements: {}, festivals: {} });
});

afterEach(() => {
  cleanup();
});
