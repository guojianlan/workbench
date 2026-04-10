import type { WorkflowStage } from "@workbench/shared";

export const CLARIFICATION_STAGES: WorkflowStage[] = [
  "BusinessClarifying",
  "TechnicalClarifying"
];

export function isClarificationStage(stage: WorkflowStage): boolean {
  return CLARIFICATION_STAGES.includes(stage);
}
