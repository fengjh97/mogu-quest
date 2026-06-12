// 厨房:加餐步进器上下限 / 午餐热量钳制 / 快捷档位 / 零食手动添加移除 / 盐与钾钳制
import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Kitchen from '../../src/screens/Kitchen.jsx';
import { useGame } from '../../src/game/store.js';

const today = '2026-06-12';
const inputsInStore = () => useGame.getState().days[today]?.inputs || {};

// 三个步进器顺序:鸡胸 / 全蛋 / 香蕉
const steppers = () => {
  const minus = screen.getAllByRole('button', { name: '−' });
  const plus = screen.getAllByRole('button', { name: '+' });
  return { minus, plus };
};

describe('Kitchen 厨房按钮边界', () => {
  it('鸡胸步进器:减到 0 后不再减(默认值 1)', () => {
    render(<Kitchen todayKey={today} />);
    const { minus } = steppers();
    fireEvent.click(minus[0]);
    expect(inputsInStore().preChicken).toBe(0);
    fireEvent.click(minus[0]);
    expect(inputsInStore().preChicken).toBe(0);
  });

  it('鸡胸步进器:加到上限 5 后封顶', () => {
    render(<Kitchen todayKey={today} />);
    const { plus } = steppers();
    for (let i = 0; i < 10; i++) fireEvent.click(plus[0]);
    expect(inputsInStore().preChicken).toBe(5);
  });

  it('全蛋上限 6 / 香蕉上限 3', () => {
    render(<Kitchen todayKey={today} />);
    const { plus } = steppers();
    for (let i = 0; i < 10; i++) fireEvent.click(plus[1]);
    for (let i = 0; i < 10; i++) fireEvent.click(plus[2]);
    expect(inputsInStore().preEggs).toBe(6);
    expect(inputsInStore().preBanana).toBe(3);
  });

  it('午餐热量输入钳制在 0–5000,非数字归 0', () => {
    render(<Kitchen todayKey={today} />);
    const input = screen.getByLabelText(/食堂午餐估计热量/);
    fireEvent.change(input, { target: { value: '99999' } });
    expect(inputsInStore().lunchKcal).toBe(5000);
    fireEvent.change(input, { target: { value: '-300' } });
    expect(inputsInStore().lunchKcal).toBe(0);
    fireEvent.change(input, { target: { value: '' } });
    expect(inputsInStore().lunchKcal).toBe(0);
  });

  it('快捷热量档位按钮直接写入对应值', () => {
    render(<Kitchen todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '600' }));
    expect(inputsInStore().lunchKcal).toBe(600);
    fireEvent.click(screen.getByRole('button', { name: '1000' }));
    expect(inputsInStore().lunchKcal).toBe(1000);
  });

  it('切到「自制」模式出现蛋白源/碳水源选择,切回「快速」恢复', () => {
    render(<Kitchen todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '自制' }));
    expect(inputsInStore().lunchMode).toBe('designer');
    expect(screen.getByText('蛋白源')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '快速' }));
    expect(inputsInStore().lunchMode).toBe('quick');
  });

  it('「手动」添加零食 → 出现卡片,「移除」后消失', () => {
    render(<Kitchen todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '手动' }));
    expect(inputsInStore().snack?.name).toBe('手动加餐');
    fireEvent.click(screen.getByRole('button', { name: '移除' }));
    expect(inputsInStore().snack).toBeNull();
  });

  it('零食宏量输入不允许负数', () => {
    render(<Kitchen todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: '手动' }));
    const kcalInput = screen.getByLabelText('kcal');
    fireEvent.change(kcalInput, { target: { value: '-100' } });
    expect(inputsInStore().snack.kcal).toBe(0);
    fireEvent.change(kcalInput, { target: { value: '350' } });
    expect(inputsInStore().snack.kcal).toBe(350);
  });

  it('食盐钳制 0–30g,食物钾钳制 0–8000mg', () => {
    render(<Kitchen todayKey={today} />);
    fireEvent.change(screen.getByLabelText(/今日食盐估计/), { target: { value: '999' } });
    expect(inputsInStore().saltG).toBe(30);
    fireEvent.change(screen.getByLabelText(/今日食盐估计/), { target: { value: '-1' } });
    expect(inputsInStore().saltG).toBe(0);
    fireEvent.change(screen.getByLabelText(/食物钾粗估/), { target: { value: '99999' } });
    expect(inputsInStore().foodK).toBe(8000);
  });

  it('饮用量滑条范围 0–800ml', () => {
    const { container } = render(<Kitchen todayKey={today} />);
    const slider = container.querySelector('input[type="range"]');
    expect(slider).toHaveAttribute('min', '0');
    expect(slider).toHaveAttribute('max', '800');
  });

  it('没有 Gemini Key 时点「拍成分表识别」给出提示并打开 Key 输入框', async () => {
    const { container } = render(<Kitchen todayKey={today} />);
    const fileInput = container.querySelector('input[type="file"]');
    const file = new File(['x'], 'snack.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [file] } });
    expect(await screen.findByText('请先填入 Gemini API Key')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Gemini API Key')).toBeInTheDocument();
  });

  it('保存 API Key 会去除首尾空格', () => {
    render(<Kitchen todayKey={today} />);
    fireEvent.click(screen.getByRole('button', { name: 'API Key' }));
    fireEvent.change(screen.getByPlaceholderText('Gemini API Key'), { target: { value: '  abc123  ' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(useGame.getState().geminiKey).toBe('abc123');
  });
});
