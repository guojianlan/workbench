import type { ClarificationQuestion } from "@workbench/shared";

export interface BusinessClarificationRound {
  questions: ClarificationQuestion[];
}

export async function generateBusinessClarificationRound(
  taskId: string
): Promise<BusinessClarificationRound> {
  return {
    questions: [
      {
        key: "business_goal",
        label: "业务目标",
        question: `任务 ${taskId} 期望解决的核心业务问题是什么？`,
        rationale: "先明确目标，后续才好判断范围和验收标准。",
        phase: "business"
      }
    ]
  };
}
