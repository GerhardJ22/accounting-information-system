
"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type ResetResponse = {
  success: boolean;
  message: string;
};

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    email: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function updateField(
    field: keyof typeof form,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (form.newPassword.length < 8 || form.newPassword.length > 128) {
      setError("Password must contain between 8 and 128 characters.");
      return;
    }

    if (form.newPassword !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = (await response.json()) as ResetResponse;

      if (!response.ok || !result.success) {
        setError(result.message || "Unable to reset your password.");
        return;
      }

      setSuccess(
        "Your password has been reset successfully. Redirecting to login...",
      );

      window.setTimeout(() => {
        router.replace("/login");
      }, 1500);
    } catch {
      setError("Something went wrong. Please check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-[48%_52%]">

      {/* Left branding panel */}
      <section className="relative hidden min-h-screen flex-col items-center justify-center overflow-hidden bg-linear-to-br from-[#101a34] via-[#172b5a] to-[#244b9b] px-12 text-center text-white lg:flex">

        <div className="mb-10 flex h-16 w-16 items-center justify-center rounded-sm bg-linear-to-br from-[#3b82f6] to-[#06b6d4] text-4xl font-bold shadow-lg">
          $
        </div>

        <h1 className="text-4xl font-bold tracking-tight">
          Accounts Pro
        </h1>

        <p className="mt-4 text-sm text-slate-200">
          Small Business Accounting Made Simple
        </p>

        <p className="mt-8 max-w-md text-xs leading-6 text-slate-300">
          Regain access to your account and continue
          managing your business finances with confidence.
        </p>
      </section>

      {/* Right password reset panel */}
      <section className="flex min-h-screen items-center justify-center bg-[#eef3ff] px-5 py-10 sm:px-10">

        <div className="w-full max-w-119.5">

          {/* Mobile branding */}
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-sm bg-linear-to-br from-[#3b82f6] to-[#06b6d4] text-2xl font-bold text-white">
              $
            </div>

            <h1 className="text-xl font-bold">Accounts Pro</h1>

            <p className="mt-2 text-xs text-muted">
              Small Business Accounting Made Simple
            </p>
          </div>

          <Card className="border-0 bg-white p-7 shadow-[0_18px_45px_rgba(15,23,42,0.12)] sm:p-9">

            <div className="mb-8">
              <h2 className="text-2xl font-bold tracking-tight">
                Forgot Password?
              </h2>

              <p className="mt-2 text-xs leading-5 text-muted">
                Enter your registered email address and choose
                a new password for your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-xs font-semibold"
                >
                  Email Address
                </label>

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  value={form.email}
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                  placeholder="your.email@example.com"
                  className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>

              {/* New Password */}
              <div>
                <label
                  htmlFor="newPassword"
                  className="mb-2 block text-xs font-semibold"
                >
                  New Password
                </label>

                <div className="relative">
                  <input
                    id="newPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    maxLength={128}
                    value={form.newPassword}
                    onChange={(event) =>
                      updateField("newPassword", event.target.value)
                    }
                    placeholder="Enter your new password"
                    className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 pr-16 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword((current) => !current)
                    }
                    className="absolute inset-y-0 right-3 text-[10px] font-semibold text-muted hover:text-foreground"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>

                <p className="mt-1 text-[10px] text-muted">
                  Use between 8 and 128 characters.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="mb-2 block text-xs font-semibold"
                >
                  Confirm New Password
                </label>

                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    maxLength={128}
                    value={form.confirmPassword}
                    onChange={(event) =>
                      updateField("confirmPassword", event.target.value)
                    }
                    placeholder="Confirm your new password"
                    className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 pr-16 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((current) => !current)
                    }
                    className="absolute inset-y-0 right-3 text-[10px] font-semibold text-muted hover:text-foreground"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  role="alert"
                  className="rounded-sm border border-danger/20 bg-danger-soft px-4 py-3 text-xs text-danger"
                >
                  {error}
                </div>
              )}

              {/* Success */}
              {success && (
                <div
                  role="status"
                  className="rounded-sm border border-success/20 bg-success-soft px-4 py-3 text-xs text-success"
                >
                  {success}
                </div>
              )}

              {/* Submit */}
              <Button
                type="submit"
                disabled={
                  loading ||
                  !form.email.trim() ||
                  !form.newPassword ||
                  !form.confirmPassword
                }
                className="h-10 w-full rounded-sm text-xs shadow-md shadow-blue-500/20"
              >
                {loading ? "Resetting Password..." : "Reset Password"}
              </Button>

            </form>

            {/* Back to login */}
            <div className="mt-6 border-t border-border pt-6 text-center">
              <p className="text-xs text-muted">
                Remember your password?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-brand hover:underline"
                >
                  Back to Login
                </Link>
              </p>
            </div>

            {/* Footer */}
            <div className="mt-7 border-t border-border pt-6">
              <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] text-muted">
                <span>Privacy Policy</span>
                <span>•</span>
                <span>Terms of Service</span>
                <span>•</span>
                <span>Support</span>
              </div>
            </div>

          </Card>
        </div>
      </section>
    </main>
  );
}
