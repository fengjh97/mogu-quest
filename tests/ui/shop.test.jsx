// 杂货店:购买按钮可负担性边界 / 已购隐藏 / 补给天数切换
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ShopV2 from '../../src/screens/ShopV2.jsx';
import { useGame } from '../../src/game/store.js';

const today = '2026-06-12';

describe('ShopV2 杂货店按钮边界', () => {
  it('金币为 0 时所有购买按钮禁用', () => {
    useGame.setState({ coins: 0 });
    render(<ShopV2 todayKey={today} />);
    const buys = screen.getAllByRole('button', { name: /🪙 \d+/ });
    expect(buys).toHaveLength(10);
    buys.forEach((b) => expect(b).toBeDisabled());
  });

  it('金币差 1 枚:按钮仍禁用(199 vs 200)', () => {
    useGame.setState({ coins: 199 });
    render(<ShopV2 todayKey={today} />);
    expect(screen.getByRole('button', { name: '🪙 200' })).toBeDisabled();
  });

  it('金币恰好够:购买成功、余额归零、按钮消失并标记已建成', () => {
    useGame.setState({ coins: 200 });
    render(<ShopV2 todayKey={today} />);
    const buy = screen.getByRole('button', { name: '🪙 200' });
    expect(buy).toBeEnabled();
    fireEvent.click(buy);
    expect(useGame.getState().coins).toBe(0);
    expect(useGame.getState().buildings.sign).toBeTruthy();
    expect(screen.queryByRole('button', { name: '🪙 200' })).toBeNull();
    expect(screen.getByText('已建成')).toBeInTheDocument();
    expect(screen.getByText('🎉 已盖到镇上!')).toBeInTheDocument();
  });

  it('买下一座后其余买不起的按钮立即变为禁用', () => {
    useGame.setState({ coins: 250 });
    render(<ShopV2 todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '🪙 200' })); // 剩 50
    screen.getAllByRole('button', { name: /🪙 \d+/ }).forEach((b) => expect(b).toBeDisabled());
  });

  it('补给清单天数 3/7/14 切换影响推算文案', () => {
    render(<ShopV2 todayKey={today} />);
    expect(screen.getByText(/× 7 天推算/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '3天' }));
    expect(screen.getByText(/× 3 天推算/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '14天' }));
    expect(screen.getByText(/× 14 天推算/)).toBeInTheDocument();
  });
});
