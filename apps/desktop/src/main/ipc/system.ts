import { ipcMain } from "electron";

export function registerSystemIpcHandlers(): void {
  ipcMain.handle("system:health", async () => {
    return {
      status: "ok"
    };
  });
}
