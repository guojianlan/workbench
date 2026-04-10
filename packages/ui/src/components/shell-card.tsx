import type { PropsWithChildren } from "react";

export function ShellCard({ children }: PropsWithChildren) {
  return (
    <section
      style={{
        border: "1px solid #d9d4c7",
        borderRadius: 16,
        padding: 16,
        background: "#fffaf0",
        boxShadow: "0 10px 30px rgba(0, 0, 0, 0.06)"
      }}
    >
      {children}
    </section>
  );
}
