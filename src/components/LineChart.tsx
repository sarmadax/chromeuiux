interface Point {
  label: string;
  value: number;
}

interface LineChartProps {
  points: Point[];
  height?: number;
  positive?: boolean;
  valueFormatter?: (v: number) => string;
}

export function LineChart({
  points,
  height = 148,
  positive = true,
  valueFormatter = (v) => v.toFixed(0),
}: LineChartProps) {
  const width = 560;
  const padX = 12;
  const padTop = 14;
  const padBottom = 22;

  if (points.length < 2) {
    return (
      <div className="empty-state" style={{ height }}>
        <span>—</span>
      </div>
    );
  }

  const vals = points.map((p) => p.value);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const coords = points.map((p, i) => ({
    x: padX + (i / (points.length - 1)) * plotW,
    y: padTop + plotH - ((p.value - min) / span) * plotH,
    label: p.label,
    value: p.value,
  }));

  const lineStr = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaD = `M ${coords[0].x},${padTop + plotH} L ${lineStr} L ${coords[coords.length - 1].x},${padTop + plotH} Z`;
  const strokeColor = positive ? 'var(--accent)' : 'var(--loss)';
  const gradId = positive ? 'lc-grad-pos' : 'lc-grad-neg';

  return (
    <div style={{ width: '100%' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block', overflow: 'visible' }}
        role="img"
        aria-label="Equity curve chart"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          y1={padTop}
          x2={width - padX}
          y2={padTop}
          stroke="rgba(31,45,39,0.07)"
          strokeDasharray="3 4"
        />
        <line
          x1={padX}
          y1={padTop + plotH}
          x2={width - padX}
          y2={padTop + plotH}
          stroke="rgba(31,45,39,0.1)"
        />

        <path d={areaD} fill={`url(#${gradId})`} />
        <polyline
          fill="none"
          stroke={strokeColor}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={lineStr}
        />

        {coords.map((c, idx) =>
          idx === 0 || idx === coords.length - 1 || coords.length <= 12 ? (
            <circle key={idx} cx={c.x} cy={c.y} r={3} fill="#ffffff" stroke={strokeColor} strokeWidth={1.8} />
          ) : null
        )}

        <text x={padX} y={height - 4} fontSize="10" fill="rgba(31,45,39,0.55)">
          {points[0].label}
        </text>
        <text x={width - padX} y={height - 4} fontSize="10" fill="rgba(31,45,39,0.55)" textAnchor="end">
          {points[points.length - 1].label}
        </text>
        <text x={width - padX} y={padTop - 3} fontSize="10" fill="rgba(31,45,39,0.65)" textAnchor="end">
          {valueFormatter(max)}
        </text>
      </svg>
    </div>
  );
}
