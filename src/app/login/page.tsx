"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type LoginResponse = {
  success: boolean;
  message: string;
};

export default function LoginPage() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ identifier, password }),
      });

      const result = (await response.json()) as LoginResponse;

      if (!response.ok || !result.success) {
        setError(result.message || "Unable to sign in. Please try again.");
        return;
      }

      router.replace("/");
      router.refresh();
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
          Manage invoices, track expenses, and monitor
          your business finances in one place.
        </p>
      </section>

      {/* Right login panel */}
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
                Welcome Back
              </h2>

              <p className="mt-2 text-xs text-muted">
                Sign in to your account to continue
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Email */}
              <div>
                <label
                  htmlFor="identifier"
                  className="mb-2 block text-xs font-semibold"
                >
                  Email Address
                </label>

                <input
                  id="identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  required
                  maxLength={255}
                  value={identifier}
                  onChange={(event) => setIdentifier(event.target.value)}
                  placeholder="your.email@example.com"
                  className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                />

                <p className="mt-1 text-[10px] text-muted">
                  You can also use your username.
                </p>
              </div>

              {/* Password */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="password"
                    className="block text-xs font-semibold"
                  >
                    Password
                  </label>

                  <Link
                    href="/forgot-password"
                    className="text-xs font-semibold text-brand hover:underline"
                  >
                    Forgot Password?
                  </Link>
                </div>

                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="h-10 w-full rounded-sm border border-[#dce1e8] bg-white px-4 text-xs outline-none transition-colors placeholder:text-[#b7bec8] focus:border-brand focus:ring-1 focus:ring-brand"
                />
              </div>

              {/* Error message */}
              {error && (
                <div
                  role="alert"
                  className="rounded-sm border border-danger/20 bg-danger-soft px-4 py-3 text-xs text-danger"
                >
                  {error}
                </div>
              )}

              {/* Submit */}
              <Button
                type="submit"
                disabled={loading || !identifier.trim() || !password}
                className="h-10 w-full rounded-sm text-xs shadow-md shadow-blue-500/20"
              >
                {loading ? "Signing In..." : "Sign In"}
              </Button>

            </form>

            {/* Registration link */}
            <div className="mt-6 border-t border-border pt-6 text-center">
              <p className="text-xs text-muted">
                Don't have an account?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-brand hover:underline"
                >
                  Create one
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
