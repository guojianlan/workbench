export const WORKFLOW_STAGES = [
  "Draft",
  "BusinessClarifying",
  "RequirementDrafting",
  "TechnicalClarifying",
  "ReadyForRequirementConfirmation"
] as const;

export type WorkflowStage = (typeof WORKFLOW_STAGES)[number];
