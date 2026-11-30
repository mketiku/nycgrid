import { AppShell } from "@/components/layout/AppShell";

// The home page and ambient mode bring their own full-screen UI: no app nav or footer.
export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <AppShell nav={false} footer={false}>
      {children}
    </AppShell>
  );
}
