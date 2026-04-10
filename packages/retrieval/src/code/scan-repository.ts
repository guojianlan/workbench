export interface RepositoryScanResult {
  modules: string[];
}

export async function scanRepository(): Promise<RepositoryScanResult> {
  return {
    modules: []
  };
}
