import { type ReactElement, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@fb/ui";

let previous: { x: number; y: number; time: number } | undefined;

export function NavTip({ label, rail, children }: { label: string; rail?: boolean; children: ReactElement }) {
  const reduce = useReducedMotion();
  const [offset, setOffset] = useState(0);
  return <Tooltip>
    <TooltipTrigger render={children} delay={100} onPointerEnter={event => {
      const { x, y } = event.currentTarget.getBoundingClientRect();
      const time = performance.now();
      const delta = previous && time - previous.time < 600 ? (rail ? previous.y - y : previous.x - x) : 0;
      setOffset(Math.sign(delta) * 12);
      previous = { x, y, time };
    }}/>
    <TooltipContent side={rail ? "inline-end" : "top"} sideOffset={8} collisionPadding={12}
      className="max-w-[85vw] overflow-hidden rounded-lg text-wrap [overflow-wrap:anywhere] motion-reduce:animate-none">
      <motion.span className="block" initial={reduce ? false : rail ? { y: offset } : { x: offset }}
        animate={{ x: 0, y: 0 }} transition={{ duration: .16 }}>{label}</motion.span>
    </TooltipContent>
  </Tooltip>;
}
