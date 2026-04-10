import type {
  SubmitClarificationAnswerRequest,
  SubmitClarificationAnswerResponse
} from "@workbench/shared";

export async function saveClarificationAnswer(
  taskId: string,
  input: SubmitClarificationAnswerRequest
): Promise<SubmitClarificationAnswerResponse> {
  return {
    taskId,
    accepted: Object.keys(input.answers).length > 0,
    nextAction: "pending_workflow_step"
  };
}
