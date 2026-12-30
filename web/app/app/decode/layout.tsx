import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Error Decoder",
  description: "Decode Windows BSOD stop codes and common error messages offline against 42 YAML signatures.",
};

export default function DecodeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
