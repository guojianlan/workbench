import { ShellCard } from "@workbench/ui";
import { ClarificationChat } from "../../widgets/clarification-chat";
import { TaskStageSidebar } from "../../widgets/task-stage-sidebar";

export function TaskWorkbenchPage() {
  return (
    <ShellCard>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "240px 1fr",
          gap: 24
        }}
      >
        <TaskStageSidebar />
        <ClarificationChat />
      </div>
    </ShellCard>
  );
}
