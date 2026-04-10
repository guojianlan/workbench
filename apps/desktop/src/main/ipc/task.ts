import { ipcMain } from "electron";
import type { DesktopServices } from "../bootstrap/init-services";

export function registerTaskIpcHandlers(services: DesktopServices): void {
  ipcMain.handle("task:create", async (_event, input) => {
    return services.orchestrator.createTask(input);
  });

  ipcMain.handle("task:start-clarification", async (_event, taskId: string) => {
    return services.orchestrator.startClarification(taskId);
  });
}
