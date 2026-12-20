interface SparklineProps {
  points: number[];
  strokeColor?: string;
  fillColor?: string;
}

export function Sparkline({
  points,
  strokeColor = "#10b981",
  fillColor = "rgba(16, 185, 129, 0.16)",
}: SparklineProps) {
  if (points.length < 2) {
    return null;
  }

  const width = 58;
  const height = 22;
  const minVal = Math.min(...points);
  const maxVal = Math.max(...points);
  const range = Math.max(1, maxVal - minVal);

  const coords = points.map((value, index) => {
    const x = (index / (points.length - 1)) * width;
    const normalized = (value - minVal) / range;
    const y = height - 3 - normalized * (height - 6);
    return {
      x: Number(x.toFixed(1)),
      y: Number(y.toFixed(1)),
    };
  });

  const linePath = coords
    .map((pt, index) => {
      if (index === 0) {
        return `M${pt.x} ${pt.y}`;
      }
      return `L${pt.x} ${pt.y}`;
    })
    .join(" ");

  const areaPath = `${linePath} L${width} ${height} L0 ${height} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      aria-hidden="true"
    >
      <path d={areaPath} fill={fillColor} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
