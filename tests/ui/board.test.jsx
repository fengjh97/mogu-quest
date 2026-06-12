// 公告板:月历翻页跨年 / 未来日禁用 / 补登评级封顶 / 撤销收回奖励 / 复制JSON
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import Board from '../../src/screens/Board.jsx';
import { useGame } from '../../src/game/store.js';

const today = '2026-06-12';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Board 公告板按钮边界', () => {
  it('月历 ‹ › 翻页可跨年(2026-01 ← → 2025-12)', () => {
    render(<Board todayKey="2026-01-15" />);
    expect(screen.getByText('2026-01')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '‹' }));
    expect(screen.getByText('2025-12')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '›' }));
    fireEvent.click(screen.getByRole('button', { name: '›' }));
    expect(screen.getByText('2026-02')).toBeInTheDocument();
  });

  it('未来日期按钮禁用,今天及过去可选', () => {
    render(<Board todayKey={today} />);
    expect(screen.getByRole('button', { name: '13' })).toBeDisabled(); // 明天
    const day11 = screen.getByRole('button', { name: '11' });
    expect(day11).toBeEnabled();
    fireEvent.click(day11);
    expect(screen.getByText('2026-06-11 详情')).toBeInTheDocument();
  });

  it('昨天未结算时显示补登;按完美数据补登评级也封顶 B', () => {
    render(<Board todayKey={today} />);
    expect(screen.getByText(/昨天的怪物要逃了/)).toBeInTheDocument();
    // 默认填的就是目标值(本应 S)
    fireEvent.click(screen.getByRole('button', { name: /补登昨天/ }));
    const rec = useGame.getState().days['2026-06-11'];
    expect(rec.status).toBe('cleared');
    expect(rec.backfill).toBe(true);
    expect(rec.grade).toBe('B'); // S → 封顶 B
  });

  it('昨天已结算时不显示补登面板', () => {
    useGame.setState({ days: { '2026-06-11': { status: 'cleared', grade: 'A' } } });
    render(<Board todayKey={today} />);
    expect(screen.queryByText(/昨天的怪物要逃了/)).toBeNull();
  });

  it('「撤销」需确认;确认后收回奖励且不会扣成负数', () => {
    useGame.setState({
      xp: 50, coins: 5, totalClears: 1,
      days: { [today]: { status: 'cleared', grade: 'S', earned: { xp: 250, coins: 305 }, inputs: {} } },
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<Board todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '撤销' }));
    const s = useGame.getState();
    expect(s.xp).toBe(0);       // 50 - 250 → 钳制为 0
    expect(s.coins).toBe(0);    // 5 - 305 → 钳制为 0
    expect(s.totalClears).toBe(0);
    expect(s.days[today].status).toBe('open');
  });

  it('「撤销」点取消则什么都不变', () => {
    useGame.setState({
      xp: 100, days: { [today]: { status: 'cleared', grade: 'S', earned: { xp: 50, coins: 50 } } },
    });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<Board todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '撤销' }));
    expect(useGame.getState().xp).toBe(100);
    expect(useGame.getState().days[today].status).toBe('cleared');
  });

  it('选中非今天的日子不显示撤销按钮', () => {
    useGame.setState({
      days: {
        [today]: { status: 'cleared', grade: 'S', earned: { xp: 1, coins: 1 } },
        '2026-06-11': { status: 'cleared', grade: 'A', earned: { xp: 1, coins: 1 } },
      },
    });
    render(<Board todayKey={today} />);
    expect(screen.getByRole('button', { name: '撤销' })).toBeInTheDocument();
    // 已结算的 6/11 在日历上显示评级字母 A
    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(screen.queryByRole('button', { name: '撤销' })).toBeNull();
  });

  it('「复制JSON」成功后短暂显示已复制', async () => {
    useGame.setState({ days: { [today]: { status: 'cleared', grade: 'S', earned: { xp: 1, coins: 1 } } } });
    const writeText = vi.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Board todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '复制JSON' }));
    await waitFor(() => expect(screen.getByText('✅ 已复制')).toBeInTheDocument());
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(JSON.parse(writeText.mock.calls[0][0]).date).toBe(today);
  });

  it('未结算的日子没有复制/撤销按钮', () => {
    render(<Board todayKey={today} />);
    expect(screen.queryByRole('button', { name: '复制JSON' })).toBeNull();
    expect(screen.queryByRole('button', { name: '撤销' })).toBeNull();
  });
});
