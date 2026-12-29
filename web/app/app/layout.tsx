import { LocalBackendBanner } from "@/components/local-backend-banner";
import { StudioSidebar } from "@/components/studio-sidebar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5">
        <LocalBackendBanner />
      </div>
      <div className="flex flex-col gap-6 md:flex-row md:items-start">
        <StudioSidebar />
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}
