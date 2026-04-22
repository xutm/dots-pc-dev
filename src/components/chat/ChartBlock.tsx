'use client';

/**
 * ChartBlock — renders ```chart code blocks as visual charts.
 *
 * All styles are inline to avoid CSS class loading / specificity issues.
 *
 * Ported from company-reputation-renderer.html design:
 *   - opinion_share: donut ring SVG + legend + bar rows
 *   - distribution:  horizontal bar rows
 */

import type { CSSProperties } from 'react';

interface ChartData {
  type: string;
  title: string;
  entries: { label: string; value: number }[];
}

export function parseChartBlock(raw: string): ChartData | null {
  const lines = raw.trim().split('\n').map(l => l.trim()).filter(Boolean);
  let type = '';
  let title = '';
  const entries: { label: string; value: number }[] = [];

  for (const line of lines) {
    if (line.startsWith('type=')) {
      type = line.slice(5).trim();
    } else if (line.startsWith('title=')) {
      title = line.slice(6).trim();
    } else if (line.includes(':')) {
      const colonIdx = line.lastIndexOf(':');
      const label = line.slice(0, colonIdx).trim();
      const value = parseFloat(line.slice(colonIdx + 1).trim());
      if (label && !isNaN(value)) entries.push({ label, value });
    }
  }

  if (type === 'sentiment') type = 'opinion_share';
  if (type === 'salary') type = 'distribution';

  if (!type || entries.length === 0) return null;
  return { type, title, entries };
}

// ─── Inline styles ────────────────────────────────────────────────────────

const S = {
  card: {
    margin: '12px 0 14px',
    padding: '14px 14px 12px',
    borderRadius: '18px',
    background: 'rgba(20, 20, 20, 0.03)',
    border: '1px solid rgba(20, 20, 20, 0.04)',
    overflow: 'hidden',
  } satisfies CSSProperties,

  title: {
    margin: '0 0 14px',
    fontSize: '15px',
    fontWeight: 600,
    color: 'rgba(20, 20, 20, 1)',
    lineHeight: '1.4',
  } satisfies CSSProperties,

  legend: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px 12px',
    marginTop: '12px',
  } satisfies CSSProperties,

  legendItem: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontSize: '12px',
    color: 'rgba(20, 20, 20, 0.6)',
  } satisfies CSSProperties,

  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: '999px',
    flexShrink: 0,
  } satisfies CSSProperties,

  bars: {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    marginTop: '14px',
  } satisfies CSSProperties,

  barRow: {
    display: 'grid',
    gridTemplateColumns: '72px 1fr 44px',
    gap: '10px',
    alignItems: 'center',
  } satisfies CSSProperties,

  barLabel: {
    fontSize: '12px',
    color: 'rgba(20, 20, 20, 0.6)',
    margin: 0,
  } satisfies CSSProperties,

  barValue: {
    fontSize: '12px',
    color: 'rgba(20, 20, 20, 0.6)',
    margin: 0,
    textAlign: 'right',
  } satisfies CSSProperties,

  barTrack: {
    height: '10px',
    borderRadius: '999px',
    background: 'rgba(20, 20, 20, 0.06)',
    overflow: 'hidden',
  } satisfies CSSProperties,

  barFill: {
    height: '100%',
    borderRadius: 'inherit',
  } satisfies CSSProperties,

  donutWrap: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  } satisfies CSSProperties,
};

// ─── Colors ───────────────────────────────────────────────────────────────

const OPINION_COLORS = ['#6fd2bd', '#b8e0d6', 'rgba(111,210,189,0.3)'];
const DISTRIBUTION_COLOR = '#6fd2bd';

// ─── OpinionShareChart ────────────────────────────────────────────────────

function OpinionShareChart({ data }: { data: ChartData }) {
  const total = data.entries.reduce((s, e) => s + e.value, 0) || 1;
  const radius = 48;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs = data.entries.map((e, i) => {
    const part = e.value / total;
    const length = circumference * part;
    const dashArray = `${length} ${circumference - length}`;
    const arc = (
      <circle
        key={e.label}
        cx="70" cy="70" r={radius}
        fill="none"
        stroke={OPINION_COLORS[i % OPINION_COLORS.length]}
        strokeWidth="16"
        strokeDasharray={dashArray}
        strokeDashoffset={-offset}
        strokeLinecap="round"
        transform="rotate(-90 70 70)"
      />
    );
    offset += length;
    return arc;
  });

  return (
    <div style={S.card}>
      {data.title && <div style={S.title}>{data.title}</div>}

      <div style={S.donutWrap}>
        <svg width="140" height="140" viewBox="0 0 140 140">
          <circle cx="70" cy="70" r={radius} fill="none" stroke="rgba(20,20,20,0.06)" strokeWidth="16" />
          {arcs}
          <text x="70" y="66" textAnchor="middle" fontSize="11" fill="rgba(20,20,20,0.6)">样本</text>
          <text x="70" y="86" textAnchor="middle" fontSize="20" fontWeight="600" fill="rgba(20,20,20,1)">{total}</text>
        </svg>
      </div>

      <div style={S.legend}>
        {data.entries.map((e, i) => (
          <div key={e.label} style={S.legendItem}>
            <span style={{ ...S.legendDot, background: OPINION_COLORS[i % OPINION_COLORS.length] }} />
            <span>{e.label} · {e.value}</span>
          </div>
        ))}
      </div>

      <div style={S.bars}>
        {data.entries.map((e, i) => {
          const pct = Math.round((e.value / total) * 100);
          return (
            <div key={e.label} style={S.barRow}>
              <div style={S.barLabel}>{e.label}</div>
              <div style={S.barTrack}>
                <div style={{ ...S.barFill, width: `${pct}%`, background: OPINION_COLORS[i % OPINION_COLORS.length] }} />
              </div>
              <div style={S.barValue}>{pct}%</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── DistributionChart ────────────────────────────────────────────────────

function DistributionChart({ data }: { data: ChartData }) {
  const maxValue = Math.max(...data.entries.map(e => e.value), 1);

  return (
    <div style={S.card}>
      {data.title && <div style={S.title}>{data.title}</div>}

      <div style={S.bars}>
        {data.entries.map((e) => {
          const pct = Math.round((e.value / maxValue) * 100);
          return (
            <div key={e.label} style={S.barRow}>
              <div style={S.barLabel}>{e.label}</div>
              <div style={S.barTrack}>
                <div style={{ ...S.barFill, width: `${Math.max(pct, 2)}%`, background: DISTRIBUTION_COLOR }} />
              </div>
              <div style={S.barValue}>{e.value}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Main export ──────────────────────────────────────────────────────────

export function ChartBlock({ code }: { code: string }) {
  const data = parseChartBlock(code);
  if (!data) return <pre style={{ fontSize: '12px', color: 'rgba(20,20,20,0.4)' }}>{code}</pre>;

  if (data.type === 'opinion_share') return <OpinionShareChart data={data} />;
  if (data.type === 'distribution') return <DistributionChart data={data} />;

  return <pre style={{ fontSize: '12px', color: 'rgba(20,20,20,0.4)' }}>{code}</pre>;
}
