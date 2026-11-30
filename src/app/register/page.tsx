"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type RegisterResponse = {
  success: boolean;
  message: string;
};

export default function RegisterPage() {
  const router = useRouter();

  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    companyName: "",
    taxId: "",
    currency: "USD",
  });

  const [acceptedTerms, setAcceptedTerms] = useState(false);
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

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    if (form.password.length < 8 || form.password.length > 128) {
      setError("Password must contain between 8 and 128 characters.");
      return;
    }

    if (!acceptedTerms) {
      setError("Please accept the Terms and Conditions to continue.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: form.username,
          email: form.email,
          password: form.password,
          companyName: form.companyName,
          taxId: form.taxId,
          currency: form.currency,
        }),
      });

      const result = (await response.json()) as RegisterResponse;

      if (!response.ok || !result.success) {
        setError(result.message || "Unable to create your account.");
        return;
      }

      setSuccess("Your account has been created successfully. Redirecting to login...");

      window.setTimeout(() => {
        router.push("/login");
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
      <section className="relative hidden min-h-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#101a34] via-[#172b5a] to-[#244b9b] px-12 text-center text-white lg:flex">

        <div className="mb-10 flex h-16 w-16 items-center justify-center rounded-sm bg-gradient-to-br from-[#3b82f6] to-[#06b6d4] text-4xl font-bold shadow-lg">
          $
        </div>

        <h1 className="text-4xl font-bold tracking-tight">
          Accounts Pro
        </h1>

        <p className="mt-4 text-sm text-slate-200">
          Small Business Accounting Made Simple
        </p>

        <p className="mt-8 max-w-md text-xs leading-6 text-slate-300">
          Join Accounts Pro and take control of your
          business finances with powerful accounting tools.
        </p>
      </section>

      {/* Right registration panel */}
      <section className="flex min-h-screen items-center justify-center bg-[#eef3ff] px-5 py-10 sm:px-10">

        <div className="w-full max-w-[478px]">

          {/* Mobile branding */}
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-sm bg-gradient-to-br from-[#3b82f6] to-[#06b6d4] text-2xl font-bold text-white">
              $
            </div>
            <h1 className="text-xl font-bold">Accounts Pro</h1>
            <p className="mt-2 text-xs text-muted">
              Small Business Accounting Made Simple
            </p>
          </div>

          <Card className="border-0 bg-white p-7 shadow-[0_18px_45px_rgba(15,23,42,0.12)] sm:p-9">

            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight">
                Create Account
              </h2>

              <p className="mt-2 text-xs text-muted">
                Get started with your business accounting today
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

              {/* Username */}
              <div>
                <label htmlFor="username" className="mb-2 block text-xs font-semibold">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  required
                  minLength={3}
                  maxLength={100}
                  value={form.username}
                  onChange={(event) => updateField("username", event.target.value)}
                  placeholder="Choose a username"
                  className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="mb-2 block text-xs font-semibold">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={255}
                  value={form.email}
                  onChange={(event) => updateField("email", event.target.value)}
                  placeholder="your.email@example.com"
                  className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>

              {/* Password */}
              <div>
                <label htmlFor="password" className="mb-2 block text-xs font-semibold">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    maxLength={128}
                    value={form.password}
                    onChange={(event) => updateField("password", event.target.value)}
                    placeholder="Create a password"
                    className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 pr-16 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    className="absolute inset-y-0 right-3 text-[10px] font-semibold text-muted hover:text-foreground"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <p className="mt-1 text-[10px] text-muted">
                  Use at least 8 characters.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label htmlFor="confirmPassword" className="mb-2 block text-xs font-semibold">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    maxLength={128}
                    value={form.confirmPassword}
                    onChange={(event) => updateField("confirmPassword", event.target.value)}
                    placeholder="Confirm your password"
                    className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 pr-16 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((current) => !current)}
                    className="absolute inset-y-0 right-3 text-[10px] font-semibold text-muted hover:text-foreground"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              {/* Company */}
              <div>
                <label htmlFor="companyName" className="mb-2 block text-xs font-semibold">
                  Company Name
                </label>
                <input
                  id="companyName"
                  type="text"
                  required
                  maxLength={150}
                  value={form.companyName}
                  onChange={(event) => updateField("companyName", event.target.value)}
                  placeholder="Your business name"
                  className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>

              {/* Tax ID and currency */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="taxId" className="mb-2 block text-xs font-semibold">
                    Tax ID
                  </label>
                  <input
                    id="taxId"
                    type="text"
                    required
                    maxLength={100}
                    value={form.taxId}
                    onChange={(event) => updateField("taxId", event.target.value)}
                    placeholder="Business tax ID"
                    className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-3 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                  />
                </div>

                <div>
                  <label htmlFor="currency" className="mb-2 block text-xs font-semibold">
                    Currency
                  </label>
                  <select
                    id="currency"
                    value={form.currency}
                    onChange={(event) => updateField("currency", event.target.value)}
                    className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-3 text-xs outline-none focus:border-brand focus:ring-1 focus:ring-brand"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="IDR">IDR (Rp)</option>
                    <option value="MYR">MYR (RM)</option>
                    <option value="SGD">SGD (S$)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>
              </div>

              {/* Terms */}
              <label className="flex items-start gap-2 text-[11px] leading-5 text-muted">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(event) => setAcceptedTerms(event.target.checked)}
                  className="mt-1 accent-[#3b82f6]"
                />
                <span>
                  I agree to the Terms and Conditions and Privacy Policy.
                </span>
              </label>

              {/* Feedback */}
              {error && (
                <div
                  role="alert"
                  className="rounded-sm border border-danger/20 bg-danger-soft px-4 py-3 text-xs text-danger"
                >
                  {error}
                </div>
              )}

              {success && (
                <div
                  role="status"
                  className="rounded-sm border border-success/20 bg-success-soft px-4 py-3 text-xs text-success"
                >
                  {success}
                </div>
              )}

              <Button
                type="submit"
                disabled={loading || !acceptedTerms}
                className="h-10 w-full rounded-sm text-xs shadow-md shadow-blue-500/20"
              >
                {loading ? "Creating Account..." : "Create Account"}
              </Button>

            </form>

            <div className="mt-5 border-t border-border pt-5 text-center">
              <p className="text-xs text-muted">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-brand hover:underline"
                >
                  Sign in
                </Link>
              </p>
            </div>

            <div className="mt-6 border-t border-border pt-5">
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
