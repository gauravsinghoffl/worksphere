
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type SidebarProps = {
  role: "admin" | "owner" | "manager" | "member" | "auditor";
};

const roleNames = {
  admin: "Platform Admin",
  owner: "Organization Owner",
  manager: "Project Manager",
  member: "Team Member",
  auditor: "Auditor",
};

const navigation = [
  { label: "Dashboard", path: "" },
  { label: "Projects", path: "/projects" },
  { label: "Tasks", path: "/tasks" },
  { label: "Team", path: "/team" },
  { label: "Settings", path: "/settings" },
];

export default function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();
  const basePath = `/${role}`;

  return (
    <aside className="flex min-h-screen w-64 flex-col border-r border-slate-200 bg-white p-5">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-blue-700">
          WorkSphere
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          {roleNames[role]}
        </p>
      </div>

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
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-slate-200 pt-4">
        <p className="text-xs text-slate-500">
          WorkSphere Workspace
        </p>
      </div>
    </aside>
  );
}
