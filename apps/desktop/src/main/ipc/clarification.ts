import { ipcMain } from "electron";
import type { DesktopServices } from "../bootstrap/init-services";

export function registerClarificationIpcHandlers(services: DesktopServices): void {
  ipcMain.handle("clarification:get-view", async (_event, taskId: string) => {
    return services.orchestrator.getClarificationView(taskId);
  });

  ipcMain.handle("clarification:submit-answer", async (_event, taskId: string, input) => {
    return services.orchestrator.submitClarificationAnswer(taskId, input);
  });
}
