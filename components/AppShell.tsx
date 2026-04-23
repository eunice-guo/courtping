import { BottomNav } from "./BottomNav";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col">
      <div className="max-w-[420px] w-full mx-auto flex-1 pb-24">{children}</div>
      <BottomNav />
    </div>
  );
}
