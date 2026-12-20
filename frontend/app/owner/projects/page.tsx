import RoleLayout from "../../components/RoleLayout";
import WorkspaceSection from "../../components/WorkspaceSection";

export default function Page() {
  return (
    <RoleLayout role="Organization Owner">
      <WorkspaceSection
        role="Organization Owner"
        section="projects"
      />
    </RoleLayout>
  );
}
