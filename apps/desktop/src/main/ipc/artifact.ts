import { ipcMain } from "electron";

export function registerArtifactIpcHandlers(): void {
  ipcMain.handle("artifact:list", async () => {
    return [];
  });
}
