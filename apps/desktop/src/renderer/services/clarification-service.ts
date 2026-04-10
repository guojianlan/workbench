import type { SubmitClarificationAnswerRequest } from "@workbench/shared";
import { desktopApi } from "./desktop-api";

export async function getClarificationView(taskId: string) {
  return desktopApi.getClarificationView(taskId);
}

export async function submitClarificationAnswer(
  taskId: string,
  input: SubmitClarificationAnswerRequest
) {
  return desktopApi.submitClarificationAnswer(taskId, input);
}
