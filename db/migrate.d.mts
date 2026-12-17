import type { DatabaseSync } from "node:sqlite";
export function dbPath(): string;
export function openDb(): DatabaseSync;
export function migrate(db: DatabaseSync): void;
