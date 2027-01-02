import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
const timeZone = process.env.NEXT_PUBLIC_APP_TIMEZONE || "Asia/Colombo";
const date = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  weekday: "long",
  day: "numeric",
  month: "long",
});
const time = new Intl.DateTimeFormat("en-US", {
  timeZone,
  hour: "2-digit",
  minute: "2-digit",
});
const hour = new Intl.DateTimeFormat("en-GB", {
  timeZone,
  hour: "2-digit",
  hourCycle: "h23",
});
function useNow() {
  const [now, set] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => set(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);
  return now;
}
export function LiveClock() {
  const now = useNow();
  return (
    <time
      className="flex items-center gap-2 text-xs font-medium tabular-nums sm:text-sm"
      title={timeZone}
    >
      <span className="mr-2 hidden border-r border-input pr-4 text-muted-foreground md:inline">
        {date.format(now)}
      </span>
      <Clock3 size={16} className="hidden sm:block" />
      {time.format(now)}
    </time>
  );
}
export function Greeting({ name }: { name: string }) {
  const now = useNow();
  const h = Number(hour.format(now));
  return (
    <>
      <p className="mb-4 text-xs font-bold tracking-widest uppercase">
        {date.format(now)}
      </p>
      <h1 className="leading-tight wrap-anywhere">
        Good{" "}
        {h >= 5 && h < 12
          ? "morning"
          : h >= 12 && h < 17
            ? "afternoon"
            : "evening"}
        , {name.trim().split(/\s+/)[0] || "there"}.
      </h1>
    </>
  );
}
