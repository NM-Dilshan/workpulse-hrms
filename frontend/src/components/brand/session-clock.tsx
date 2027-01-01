"use client";
import { motion, MotionConfig, useReducedMotion } from "motion/react";

export function SessionClock() {
  const reduced = useReducedMotion();
  return (
    <div
      aria-hidden
      className="grid w-full place-items-center text-lime [mask-image:linear-gradient(to_bottom,black_88%,transparent)]"
    >
      <MotionConfig reducedMotion="user">
        <svg
          viewBox="0 64 600 552"
          className="w-full max-w-[min(46vw,65svh,780px)] overflow-visible"
          fill="none"
          stroke="currentColor"
        >
          <defs>
            <pattern
              id="grid"
              width="36"
              height="36"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="12" cy="16" r="1" fill="currentColor" stroke="none" />
            </pattern>
          </defs>
          <rect
            width="600"
            height="680"
            fill="url(#grid)"
            opacity=".16"
            stroke="none"
          />
          <g transform="translate(300 340)">
            {[186, 232, 265, 324, 393].map((r) => (
              <circle key={r} r={r} opacity=".17" />
            ))}
            <path
              d="M-345 209H-215Q-160 209 -136 154L-5 -144Q20 -202 87 -202H345"
              opacity=".44"
              strokeDasharray="4 6"
            />
            <path
              d="M-330 -194H-240Q-188 -194 -162 -145L-24 123Q5 179 71 179H340"
              opacity=".28"
            />
            {[
              [-215, 209],
              [87, -202],
              [-240, -194],
              [168, 179],
            ].map(([x, y]) => (
              <g key={x} transform={`translate(${x} ${y})`}>
                <circle r="11" className="fill-primary" />
                <circle r="4" fill="currentColor" />
              </g>
            ))}
            <circle r="191" className="fill-primary-dark" strokeOpacity=".3" />
            <circle r="208" strokeWidth="16" opacity=".12" />
            {[-90, 54, 146].map((angle, i) => (
              <circle
                key={angle}
                r="208"
                strokeWidth="16"
                strokeLinecap="round"
                strokeDasharray={["413 1400", "218 1400", "126 1400"][i]}
                transform={`rotate(${angle})`}
                opacity={[1, 0.7, 0.4][i]}
              />
            ))}
            {Array.from({ length: 120 }, (_, i) => (
              <path
                key={i}
                transform={`rotate(${i * 3})`}
                d={
                  i % 10 === 0
                    ? "M0 -174v17"
                    : i % 2 === 0
                      ? "M0 -174v9"
                      : "M0 -174v4"
                }
                strokeWidth={i % 10 === 0 ? 2.5 : 1}
                opacity={i % 10 === 0 ? 1 : 0.55}
              />
            ))}
            <g
              className="fill-background font-heading text-[20px] font-semibold tabular-nums"
              stroke="none"
              textAnchor="middle"
              dominantBaseline="central"
            >
              <text y="-133">12</text>
              <text x="133">03</text>
              <text y="133">06</text>
              <text x="-133">09</text>
            </g>
            <circle r="100" strokeDasharray="1 6" opacity=".35" />
            <path
              d="M-34 57h14l6 12 9-28 10 28 7-15h22"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity=".72"
            />
            <path
              d="M-71 -46L0 0 95 -90"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-background"
            />
            <motion.g
              animate={reduced ? undefined : { rotate: [0, 360] }}
              transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
              style={{ transformOrigin: "center", transformBox: "fill-box" }}
            >
              <circle r="150" stroke="none" />
              <path d="M-18 -32 72 128" strokeWidth="2" />
              <circle cx="72" cy="128" r="4" fill="currentColor" />
            </motion.g>
            <circle r="13" fill="currentColor" />
            <circle r="5" className="fill-primary-dark" />
          </g>
        </svg>
      </MotionConfig>
    </div>
  );
}
