export function PageContainer({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh lg:grid-cols-[55%_45%]">{children}</main>
  );
}
