/* ── Theme Colors ── */
export const S = {
  gold: '#C8A951',
  orange: '#E8845C',
  blue: '#6BA4B8',
  green: '#6BB87A',
  purple: '#A87BC8',
  red: '#E85C5C',
};

/* ── Pill Button ── */
export function Pill({ children, a, o, c }) {
  return (
    <button onClick={o} style={{
      padding: '4px 12px', borderRadius: 14, fontSize: 10, cursor: 'pointer',
      border: `1px solid ${a ? (c || S.gold) : 'rgba(255,255,255,.06)'}`,
      background: a ? `${c || S.gold}22` : 'transparent',
      color: a ? (c || S.gold) : '#555',
      fontFamily: 'inherit',
    }}>
      {children}
    </button>
  );
}
