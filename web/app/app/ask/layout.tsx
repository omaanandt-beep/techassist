import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Local Knowledge Base",
  description: "Offline hybrid+ONNX troubleshooting retrieval helper with citations and confidence threshold.",
};

export default function AskLayout({ children }: { children: React.ReactNode }) {
  return children;
}
