import React from 'react';

// 素材引用(统一 jpg)
export const asset = (n) => `${import.meta.env.BASE_URL}assets/${n}.jpg`;

export const Card = ({ className = '', children, onClick }) => (
  <div onClick={onClick} className={`rounded-blob bg-card border border-line shadow-soft ${className}`}>{children}</div>
);

export const SectionTitle = ({ emoji, zh, en, right }) => (
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-2.5">
      <span className="text-xl">{emoji}</span>
      <div className="leading-tight">
        <h2 className="font-display text-lg text-ink font-semibold">{zh}</h2>
        {en && <div className="text-[9px] font-mono uppercase tracking-[0.22em] text-inkfaint">{en}</div>}
      </div>
    </div>
    {right}
  </div>
);

export const Pill = ({ active, onClick, children, small, color = 'pink' }) => {
  const on = color === 'mint'
    ? 'border-mintdeep bg-mintdeep text-white'
    : color === 'berry'
      ? 'border-berrydeep bg-berrydeep text-white'
      : 'border-pinkdeep bg-pinkdeep text-white';
  return (
    <button
      onClick={onClick}
      className={`${small ? 'px-3 py-1.5 text-[11px]' : 'px-3.5 py-2 text-xs'} rounded-full font-semibold tracking-wide transition-all border active:scale-95 ${
        active ? `${on} shadow-puff` : 'border-line bg-card text-inksoft hover:border-pink/60 hover:text-ink'
      }`}
    >
      {children}
    </button>
  );
};

// 加减步进器
export const Stepper = ({ zh, en, value, set, max = 5, accent = 'pink' }) => {
  const ring = accent === 'mint' ? 'hover:border-mintdeep hover:text-mintdeep' : 'hover:border-pinkdeep hover:text-pinkdeep';
  return (
    <div className="flex-1 min-w-[108px]">
      <div className="text-[10px] font-mono tracking-[0.16em] uppercase text-inkfaint mb-2">{zh}{en ? ` / ${en}` : ''}</div>
      <div className="flex items-center gap-2.5">
        <button
          onClick={() => set(Math.max(0, value - 1))}
          aria-label={`减少${zh}`}
          className={`w-9 h-9 grid place-items-center rounded-full border border-line text-inksoft bg-card transition-all active:scale-90 ${ring}`}
        >−</button>
        <span className="font-display text-2xl w-9 text-center text-ink tnum font-bold">{value}</span>
        <button
          onClick={() => set(Math.min(max, value + 1))}
          aria-label={`增加${zh}`}
          className={`w-9 h-9 grid place-items-center rounded-full border border-line text-inksoft bg-card transition-all active:scale-90 ${ring}`}
        >+</button>
      </div>
    </div>
  );
};

export const NumInput = ({ label, value, onChange, unit, min = 0, max = 99999, step = 1, className = '' }) => (
  <label className={`block ${className}`}>
    {label && <div className="text-[10px] font-mono tracking-[0.14em] uppercase text-inkfaint mb-1.5">{label}</div>}
    <div className="flex items-center gap-2 rounded-2xl border border-line bg-card px-3.5 py-2.5 focus-within:border-pink transition-colors">
      <input
        type="number"
        inputMode="decimal"
        value={value}
        min={min} max={max} step={step}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent outline-none font-display text-xl text-ink tnum font-bold"
      />
      {unit && <span className="text-[11px] text-inkfaint shrink-0 font-mono">{unit}</span>}
    </div>
  </label>
);

// 数字滚动(结算用)
export function CountUp({ to, duration = 900, className }) {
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
