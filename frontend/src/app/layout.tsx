import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";
const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--inter",
});
const manrope = localFont({
  src: "../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--manrope",
});
export const metadata = {
  title: "WorkPulse | System preview",
  description: "WorkPulse HR and attendance service connection.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable + " " + manrope.variable}>
      <body>
        {children}
        <Toaster theme="light" />
      </body>
    </html>
  );
}
