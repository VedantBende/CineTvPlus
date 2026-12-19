export function LiquidGlassPill({ pillState, className = 'rounded-full' }) {
  if (!pillState?.visible) return null;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute left-0 top-0 z-0 liquid-glass-thumb ${
        pillState.animate ? 'liquid-glass-animate' : ''
      } ${className}`}
      style={{
        width: `${pillState.width}px`,
        height: `${pillState.height}px`,
        transform: `translate3d(${pillState.left}px, ${pillState.top}px, 0)`,
      }}
    >
      <span
        key={pillState.moveSeq || 0}
        className={`block w-full h-full liquid-glass-surface ${className} ${
          pillState.animate && pillState.moveSeq > 0 ? 'liquid-glass-morph' : ''
        }`}
      />
    </span>
  );
}
