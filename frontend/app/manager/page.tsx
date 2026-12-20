
import RoleLayout from "../components/RoleLayout";

export default function ManagerDashboard() {
  return (
    <RoleLayout role="Project Manager">
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Managed Projects", "8"],
          ["Active Tasks", "32"],
          ["Overdue Tasks", "5"],
        ].map(([title, value]) => (
          <div key={title} className="rounded-xl bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">{title}</p>
            <h3 className="mt-3 text-3xl font-bold">{value}</h3>
          </div>
        ))}
      </section>
    </RoleLayout>
  );
}
