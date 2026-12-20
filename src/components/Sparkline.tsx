interface SparklineProps {
  values: number[];
  width?: number;
  height?: number;
  positive?: boolean;
}

export function Sparkline({ values, width = 74, height = 26, positive = true }: SparklineProps) {
  if (!values || values.length < 2) {
    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
        <line
          x1={2}
          y1={height / 2}
          x2={width - 2}
          y2={height / 2}
          stroke="rgba(31,45,39,0.22)"
          strokeWidth={1.25}
          strokeDasharray="3 3"
        />
      </svg>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pad = 2.5;
  const stepX = (width - pad * 2) / (values.length - 1);

  const pts = values.map((v, i) => {
    const x = pad + i * stepX;
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const color = positive ? 'var(--profit)' : 'var(--loss)';
  const areaPath = `M ${pad},${height - pad} L ${pts.join(' L ')} L ${width - pad},${height - pad} Z`;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={areaPath} fill={positive ? 'rgba(63,174,140,0.14)' : 'rgba(217,140,140,0.14)'} />
      <polyline
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={pts.join(' ')}
      />
    </svg>
  );
}
