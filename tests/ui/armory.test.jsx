// 武器库:食材开关 / +− 步进钳制 / 军师推荐 / 清空 / 出战按钮禁用
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Armory from '../../src/screens/Armory.jsx';
import { useGame } from '../../src/game/store.js';
import { DEFAULT_INPUTS } from '../../src/game/derive.js';

const today = '2026-06-12';
const loadoutInStore = () => useGame.getState().days[today]?.inputs?.loadout || {};
const seed = (loadout) =>
  useGame.getState().saveDayInputs(today, { ...DEFAULT_INPUTS, loadout });

const clickCard = (label) =>
  fireEvent.click(screen.getByText(label).closest('button'));

describe('Armory 武器库按钮边界', () => {
  it('空配队时「出战」按钮禁用,且不显示「清空」', () => {
    const onBattle = vi.fn();
    render(<Armory todayKey={today} onBattle={onBattle} />);
    const battle = screen.getByRole('button', { name: /前往战斗之门/ });
    expect(battle).toBeDisabled();
    fireEvent.click(battle);
    expect(onBattle).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: '清空' })).toBeNull();
  });

  it('点食材卡开启(qty=step),再点关闭(qty 移除)', () => {
    render(<Armory todayKey={today} onBattle={() => {}} />);
    clickCard('速食鸡胸');
    expect(loadoutInStore().chicken).toBe(1);
    clickCard('速食鸡胸');
    expect(loadoutInStore().chicken).toBeUndefined();
  });

  it('「−」减到 0 时食材被移出配队,不会出现负数', () => {
    seed({ chicken: 1 });
    render(<Armory todayKey={today} onBattle={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '−' }));
    expect(loadoutInStore().chicken).toBeUndefined();
    // 步进器随之消失
    expect(screen.queryByRole('button', { name: '−' })).toBeNull();
  });

  it('「+」到达仓库上限后不再增加(鸡胸 max=5)', () => {
    seed({ chicken: 4 });
    render(<Armory todayKey={today} onBattle={() => {}} />);
    const plus = screen.getByRole('button', { name: '+' });
    fireEvent.click(plus);
    expect(loadoutInStore().chicken).toBe(5);
    fireEvent.click(plus);
    fireEvent.click(plus);
    expect(loadoutInStore().chicken).toBe(5);
  });

  it('小上限食材同样封顶(ペペロン酱 max=2)', () => {
    seed({ sauce: 2 });
    render(<Armory todayKey={today} onBattle={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '+' }));
    expect(loadoutInStore().sauce).toBe(2);
  });

  it('克数类食材按 step=10 步进(牛肉 max=500)', () => {
    seed({ beef: 490 });
    render(<Armory todayKey={today} onBattle={() => {}} />);
    const plus = screen.getByRole('button', { name: '+' });
    fireEvent.click(plus);
    expect(loadoutInStore().beef).toBe(500);
    fireEvent.click(plus);
    expect(loadoutInStore().beef).toBe(500); // 封顶
  });

  it('选中牛肉后出现脂肪滑条,范围 5–30', () => {
    seed({ beef: 100 });
    const { container } = render(<Armory todayKey={today} onBattle={() => {}} />);
    const slider = container.querySelector('input[type="range"]');
    expect(slider).toHaveAttribute('min', '5');
    expect(slider).toHaveAttribute('max', '30');
  });

  it('「军师推荐」一键填充合法配队,出战按钮解除禁用', () => {
    render(<Armory todayKey={today} onBattle={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: /军师推荐/ }));
    const lo = loadoutInStore();
    expect(Object.keys(lo).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /前往战斗之门/ })).toBeEnabled();
  });

  it('「清空」一键清空配队,出战按钮回到禁用', () => {
    seed({ chicken: 2, pasta: 100 });
    render(<Armory todayKey={today} onBattle={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '清空' }));
    expect(loadoutInStore()).toEqual({});
    expect(screen.getByRole('button', { name: /前往战斗之门/ })).toBeDisabled();
  });

  it('配好队后点「出战」触发跳转', () => {
    const onBattle = vi.fn();
    seed({ chicken: 1 });
    render(<Armory todayKey={today} onBattle={onBattle} />);
    fireEvent.click(screen.getByRole('button', { name: /前往战斗之门/ }));
    expect(onBattle).toHaveBeenCalledTimes(1);
  });

  it('当日已结算时出战按钮被替换为提示', () => {
    useGame.setState({ days: { [today]: { status: 'cleared', inputs: { loadout: { chicken: 1 } } } } });
    render(<Armory todayKey={today} onBattle={() => {}} />);
    expect(screen.queryByRole('button', { name: /前往战斗之门/ })).toBeNull();
    expect(screen.getByText(/今日已结算/)).toBeInTheDocument();
  });
});
