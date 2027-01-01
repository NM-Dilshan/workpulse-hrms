import Image from "next/image";
export function WorkPulseMark() {
  return (
    <Image src="/brand/compact.svg" alt="" width={44} height={44} priority />
  );
}
export function WorkPulseWordmark() {
  return (
    <span className="font-heading text-[1.75rem] font-extrabold tracking-[-.065em]">
      WorkPulse
    </span>
  );
}
export function WorkPulseLogo() {
  return (
    <div className="flex items-center gap-3 text-primary">
      <WorkPulseMark />
      <WorkPulseWordmark />
    </div>
  );
}
export { WorkPulseLogo as BrandLogo };
