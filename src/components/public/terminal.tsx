"use client";

import { motion, useReducedMotion } from "framer-motion";

export interface TerminalLine {
  command: string;
  output?: string;
}

interface TerminalProps {
  lines: TerminalLine[];
  title?: string;
}

/** Decorative terminal window for the hero. Lines reveal one after another. */
export function Terminal({ lines, title = "~/portfolio" }: TerminalProps) {
  const reduceMotion = useReducedMotion();

  return (
    <div
      className="glow-primary overflow-hidden rounded-xl border border-border bg-card font-mono text-sm shadow-2xl"
      role="img"
      aria-label={`Terminal showing: ${lines.map((l) => l.command).join(", ")}`}
    >
      <div className="flex items-center gap-2 border-b border-border bg-muted/60 px-4 py-2.5">
        <span className="size-3 rounded-full bg-[#ff5f56]" />
        <span className="size-3 rounded-full bg-[#ffbd2e]" />
        <span className="size-3 rounded-full bg-[#27c93f]" />
        <span className="ml-3 text-xs text-muted-foreground">{title}</span>
      </div>

      <div className="space-y-3 p-5 leading-relaxed" aria-hidden="true">
        {lines.map((line, index) => (
          <motion.div
            key={line.command}
            initial={reduceMotion ? false : { opacity: 0, x: -6 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.35 + index * 0.55, duration: 0.3 }}
          >
            <p>
              <span className="text-success">➜</span>{" "}
              <span className="text-primary">~</span>{" "}
              <span className="text-foreground">{line.command}</span>
            </p>
            {line.output ? (
              <p className="mt-1 break-words text-muted-foreground">
                {line.output}
              </p>
            ) : null}
          </motion.div>
        ))}
        <p>
          <span className="text-success">➜</span>{" "}
          <span className="text-primary">~</span>{" "}
          <span className="inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-foreground/80" />
        </p>
      </div>
    </div>
  );
}
