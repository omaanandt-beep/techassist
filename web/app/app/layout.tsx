import { LocalBackendBanner } from "@/components/local-backend-banner";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        <LocalBackendBanner />
      </div>
      {children}
    </div>
  );
}
