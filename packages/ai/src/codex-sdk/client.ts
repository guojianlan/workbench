export interface CodexSdkClient {
  provider: "codex-sdk";
}

export function createCodexSdkClient(): CodexSdkClient {
  return {
    provider: "codex-sdk"
  };
}
