export interface DatabaseClient {
  driver: "sqlite";
  databasePath: string;
}

export function createDatabaseClient(databasePath = "var/data/workbench.db"): DatabaseClient {
  return {
    driver: "sqlite",
    databasePath
  };
}
