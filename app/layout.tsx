import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "HumanLink Talent Solutions", description: "Recruitment sourcing, screening and hiring support across industries." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
