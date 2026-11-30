import { AppShell } from "@/components/layout/AppShell";

// The map fills the screen, so it gets the app nav but no footer.
export default function ExploreLayout({ children }: { children: React.ReactNode }) {
  return <AppShell footer={false}>{children}</AppShell>;
}
