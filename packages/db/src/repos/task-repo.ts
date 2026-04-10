import type { CreateTaskRequest, CreateTaskResponse } from "@workbench/shared";

export async function createTaskRecord(input: CreateTaskRequest): Promise<CreateTaskResponse> {
  return {
    taskId: `task_${Date.now()}`,
    title: input.title,
    currentStage: "Draft"
  };
}
