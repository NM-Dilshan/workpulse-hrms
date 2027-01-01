"use client";
import { motion, MotionConfig } from "motion/react";
import { BrandLogo } from "@/components/brand/logo";
import { SessionClock } from "@/components/brand/session-clock";
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <main className="grid min-h-svh lg:grid-cols-[48%_52%]">
        <section className="mx-auto flex w-full max-w-[32rem] flex-col justify-between gap-9 px-6 py-7 sm:px-10 sm:py-10 lg:px-10 lg:py-[5svh]">
          <header className="flex items-center justify-between">
            <BrandLogo />
            <svg
              aria-hidden
              viewBox="0 0 84 44"
              className="w-16 text-primary lg:hidden"
              stroke="currentColor"
              fill="none"
            >
              <circle cx="61" cy="22" r="19" strokeDasharray="1 4" />
              <path
                d="M61 3a19 19 0 0 1 17 27"
                className="stroke-lime"
                strokeWidth="5"
              />
              <path
                d="M2 22h14l4 7 6-15 5 8h30l8-8"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
          </header>
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-[432px] [&_h1]:[word-spacing:.045em]"
          >
            {children}
          </motion.div>
          <footer className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} WorkPulse
          </footer>
        </section>
        <aside className="relative hidden overflow-hidden bg-primary lg:block">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 flex flex-col items-center justify-center gap-[2svh]"
          >
            <SessionClock />
            <div className="relative text-center [word-spacing:.05em]">
              <p className="font-heading text-[clamp(2.25rem,5.5svh,4.5rem)] leading-[1.06] font-bold tracking-[-.045em] text-background">
                Every hour,
                <br />
                in <span className="text-lime">focus.</span>
              </p>
              <p className="mt-4 px-5 text-base text-background/80">
                Your people, time and attendance in one place.
              </p>
            </div>
          </motion.div>
        </aside>
      </main>
    </MotionConfig>
  );
}
