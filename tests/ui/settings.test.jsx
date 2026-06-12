// 设定:四天王目标钳制 / TDEE 钳制 / Key 保存 / 云连接 / 导入导出
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SettingsV2 from '../../src/screens/SettingsV2.jsx';
import { useGame } from '../../src/game/store.js';

const targets = () => useGame.getState().targets;

describe('SettingsV2 设定按钮边界', () => {
  it('蛋白目标钳制 0–500', () => {
    render(<SettingsV2 />);
    const input = screen.getByLabelText(/蛋白龙/);
    fireEvent.change(input, { target: { value: '9999' } });
    expect(targets().p).toBe(500);
    fireEvent.change(input, { target: { value: '-10' } });
    expect(targets().p).toBe(0);
    fireEvent.change(input, { target: { value: 'abc' } });
    expect(targets().p).toBe(0);
  });

  it('碳水钳制 0–800 / 脂肪钳制 0–300 / 热量钳制 0–8000', () => {
    render(<SettingsV2 />);
    fireEvent.change(screen.getByLabelText(/碳水猪/), { target: { value: '9999' } });
    expect(targets().c).toBe(800);
    fireEvent.change(screen.getByLabelText(/脂肪狐/), { target: { value: '9999' } });
    expect(targets().f).toBe(300);
    fireEvent.change(screen.getByLabelText(/热量魔王/), { target: { value: '99999' } });
    expect(targets().kcal).toBe(8000);
  });

  it('TDEE 钳制 0–8000', () => {
    render(<SettingsV2 />);
    const input = screen.getByLabelText(/TDEE/);
    fireEvent.change(input, { target: { value: '20000' } });
    expect(useGame.getState().tdee).toBe(8000);
    fireEvent.change(input, { target: { value: '-1' } });
    expect(useGame.getState().tdee).toBe(0);
  });

  it('Gemini Key 保存会 trim,空值显示未配置', () => {
    render(<SettingsV2 />);
    const input = screen.getByPlaceholderText('Gemini API Key');
    fireEvent.change(input, { target: { value: '  key-x  ' } });
    fireEvent.click(screen.getByRole('button', { name: '保存' }));
    expect(useGame.getState().geminiKey).toBe('key-x');
    expect(screen.getByText('✅ 已配置')).toBeInTheDocument();
  });

  it('云存档:空 token 点连接 = 断开,不发请求', async () => {
    useGame.setState({ gistToken: 'old', gistId: 'gid' });
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    render(<SettingsV2 />);
    fireEvent.change(screen.getByPlaceholderText(/ghp_/), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: '连接' }));
    await waitFor(() => expect(useGame.getState().gistToken).toBe(''));
    expect(useGame.getState().gistId).toBe('');
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('未连接云端时不显示「立即同步」按钮', () => {
    render(<SettingsV2 />);
    expect(screen.getByText('未连接')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /立即同步/ })).toBeNull();
  });

  it('导入非法文件提示格式错误且存档不变', async () => {
    useGame.setState({ xp: 42 });
    const { container } = render(<SettingsV2 />);
    const fileInput = container.querySelector('input[type="file"]');
    const bad = new File(['{broken'], 'save.json', { type: 'application/json' });
    fireEvent.change(fileInput, { target: { files: [bad] } });
    expect(await screen.findByText('❌ 文件格式不对')).toBeInTheDocument();
    expect(useGame.getState().xp).toBe(42);
  });

  it('导入合法存档成功写入', async () => {
    const { container } = render(<SettingsV2 />);
    const fileInput = container.querySelector('input[type="file"]');
    const good = new File([JSON.stringify({ days: {}, xp: 555 })], 'save.json', { type: 'application/json' });
    fireEvent.change(fileInput, { target: { files: [good] } });
    expect(await screen.findByText('✅ 存档导入成功!')).toBeInTheDocument();
    expect(useGame.getState().xp).toBe(555);
  });

  it('导出按钮生成下载(URL.createObjectURL 被调用)', () => {
    const create = vi.fn(() => 'blob:mock');
    const revoke = vi.fn();
    const orig = { create: URL.createObjectURL, revoke: URL.revokeObjectURL };
    URL.createObjectURL = create;
    URL.revokeObjectURL = revoke;
    try {
      render(<SettingsV2 />);
      fireEvent.click(screen.getByRole('button', { name: /导出存档/ }));
      expect(create).toHaveBeenCalledTimes(1);
      expect(revoke).toHaveBeenCalledWith('blob:mock');
    } finally {
      URL.createObjectURL = orig.create;
      URL.revokeObjectURL = orig.revoke;
    }
  });
});
