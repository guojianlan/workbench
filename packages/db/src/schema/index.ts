export const schemaModules = [
  "workspace",
  "project",
  "workflow",
  "clarification",
  "artifact",
  "approval",
  "evidence",
  "audit"
] as const;

export type SchemaModuleName = (typeof schemaModules)[number];
