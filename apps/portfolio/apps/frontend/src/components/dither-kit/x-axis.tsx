import { useChartPart } from "./chart-context"

export function XAxis({
  dataKey,
  tickFormatter,
  tickMargin = 8,
  maxTicks = 8,
}: {
  dataKey?: string
  tickFormatter?: (value: unknown, index: number) => string
  tickMargin?: number
  maxTicks?: number
}) {
  const ctx = useChartPart("XAxis")
  if (!ctx.ready) return null

  const gap = Number(getComputedStyle(document.documentElement).getPropertyValue("--design-chart-tick-gap")) || 112
  const visibleTicks = Math.max(1, Math.min(maxTicks, Math.floor(ctx.plot.width / Math.max(gap, 96))))
  const step = Math.max(1, Math.ceil(ctx.dataLength / visibleTicks))
  const y = ctx.plot.height + tickMargin
  // Keep labelled ticks from colliding when a long first/last label forces edge anchors.
  const maxChars = ctx.plot.width < 360 ? 10 : 12

  return (
    <g className="office-chart-tick fill-current text-(length:--design-chart-label-size)">
      {ctx.data.map((row, i) => {
        if (i % step !== 0) return null
        const raw = dataKey ? row[dataKey] : i
        const fullLabel = tickFormatter ? tickFormatter(raw, i) : String(raw ?? "")
        const label = fullLabel.length > maxChars ? `${fullLabel.slice(0, maxChars - 1)}…` : fullLabel
        const isFirst = i === 0
        const isLast = i === ctx.dataLength - 1
        return (
          <text
            // biome-ignore lint/suspicious/noArrayIndexKey: index is the stable x position
            key={i}
            x={ctx.xCenter(i) ?? 0}
            y={y}
            textAnchor={isFirst ? "start" : isLast ? "end" : "middle"}
            dominantBaseline="hanging"
            fill="currentColor"
          >
            <title>{fullLabel}</title>{label}
          </text>
        )
      })}
    </g>
  )
}
