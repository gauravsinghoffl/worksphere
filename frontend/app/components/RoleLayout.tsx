"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type RoleLayoutProps = {
  role: string;
  children: ReactNode;
};

const navigation = [
  { label: "Dashboard", path: "" },
  { label: "Projects", path: "/projects" },
  { label: "Tasks", path: "/tasks" },
  { label: "Team", path: "/team" },
  { label: "Settings", path: "/settings" },
];

function getRolePath(role: string) {
  const value = role.toLowerCase();

  if (value.includes("admin")) return "/admin";
  if (value.includes("owner")) return "/owner";
  if (value.includes("manager")) return "/manager";
  if (value.includes("member")) return "/member";
  if (value.includes("auditor")) return "/auditor";

  return "/owner";
}

export default function RoleLayout({ role, children }: RoleLayoutProps) {
  const pathname = usePathname();
  const basePath = getRolePath(role);

  return (
    <div className="min-h-screen bg-slate-100">
      <aside className="fixed left-0 top-0 hidden h-screen w-64 border-r border-slate-200 bg-white p-6 md:block">
        <h1 className="mb-8 text-2xl font-bold text-slate-900">
          WorkSphere<span className="text-blue-600">.</span>
        </h1>

        <p className="mb-3 text-xs font-semibold uppercase text-slate-400">
          {role} workspace
        </p>

        <nav aria-label="Main navigation" className="space-y-2">
          {navigation.map((item) => {
            const href = `${basePath}${item.path}`;
            const active = item.path
              ? pathname === href || pathname.startsWith(`${href}/`)
              : pathname === basePath;

            return (
              <Link
                key={item.label}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-lg px-4 py-3 text-sm font-medium transition ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <main className="min-h-screen min-w-0 p-4 md:ml-64 md:p-8 lg:p-10">
        <header className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">WorkSphere / {role}</p>
              <h2 className="mt-1 text-xl font-bold text-slate-900">
                {role} Dashboard
              </h2>
            </div>

            <span className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700">
              {role}
            </span>
          </div>

          <nav
            aria-label="Mobile navigation"
            className="mt-5 flex gap-2 overflow-x-auto md:hidden"
          >
            {navigation.map((item) => {
              const href = `${basePath}${item.path}`;
              const active = item.path
                ? pathname === href || pathname.startsWith(`${href}/`)
                : pathname === basePath;

              return (
                <Link
                  key={item.label}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm ${
                    active
                      ? "bg-blue-600 text-white"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <div className="w-full min-w-0 space-y-8">
          {children}
        </div>
      </main>
    </div>
  );
}
