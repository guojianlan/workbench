import type { WorkbenchDesktopApi } from "@workbench/shared";

declare global {
  interface Window {
    workbench: WorkbenchDesktopApi;
  }
}

export {};
