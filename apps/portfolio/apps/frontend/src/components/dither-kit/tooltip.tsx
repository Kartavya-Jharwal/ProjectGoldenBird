"use client"

import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { useCommonChart } from "./common-context"
import { cn } from "./lib"
import { rgb } from "./palette"

export type TooltipVariant = "default" | "frosted-glass"

const VARIANT: Record<TooltipVariant, string> = {
  default: "bg-popover",
  "frosted-glass": "bg-popover/70 backdrop-blur-sm",
}

/**
 * Floating hover tooltip. Reads the shared common context so it works in every
 * chart family. It glides between points and fades in/out (instead of snapping),
 * and dims unselected series/slices.
 */
export function Tooltip({
  labelKey,
  valueFormatter,
  variant = "default",
}: {
  labelKey?: string
  valueFormatter?: (value: number | number[], name: string) => string
  variant?: TooltipVariant
}) {
  const chart = useCommonChart()
  const show = chart.ready && chart.hoverIndex != null

  // Retain the last hovered index so the card keeps its content while fading
  // out — adjust-state-during-render (no refs in render).
  const [lastIndex, setLastIndex] = useState(0)
  if (chart.hoverIndex != null && chart.hoverIndex !== lastIndex) {
    setLastIndex(chart.hoverIndex)
  }
  const index = chart.hoverIndex ?? lastIndex

  const heading = chart.heading(index, labelKey)
  const items = chart.itemsAt(index)

  return (
    <AnimatePresence>
      {show && items.length > 0 && (
        <motion.div
          key="dither-tooltip"
          initial={{
            opacity: 0,
            x: "-50%",
            y: "-115%",
            top: chart.tooltipTop,
            left: chart.tooltipLeft,
          }}
          animate={{
            opacity: 1,
            x: "-50%",
            y: "-115%",
            top: chart.tooltipTop,
            left: chart.tooltipLeft,
          }}
          exit={{ opacity: 0 }}
          transition={{
            type: "spring",
            stiffness: 520,
            damping: 38,
            mass: 0.6,
          }}
          className={cn(
            "office-chart-tooltip pointer-events-none absolute z-10 min-w-[9.5rem] max-w-[18rem] rounded-md border px-3 py-2 shadow-md",
            VARIANT[variant]
          )}
        >
          {heading && (
            <div className="office-chart-tooltip-heading mb-1 text-(length:--design-chart-label-size) font-medium text-popover-foreground">
              {heading}
            </div>
          )}
          <div className="flex flex-col gap-1">
            {items.map((item) => (
              <div
                key={item.name}
                className="flex items-baseline gap-2 text-(length:--design-chart-label-size) text-popover-foreground tabular-nums"
                style={{ opacity: item.dimmed ? 0.45 : 1 }}
              >
                <span
                  className="mt-1 size-2 shrink-0 rounded-[1px]"
                  style={{ backgroundColor: rgb(item.seed.fill) }}
                />
                <span className="office-chart-tooltip-label min-w-0 flex-1 break-words text-popover-foreground/85">
                  {item.label}
                </span>
                <span className="shrink-0 pl-1 font-medium text-foreground">
                  {valueFormatter
                    ? valueFormatter(item.range ?? item.value, item.name)
                    : item.value.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

Tooltip.chartLayer = "dom" as const
