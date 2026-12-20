import RoleLayout from "../../components/RoleLayout";
import WorkspaceSection from "../../components/WorkspaceSection";

export default function Page() {
  return (
    <RoleLayout role="Auditor">
      <WorkspaceSection
        role="Auditor"
        section="projects"
      />
    </RoleLayout>
  );
}
