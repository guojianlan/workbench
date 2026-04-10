import type { PropsWithChildren } from "react";

export function WorkbenchShell({ children }: PropsWithChildren) {
  return (
    <main
      style={{
        minHeight: "100vh",
        padding: 24,
        background:
          "linear-gradient(135deg, rgb(245, 239, 228) 0%, rgb(251, 248, 242) 45%, rgb(237, 243, 247) 100%)",
        color: "#2b2b2b"
      }}
    >
      {children}
    </main>
  );
}
