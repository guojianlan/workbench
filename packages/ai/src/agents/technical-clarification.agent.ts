import type { ClarificationQuestion } from "@workbench/shared";

export interface TechnicalClarificationRound {
  questions: ClarificationQuestion[];
}

export async function generateTechnicalClarificationRound(
  taskId: string
): Promise<TechnicalClarificationRound> {
  return {
    questions: [
      {
        key: "technical_constraints",
        label: "技术约束",
        question: `任务 ${taskId} 当前涉及哪些必须遵守的技术约束或已有系统边界？`,
        rationale: "技术澄清阶段需要把已有工程约束提前锁定。",
        phase: "technical"
      }
    ]
  };
}
