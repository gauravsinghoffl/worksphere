import RoleLayout from "../components/RoleLayout";

const auditStats = [
  { title: "Total Activities", value: "0" },
  { title: "Security Events", value: "0" },
  { title: "User Actions", value: "0" },
  { title: "Pending Reviews", value: "0" },
];

export default function AuditorPage() {
  return (
    <RoleLayout role="Auditor">
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {auditStats.map((stat) => (
          <div
            key={stat.title}
            className="rounded-xl bg-white p-6 shadow-sm"
          >
            <p className="text-sm text-slate-500">{stat.title}</p>
            <h2 className="mt-3 text-3xl font-bold text-slate-900">
              {stat.value}
            </h2>
          </div>
        ))}
      </section>

      <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">
          Audit Activity
        </h2>
        <p className="mt-2 text-sm text-slate-500">
          Audit events and activity history will appear here.
        </p>
        <div className="mt-6 rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-400">
          No audit activity recorded yet.
        </div>
      </section>
    </RoleLayout>
  );
}