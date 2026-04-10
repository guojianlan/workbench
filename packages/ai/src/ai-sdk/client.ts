export interface AiSdkClient {
  provider: "ai-sdk";
}

export function createAiSdkClient(): AiSdkClient {
  return {
    provider: "ai-sdk"
  };
}
