import { createDatabaseClient } from "@workbench/db";

export function initDb() {
  return createDatabaseClient();
}
