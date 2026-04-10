import type { WorkbenchDesktopApi } from "@workbench/shared";

function createMissingBridge(): WorkbenchDesktopApi {
  const missing = async () => {
    throw new Error("`window.workbench` is not available. Check preload wiring.");
  };

  return {
    createTask: missing,
    startClarification: missing,
    getClarificationView: missing,
    submitClarificationAnswer: missing
  };
}

export const desktopApi: WorkbenchDesktopApi =
  typeof window !== "undefined" && window.workbench ? window.workbench : createMissingBridge();
