import type { Metadata } from "next";
import "./globals.css";
import HumiWidget from "./components/humi-widget";

export const metadata: Metadata = {
  title: "HumanLink Talent Solutions",
  description: "Recruitment sourcing, screening and hiring support across industries.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<HumiWidget /></body></html>;
}
