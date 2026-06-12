// 小镇:建筑按钮行走锁(双击保护)与进门跳转
import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import Town from '../../src/screens/Town.jsx';

const today = '2026-06-12';

afterEach(() => {
  vi.useRealTimers();
});

describe('Town 小镇建筑按钮边界', () => {
  it('点建筑 700ms 后进门;行走中重复点击被忽略(双击保护)', () => {
    vi.useFakeTimers();
    const onEnter = vi.fn();
    render(<Town todayKey={today} onEnter={onEnter} />);
    const kitchen = screen.getByRole('button', { name: /自家厨房/ });
    fireEvent.click(kitchen);
    // 行走中疯狂连点其它建筑
    fireEvent.click(screen.getByRole('button', { name: /武器库/ }));
    fireEvent.click(screen.getByRole('button', { name: /杂货店/ }));
    expect(onEnter).not.toHaveBeenCalled(); // 未到 700ms 不进门
    act(() => { vi.advanceTimersByTime(700); });
    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onEnter).toHaveBeenCalledWith('kitchen');
  });

  it('六座功能建筑都可点击进入', () => {
    vi.useFakeTimers();
    const ids = { 自家厨房: 'kitchen', 武器库: 'armory', 战斗之门: 'battle', 祭典酒馆: 'tavern', 公告板: 'board', 杂货店: 'shop' };
    Object.entries(ids).forEach(([name, id]) => {
      const onEnter = vi.fn();
      const { unmount } = render(<Town todayKey={today} onEnter={onEnter} />);
      fireEvent.click(screen.getByRole('button', { name: new RegExp(name) }));
      act(() => { vi.advanceTimersByTime(700); });
      expect(onEnter).toHaveBeenCalledWith(id);
      unmount();
    });
  });
});
