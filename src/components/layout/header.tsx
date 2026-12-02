"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/select";
import type { DashboardPeriod } from "@/types/dashboard";

const periods = [
  { value: "this-month", label: "This Month" },
  { value: "last-month", label: "Last Month" },
  { value: "this-quarter", label: "This Quarter" },
  { value: "this-year", label: "This Year" },
];

type HeaderProps = {
  title?: string;
  subtitle?: string;
  showActions?: boolean;
  showPeriodSelector?: boolean;
  period?: DashboardPeriod;
  onPeriodChange?: (period: DashboardPeriod) => void;
};

type CurrentUser = {
  id: number;
  username: string;
  email: string;
};

export function Header({
  title = "Accounting Dashboard",
  subtitle = "Overview of your financial metrics",
  showActions = true,
  showPeriodSelector = true,
  period,
  onPeriodChange,
}: HeaderProps) {
  const router = useRouter();

  const [localPeriod, setLocalPeriod] =
    useState<DashboardPeriod>("this-month");

  const selectedPeriod = period ?? localPeriod;

  function handlePeriodChange(value: string) {
    const nextPeriod = value as DashboardPeriod;

    setLocalPeriod(nextPeriod);
    onPeriodChange?.(nextPeriod);
  }

  const [user, setUser] = useState<CurrentUser | null>(null);

  useEffect(() => {
    let active = true;

    async function loadCurrentUser() {
      try {
        const response = await fetch("/api/auth/me", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const result = await response.json();

        if (active && result.success && result.data) {
          setUser(result.data);
        }
      } catch (error) {
        console.error("Failed to load current user:", error);
      }
    }

    loadCurrentUser();

    return () => {
      active = false;
    };
  }, []);

  const initials = user?.username
    ? user.username.slice(0, 2).toUpperCase()
    : "?";

  function exportReport() {
    const blob = new Blob(
      ["Accounting Dashboard export for " + period],
      { type: "text/plain" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "accounting-report.txt";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <header className="flex items-center justify-between gap-4 border-b border-border bg-surface px-7.5 py-3.5">
      <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-[22px] font-bold leading-[29.33px] text-foreground">
          {title}
        </h1>
        <p className="text-xs text-muted">{subtitle}</p>
      </div>

      <div className="flex shrink-0 items-center gap-3">
        {showPeriodSelector ? (
          <Select
            aria-label="Reporting period"
            icon="calendar"
            value={selectedPeriod}
            onChange={handlePeriodChange}
            options={periods}
          />
        ) : null}

        {showActions ? (
          <>
            <Button variant="primary" onClick={exportReport}>
              <Icon name="download" className="size-3.5" />
              Export Report
            </Button>

            <Button
              variant="secondary"
              onClick={() => window.alert("New transaction")}
            >
              <Icon name="plus" className="size-3.5" />
              New Transaction
            </Button>
          </>
        ) : null}

        <Avatar
          initials={initials}
          name={user?.username ?? "Loading..."}
          role={user?.email ?? ""}
        />
      </div>
    </header>
  );
}
