import { SettingsForm } from "@/components/settings/settings-form";
import { AppShell } from "@/components/layout/app-shell";

export default function SettingsPage() {
  return (
    <AppShell active="/settings">
      <main className="p-8">
        <SettingsForm />
      </main>
    </AppShell>
  );
}