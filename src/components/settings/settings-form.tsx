"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

type SettingsData = {
  companyName: string;
  taxId: string | null;
  currency: string;
  username: string;
  email: string;
};

const inputClass =
  "w-full rounded-sm border border-border bg-surface px-3 py-2 text-xs text-foreground outline-none focus:border-brand";

const currencyOptions = [
  { value: "USD", label: "USD - US Dollar" },
  { value: "IDR", label: "IDR - Indonesian Rupiah" },
  { value: "MYR", label: "MYR - Malaysian Ringgit" },
  { value: "SGD", label: "SGD - Singapore Dollar" },
  { value: "EUR", label: "EUR - Euro" },
  { value: "GBP", label: "GBP - Pound Sterling" },
];

export function SettingsForm() {
  const router = useRouter();

  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [currency, setCurrency] = useState("USD");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    async function loadSettings() {
      try {
        const response = await fetch("/api/settings");
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Failed to load settings.");
        }

        const data: SettingsData = result.data;

        setSettings(data);
        setCompanyName(data.companyName);
        setTaxId(data.taxId ?? "");
        setCurrency(data.currency);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load settings.",
        );
      } finally {
        setLoading(false);
      }
    }

    loadSettings();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!companyName.trim()) {
      setError("Company name is required.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      setError("Please select a valid reporting currency.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          companyName: companyName.trim(),
          taxId: taxId.trim(),
          currency,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to save settings.");
      }

      setSuccess("Business profile updated successfully.");

      setSettings((current) =>
        current
          ? {
              ...current,
              companyName: companyName.trim(),
              taxId: taxId.trim() || null,
              currency,
            }
          : current,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save settings.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordChange(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setPasswordError("");

    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordError(
        "New password must contain between 8 and 128 characters.",
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    setChangingPassword(true);

    try {
      const response = await fetch("/api/settings/password", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to change password.");
      }

      router.replace("/login?passwordChanged=1");
      router.refresh();
    } catch (err) {
      setPasswordError(
        err instanceof Error ? err.message : "Failed to change password.",
      );
      setChangingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-sm text-muted-foreground">
        Loading settings...
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-8 text-sm text-danger">
        {error || "Unable to load settings."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Manage your business profile and account information.
        </p>
      </div>

      {/* Business Profile */}
      <Card padding="md">
        <div className="mb-5">
          <h2 className="text-base font-bold text-foreground">
            Business Profile
          </h2>
          <p className="mt-1 text-xs text-muted">
            Update your business details and reporting preferences.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Company Name *
            </label>
            <input
              value={companyName}
              onChange={(event) => setCompanyName(event.target.value)}
              required
              maxLength={150}
              placeholder="Enter company name"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Tax Identification Number
            </label>
            <input
              value={taxId}
              onChange={(event) => setTaxId(event.target.value)}
              maxLength={100}
              placeholder="Enter tax identification number"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Reporting Currency *
            </label>
            <Select
              value={currency}
              onChange={setCurrency}
              options={currencyOptions}
            />
          </div>

          {error && <p className="text-xs text-danger">{error}</p>}
          {success && <p className="text-xs text-success">{success}</p>}

          <div className="flex justify-end border-t border-border pt-4">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Account Information */}
      <Card padding="md">
        <div className="mb-5">
          <h2 className="text-base font-bold text-foreground">
            Account Information
          </h2>
          <p className="mt-1 text-xs text-muted">
            Your login information is displayed below.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Username
            </label>
            <input
              value={settings.username}
              readOnly
              className={`${inputClass} bg-background text-muted`}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Email Address
            </label>
            <input
              value={settings.email}
              readOnly
              className={`${inputClass} bg-background text-muted`}
            />
          </div>
        </div>
      </Card>

      {/* Change Password */}
      <Card padding="md">
        <div className="mb-5">
          <h2 className="text-base font-bold text-foreground">
            Change Password
          </h2>
          <p className="mt-1 text-xs text-muted">
            Update your account password to keep your account secure.
          </p>
        </div>

        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Current Password *
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              maxLength={128}
              autoComplete="current-password"
              placeholder="Enter current password"
              className={inputClass}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              New Password *
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="Enter new password"
              className={inputClass}
            />
            <p className="mt-1 text-xs text-muted">
              Password must contain between 8 and 128 characters.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-foreground">
              Confirm New Password *
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="Confirm new password"
              className={inputClass}
            />
          </div>

          {passwordError && (
            <p className="text-xs text-danger">{passwordError}</p>
          )}

          <div className="flex justify-end border-t border-border pt-4">
            <Button type="submit" disabled={changingPassword}>
              {changingPassword ? "Changing Password..." : "Change Password"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
