import { BrowserWindow } from "electron";

function resolvePreloadPath(): string {
  // The bundling pipeline will replace this placeholder with the built preload path.
  return "";
}

export function createMainWindow(): BrowserWindow {
  return new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1200,
    minHeight: 800,
    show: true,
    webPreferences: {
      contextIsolation: true,
      preload: resolvePreloadPath()
    }
  });
}
