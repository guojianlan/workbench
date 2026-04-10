import type { WorkflowStage } from "../constants/workflow-stage";

export type ClarificationPhase = "business" | "technical";

export interface ClarificationQuestion {
  key: string;
  label: string;
  question: string;
  rationale: string;
  phase: ClarificationPhase;
}

export interface ClarificationQuestionGroup {
  phase: ClarificationPhase;
  title: string;
  questions: ClarificationQuestion[];
}

export interface ClarificationView {
  taskId: string;
  currentStage: WorkflowStage;
  questionGroups: ClarificationQuestionGroup[];
  completeness: {
    business: number;
    technical: number;
  };
}

export interface StartClarificationResponse {
  taskId: string;
  currentStage: WorkflowStage;
  questionCount: number;
}

export interface SubmitClarificationAnswerRequest {
  answers: Record<string, string>;
}

export interface SubmitClarificationAnswerResponse {
  taskId: string;
  accepted: boolean;
  nextAction: "pending_workflow_step" | "wait_for_user";
}
