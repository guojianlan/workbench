import type { CreateTaskRequest } from "@workbench/shared";
import { desktopApi } from "./desktop-api";

export async function createTask(input: CreateTaskRequest) {
  return desktopApi.createTask(input);
}

export async function startClarification(taskId: string) {
  return desktopApi.startClarification(taskId);
}
