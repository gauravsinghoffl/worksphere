import OrganizationForm from "../components/OrganizationForm";
import RoleLayout from "../components/RoleLayout";

export default function OwnerDashboard() {
  return (
    <RoleLayout role="Organization Owner">
        <div className="mt-8">
            <OrganizationForm />
        </div>
      <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["Team Members", "18"],
          ["Organization Projects", "12"],
          ["Pending Invitations", "4"],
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
