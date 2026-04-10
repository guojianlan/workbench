import type { PropsWithChildren } from "react";
import { WorkbenchShell } from "@workbench/ui";

export function AppLayout({ children }: PropsWithChildren) {
  return <WorkbenchShell>{children}</WorkbenchShell>;
}
