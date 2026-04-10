import { ipcMain } from "electron";

export function registerApprovalIpcHandlers(): void {
  ipcMain.handle("approval:list", async () => {
    return [];
  });
}
