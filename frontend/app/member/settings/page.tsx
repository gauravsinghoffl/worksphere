import RoleLayout from "../../components/RoleLayout";
import WorkspaceSection from "../../components/WorkspaceSection";

export default function Page() {
  return (
    <RoleLayout role="Team Member">
      <WorkspaceSection
        role="Team Member"
        section="settings"
      />
    </RoleLayout>
  );
}
