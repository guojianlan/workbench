import { WorkflowOrchestrator } from "@workbench/orchestrator";

export interface DesktopServices {
  orchestrator: WorkflowOrchestrator;
}

export function initServices(): DesktopServices {
  return {
    orchestrator: new WorkflowOrchestrator()
  };
}
