import type {
  ClarificationView,
  StartClarificationResponse,
  SubmitClarificationAnswerRequest,
  SubmitClarificationAnswerResponse
} from "../contracts/clarification.contract";
import type { CreateTaskRequest, CreateTaskResponse } from "../contracts/task.contract";

export interface WorkbenchDesktopApi {
  createTask(input: CreateTaskRequest): Promise<CreateTaskResponse>;
  startClarification(taskId: string): Promise<StartClarificationResponse>;
  getClarificationView(taskId: string): Promise<ClarificationView>;
  submitClarificationAnswer(
    taskId: string,
    input: SubmitClarificationAnswerRequest
  ): Promise<SubmitClarificationAnswerResponse>;
}
