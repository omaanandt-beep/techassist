import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "System Scan",
  description: "Read-only Windows diagnostics covering BugCheck events, network, disk SMART, battery, and driver changes.",
};

export default function ScanLayout({ children }: { children: React.ReactNode }) {
  return children;
}
