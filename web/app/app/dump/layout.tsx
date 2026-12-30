import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Crash Dump Analyzer",
  description: "Inspect Windows .dmp / MDMP header metadata (bugcheck code and module list) client-side with zero upload.",
};

export default function DumpLayout({ children }: { children: React.ReactNode }) {
  return children;
}
