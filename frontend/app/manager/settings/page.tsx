import RoleLayout from "../../components/RoleLayout";
import WorkspaceSection from "../../components/WorkspaceSection";

export default function Page() {
  return (
    <RoleLayout role="Project Manager">
      <WorkspaceSection
        role="Project Manager"
        section="settings"
      />
    </RoleLayout>
  );
}
