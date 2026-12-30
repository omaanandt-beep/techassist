import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Redacted Reports",
  description: "Export HTML and Markdown diagnostic reports with automatic secret, token, IP, and path redaction.",
};

export default function ReportsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
