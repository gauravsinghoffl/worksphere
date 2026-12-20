import RoleLayout from "../../components/RoleLayout";
import WorkspaceSection from "../../components/WorkspaceSection";

export default function Page() {
  return (
    <RoleLayout role="Platform Administrator">
      <WorkspaceSection
        role="Platform Administrator"
        section="settings"
      />
    </RoleLayout>
  );
}
