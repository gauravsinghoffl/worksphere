import OrganizationForm from "../components/OrganizationForm";
import RoleLayout from "../components/RoleLayout";

export default function OwnerDashboard() {
  const stats = [
    ["Team Members", "18"],
    ["Organization Projects", "12"],
    ["Pending Invitations", "4"],
  ];

  return (
    <RoleLayout role="Organization Owner">
      <div className="flex flex-col gap-8">
        <section className="w-full rounded-2xl bg-white p-6 shadow-sm">
          <OrganizationForm />
        </section>

        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {stats.map(([title, value]) => (
            <article
              key={title}
              className="min-w-0 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <p className="text-sm font-medium text-slate-500">{title}</p>
              <h3 className="mt-3 text-3xl font-bold text-slate-900">
                {value}
              </h3>
            </article>
          ))}
        </section>
      </div>
    </RoleLayout>
  );
}
