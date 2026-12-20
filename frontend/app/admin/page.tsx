
import RoleLayout from "../components/RoleLayout";

export default function AdminDashboard() {
  return (
    <RoleLayout role="Platform Administrator">
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Organizations", "24"],
          ["Registered Users", "320"],
          ["Active Projects", "86"],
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
