export const CLARIFICATION_PHASES = ["business", "technical"] as const;

export type ClarificationPhase = (typeof CLARIFICATION_PHASES)[number];
