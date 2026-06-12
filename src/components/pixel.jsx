import React from 'react';

export const asset = (n) => `${import.meta.env.BASE_URL}assets/${n}.png`;

// 像素窗口
export const PxWin = ({ className = '', dark, children, onClick }) => (
  <div onClick={onClick} className={`${dark ? 'px-win-dark' : 'px-win'} ${className}`}>{children}</div>
);

// 窗口标题条
export const PxTitle = ({ icon, zh, en, right }) => (
  <div className="flex items-center justify-between mb-3 pb-2 border-b-2 border-wood/40 border-dashed">
    <div className="flex items-center gap-2">
      {icon && <span className="text-lg leading-none">{icon}</span>}
      <div className="leading-tight">
        <div className="text-[15px] font-bold text-inkpx">{zh}</div>
        {en && <div className="text-[8px] uppercase tracking-[0.2em] text-inkfaint">{en}</div>}
      </div>
    </div>
    {right}
  </div>
);

// 像素按钮
export const PxBtn = ({ onClick, disabled, color = 'gold', className = '', children }) => {
  const bg = {
    gold: 'bg-gold text-inkpx',
    red: 'bg-redpx text-parch',
    green: 'bg-grass text-parch',
    blue: 'bg-bluepx text-parch',
    plain: 'bg-parch2 text-inkpx',
  }[color];
  return (
    <button onClick={onClick} disabled={disabled} className={`px-btn ${bg} font-bold ${className}`}>
      {children}
    </button>
  );
};

// 像素血条
export const PxBar = ({ pct, ghostPct = 0, color, h = 'h-3.5' }) => (
  <div className={`px-bar relative ${h} overflow-hidden`}>
    {ghostPct > 0 && (
      <div className="absolute inset-y-0 left-0 opacity-40 transition-all duration-500" style={{ width: `${Math.min(100, ghostPct)}%`, backgroundColor: color }} />
    )}
    <div className="absolute inset-y-0 left-0 transition-all duration-500" style={{ width: `${Math.min(100, pct)}%`, backgroundColor: color }} />
  </div>
);

// 数量步进
export const PxStepper = ({ label, value, set, max = 5, step = 1, unit = '' }) => (
  <div className="min-w-[100px]">
    <div className="text-[10px] text-inksoft mb-1">{label}</div>
    <div className="flex items-center gap-1.5">
      <PxBtn color="plain" onClick={() => set(Math.max(0, value - step))} className="w-8 h-8 grid place-items-center text-base leading-none">−</PxBtn>
      <span className="w-12 text-center text-lg font-bold text-inkpx tnum">{value}<span className="text-[9px] text-inkfaint ml-0.5">{unit}</span></span>
      <PxBtn color="plain" onClick={() => set(Math.min(max, value + step))} className="w-8 h-8 grid place-items-center text-base leading-none">+</PxBtn>
    </div>
  </div>
);

// 数字输入
export const PxNum = ({ label, value, onChange, unit, step = 1, className = '' }) => (
  <label className={`block ${className}`}>
    {label && <div className="text-[10px] text-inksoft mb-1">{label}</div>}
    <div className="flex items-center gap-1.5 border-[3px] border-wooddark rounded bg-parch2 px-2.5 py-1.5">
      <input
        type="number" inputMode="decimal" value={value} step={step}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent outline-none text-lg font-bold text-inkpx tnum"
      />
      {unit && <span className="text-[10px] text-inkfaint shrink-0">{unit}</span>}
    </div>
  </label>
);

// 选项胶囊(像素方块)
export const PxPill = ({ active, onClick, children, className = '' }) => (
  <button
    onClick={onClick}
    className={`px-2.5 py-1.5 text-[11px] font-bold border-[3px] rounded transition-none ${
      active ? 'bg-gold border-wooddark text-inkpx' : 'bg-parch border-wood/50 text-inksoft hover:border-wood'
    } ${className}`}
  >
    {children}
  </button>
);

// 数字滚动
export function CountUp({ to, duration = 800, className }) {
  const [v, setV] = React.useState(0);
  React.useEffect(() => {
    let raf, start;
    const tick = (t) => {
      if (!start) start = t;
      const k = Math.min(1, (t - start) / duration);
      setV(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);
  return <span className={className}>{v}</span>;
}
