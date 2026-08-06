import { openDB, type IDBPDatabase } from "idb";
import type { ColumnDef, RowDoc, TableDoc } from "./types";

const DB_NAME = "foto-tabela";
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("tables")) {
          db.createObjectStore("tables", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("rows")) {
          const rows = db.createObjectStore("rows", { keyPath: "id" });
          rows.createIndex("tableId", "tableId");
        }
      },
    });
  }
  return dbPromise;
}

export function newId() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export async function listTables(): Promise<TableDoc[]> {
  const db = await getDB();
  const all = (await db.getAll("tables")) as TableDoc[];
  return all.sort((a, b) => b.createdAt - a.createdAt);
}

export async function getTable(id: string): Promise<TableDoc | undefined> {
  const db = await getDB();
  return (await db.get("tables", id)) as TableDoc | undefined;
}

export async function saveTable(table: TableDoc) {
  const db = await getDB();
  await db.put("tables", table);
  return table;
}

export async function createTable(name: string, columns: ColumnDef[]) {
  return saveTable({ id: newId(), name, createdAt: Date.now(), columns });
}

export async function deleteTable(id: string) {
  const db = await getDB();
  const rows = (await db.getAllFromIndex("rows", "tableId", id)) as RowDoc[];
  const tx = db.transaction(["tables", "rows"], "readwrite");
  await Promise.all([
    tx.objectStore("tables").delete(id),
    ...rows.map((r) => tx.objectStore("rows").delete(r.id)),
  ]);
  await tx.done;
}

export async function listRows(tableId: string): Promise<RowDoc[]> {
  const db = await getDB();
  const rows = (await db.getAllFromIndex("rows", "tableId", tableId)) as RowDoc[];
  return rows.sort((a, b) => a.createdAt - b.createdAt);
}

export async function countRows(tableId: string) {
  return (await listRows(tableId)).length;
}

export async function saveRow(row: RowDoc) {
  const db = await getDB();
  await db.put("rows", row);
  return row;
}

export async function deleteRow(id: string) {
  const db = await getDB();
  await db.delete("rows", id);
}