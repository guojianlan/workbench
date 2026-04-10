import { saveClarificationAnswer, createTaskRecord } from "@workbench/db";
import type {
  ClarificationView,
  CreateTaskRequest,
  CreateTaskResponse,
  StartClarificationResponse,
  SubmitClarificationAnswerRequest,
  SubmitClarificationAnswerResponse
} from "@workbench/shared";
import { buildBusinessClarificationRound } from "../handlers/business-clarification.handler";

export class WorkflowOrchestrator {
  async createTask(input: CreateTaskRequest): Promise<CreateTaskResponse> {
    return createTaskRecord(input);
  }

  async startClarification(taskId: string): Promise<StartClarificationResponse> {
    const round = await buildBusinessClarificationRound(taskId);

    return {
      taskId,
      currentStage: "BusinessClarifying",
      questionCount: round.questions.length
    };
  }

  async getClarificationView(taskId: string): Promise<ClarificationView> {
    const round = await buildBusinessClarificationRound(taskId);

    return {
      taskId,
      currentStage: "BusinessClarifying",
      questionGroups: [
        {
          phase: "business",
          title: "业务澄清",
          questions: round.questions
        }
      ],
      completeness: {
        business: 0,
        technical: 0
      }
    };
  }

  async submitClarificationAnswer(
    taskId: string,
    input: SubmitClarificationAnswerRequest
  ): Promise<SubmitClarificationAnswerResponse> {
    return saveClarificationAnswer(taskId, input);
  }
}
