import { initApp } from "./bootstrap/init-app";
import { initDb } from "./bootstrap/init-db";
import { initIpc } from "./bootstrap/init-ipc";
import { initServices } from "./bootstrap/init-services";
import { createMainWindow } from "./windows/main-window";

export async function bootstrapDesktopApp(): Promise<void> {
  await initApp();
  initDb();
  const services = initServices();
  initIpc(services);
  createMainWindow();
}
