import type { WorkflowStage } from "../constants/workflow-stage";

export interface CreateTaskRequest {
  title: string;
  summary?: string;
}

export interface TaskSnapshot {
  taskId: string;
  title: string;
  currentStage: WorkflowStage;
}

export interface CreateTaskResponse extends TaskSnapshot {}
