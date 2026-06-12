// 祭典酒馆:点单 +− 下限 / 预约切换与已结算锁定 / 收尾按钮条件与双击保护
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Tavern from '../../src/screens/Tavern.jsx';
import { useGame } from '../../src/game/store.js';

const today = '2026-06-12';
const cheatInStore = () => useGame.getState().days[today]?.inputs?.cheat || {};

const openFirstPlace = () => {
  // 第一家店:マクドナルド
  fireEvent.click(screen.getByText('マクドナルド').closest('button'));
};

describe('Tavern 酒馆按钮边界', () => {
  it('点单数量减到 0 后不再减,键被移除(无负数)', () => {
    render(<Tavern todayKey={today} onDone={() => {}} />);
    openFirstPlace();
    const minus = screen.getAllByRole('button', { name: '−' })[0];
    const plus = screen.getAllByRole('button', { name: '+' })[0];
    fireEvent.click(minus);
    expect(cheatInStore()['mcd:0']).toBeUndefined();
    fireEvent.click(plus);
    expect(cheatInStore()['mcd:0']).toBe(1);
    fireEvent.click(minus);
    fireEvent.click(minus);
    expect(cheatInStore()['mcd:0']).toBeUndefined();
  });

  it('点单后账单出现,清零后账单消失', () => {
    render(<Tavern todayKey={today} onDone={() => {}} />);
    openFirstPlace();
    const minus = screen.getAllByRole('button', { name: '−' })[0];
    const plus = screen.getAllByRole('button', { name: '+' })[0];
    fireEvent.click(plus);
    expect(screen.getByText('祭典账单')).toBeInTheDocument();
    fireEvent.click(minus);
    expect(screen.queryByText('祭典账单')).toBeNull();
  });

  it('「今天」预约按钮可预约/取消(toggle)', () => {
    render(<Tavern todayKey={today} onDone={() => {}} />);
    const pill = screen.getByRole('button', { name: '今天' });
    fireEvent.click(pill);
    expect(useGame.getState().festivals[today]).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /今天/ }));
    expect(useGame.getState().festivals[today]).toBeUndefined();
  });

  it('已结算日子的预约按钮点击无效', () => {
    useGame.setState({ days: { [today]: { status: 'cleared' } } });
    render(<Tavern todayKey={today} onDone={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: '今天' }));
    expect(useGame.getState().festivals[today]).toBeUndefined();
  });

  it('未预约今天时不出现收尾按钮;预约后出现', () => {
    render(<Tavern todayKey={today} onDone={() => {}} />);
    expect(screen.queryByRole('button', { name: /祭典圆满结束/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '今天' }));
    expect(screen.getByRole('button', { name: /祭典圆满结束/ })).toBeInTheDocument();
  });

  it('未预约 + 已点单时显示警告而非收尾按钮', () => {
    render(<Tavern todayKey={today} onDone={() => {}} />);
    openFirstPlace();
    fireEvent.click(screen.getAllByRole('button', { name: '+' })[0]);
    expect(screen.getByText(/今天不是预约的祭典日/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /祭典圆满结束/ })).toBeNull();
  });

  it('收尾后当日变为祭典状态,按钮被完结提示替换(防重复收尾)', () => {
    const onDone = vi.fn();
    render(<Tavern todayKey={today} onDone={onDone} />);
    fireEvent.click(screen.getByRole('button', { name: '今天' }));
    fireEvent.click(screen.getByRole('button', { name: /祭典圆满结束/ }));
    expect(useGame.getState().days[today].status).toBe('festival');
    // 结算弹窗出现
    expect(screen.getByText('🏮 祭典圆满结束!')).toBeInTheDocument();
    // 收下奖励关闭弹窗后,收尾按钮不再出现
    fireEvent.click(screen.getByRole('button', { name: '收下奖励!' }));
    expect(onDone).toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /祭典圆满结束 · 收尾/ })).toBeNull();
    expect(screen.getByText(/今日祭典已收尾/)).toBeInTheDocument();
  });

  it('店铺面板可展开/收起', () => {
    render(<Tavern todayKey={today} onDone={() => {}} />);
    openFirstPlace();
    expect(screen.getAllByRole('button', { name: '+' }).length).toBeGreaterThan(0);
    openFirstPlace(); // 再点收起
    expect(screen.queryAllByRole('button', { name: '+' })).toHaveLength(0);
  });
});
