// 战斗之门:空背包 / 已结算拦截 / 自动战斗完整流程(含重复结算保护)
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import BattleV2 from '../../src/screens/BattleV2.jsx';
import { useGame } from '../../src/game/store.js';
import { DEFAULT_INPUTS } from '../../src/game/derive.js';

const today = '2026-06-12';

afterEach(() => {
  vi.useRealTimers();
});

describe('BattleV2 战斗按钮边界', () => {
  it('空背包:显示提示,「返回」可退出', () => {
    const onDone = vi.fn();
    render(<BattleV2 todayKey={today} onDone={onDone} />);
    expect(screen.getByText(/背包是空的/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '返回' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('当日已结算:直接拦截显示躺平提示', () => {
    const onDone = vi.fn();
    useGame.setState({ days: { [today]: { status: 'cleared', grade: 'S', inputs: {} } } });
    render(<BattleV2 todayKey={today} onDone={onDone} />);
    expect(screen.getByText(/今日已结算,四天王已躺平/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '返回小镇' }));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('自动战斗跑完整场:逐食材投掷 → 结算入档,且只结算一次', () => {
    vi.useFakeTimers();
    useGame.getState().saveDayInputs(today, { ...DEFAULT_INPUTS, loadout: { chicken: 2, pasta: 100 } });
    render(<BattleV2 todayKey={today} onDone={() => {}} />);

    // 开场动画:700ms 预削血 + 1100ms 进入回合
    act(() => { vi.advanceTimersByTime(700 + 1100); });
    expect(screen.getByText(/选择投掷的食材\(0\/2\)/)).toBeInTheDocument();

    // 开启自动战斗:每件 450ms 投掷 + 900ms 动画
    fireEvent.click(screen.getByRole('button', { name: /自动战斗/ }));
    act(() => { vi.advanceTimersByTime(450 + 900); }); // 第 1 件
    act(() => { vi.advanceTimersByTime(450 + 900); }); // 第 2 件
    act(() => { vi.advanceTimersByTime(800); });       // 收尾结算

    const rec = useGame.getState().days[today];
    expect(rec.status).toBe('cleared');
    expect(rec.battleLog.throws).toBe(2);
    expect(screen.getByText('⚔️ 今日讨伐完成!')).toBeInTheDocument();

    // 重复结算保护:再次直接调用 confirmDay 返回 null
    expect(useGame.getState().confirmDay({
      dayKey: today, totals: rec.totals, items: [], electrolyte: null, raged: false, backfill: false,
    })).toBeNull();
  });

  it('投掷指令按钮逐个消失(已投掷的不能再投)', () => {
    vi.useFakeTimers();
    useGame.getState().saveDayInputs(today, { ...DEFAULT_INPUTS, loadout: { chicken: 1, pasta: 100 } });
    render(<BattleV2 todayKey={today} onDone={() => {}} />);
    act(() => { vi.advanceTimersByTime(1800); });
    // 两个投掷按钮
    expect(screen.getByRole('button', { name: /速食鸡胸/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /干意面/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /自动战斗/ }));
    act(() => { vi.advanceTimersByTime(450 + 900); });
    // 第一件(chicken)已投出,菜单里只剩 pasta
    expect(screen.queryByRole('button', { name: /速食鸡胸/ })).toBeNull();
    expect(screen.getByRole('button', { name: /干意面/ })).toBeInTheDocument();
  });
});
