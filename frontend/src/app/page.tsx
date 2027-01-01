import { BrandLogo } from "@/components/brand/logo";
import { SessionClock } from "@/components/brand/session-clock";
import { ConnectionStatus } from "@/components/common/connection-status";
import { PageContainer } from "@/components/layout/page-container";
export default function Home() {
  return (
    <PageContainer>
      <section className="flex flex-col justify-between gap-10 px-[7vw] py-8 sm:py-12 lg:py-[7vh]">
        <BrandLogo />
        <div className="py-3 sm:py-6">
          <p className="mb-6 flex items-center gap-3 text-[.6875rem] font-semibold uppercase tracking-[.16em] text-primary-hover">
            <span aria-hidden className="h-0.5 w-8 bg-primary-hover" />
            HR &amp; smart attendance
          </p>
          <h1 className="display">
            Every hour,
            <br />
            in{" "}
            <span className="relative isolate after:absolute after:inset-x-0 after:bottom-[.13em] after:-z-10 after:h-[.14em] after:bg-lime">
              focus.
            </span>
          </h1>
          <p className="mt-7 max-w-[30ch] text-[clamp(1rem,1.45vw,1.375rem)] leading-relaxed tracking-[-.018em] text-muted-foreground">
            A clearer way to manage your people, attendance and working hours.
          </p>
        </div>
        <ConnectionStatus />
      </section>
      <SessionClock />
    </PageContainer>
  );
}
