
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { login, getOrganizations } from "../lib/api";

export default function Home() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const session = await login(email, password);

      sessionStorage.setItem("accessToken", session.accessToken);
      sessionStorage.setItem("refreshToken", session.refreshToken);

      const result = await getOrganizations(session.accessToken);
      const organizations = result.organizations;

      if (!organizations || organizations.length === 0) {
        setError("Your account does not belong to an organization yet.");
        return;
      }

      const organization = organizations[0];

      sessionStorage.setItem("organizationId", organization.id);
      sessionStorage.setItem("organizationRole", organization.role);

      const allowedRoles = ["owner", "manager", "member", "auditor"];

      if (!allowedRoles.includes(organization.role)) {
        setError("Your account does not have a supported workspace role.");
        return;
      }

      router.push(`/${organization.role}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <form
        onSubmit={handleLogin}
        className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg"
      >
        <div className="text-center">
          <h1 className="text-3xl font-bold text-slate-900">WorkSphere</h1>
          <p className="mt-2 text-sm text-slate-500">
            Sign in to your project workspace
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Email address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Password
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            placeholder="Enter your password"
          />
        </div>

        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
      </form>
    </main>
  );
}
