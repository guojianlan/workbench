import type { DesktopServices } from "./init-services";
import { registerApprovalIpcHandlers } from "../ipc/approval";
import { registerArtifactIpcHandlers } from "../ipc/artifact";
import { registerClarificationIpcHandlers } from "../ipc/clarification";
import { registerSystemIpcHandlers } from "../ipc/system";
import { registerTaskIpcHandlers } from "../ipc/task";

export function initIpc(services: DesktopServices): void {
  registerTaskIpcHandlers(services);
  registerClarificationIpcHandlers(services);
  registerArtifactIpcHandlers();
  registerApprovalIpcHandlers();
  registerSystemIpcHandlers();
}
