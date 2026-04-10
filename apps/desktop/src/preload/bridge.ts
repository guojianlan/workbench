import { ipcRenderer } from "electron";
import type { WorkbenchDesktopApi } from "@workbench/shared";

export const desktopBridge: WorkbenchDesktopApi = {
  async createTask(input) {
    return ipcRenderer.invoke("task:create", input);
  },
  async startClarification(taskId) {
    return ipcRenderer.invoke("task:start-clarification", taskId);
  },
  async getClarificationView(taskId) {
    return ipcRenderer.invoke("clarification:get-view", taskId);
  },
  async submitClarificationAnswer(taskId, input) {
    return ipcRenderer.invoke("clarification:submit-answer", taskId, input);
  }
};
