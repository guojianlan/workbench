import { app } from "electron";

export async function initApp(): Promise<void> {
  await app.whenReady();
}
