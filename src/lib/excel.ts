import type { ColumnDef, RowDoc, TableDoc } from "./types";

export async function downloadXlsx(table: TableDoc, rows: RowDoc[]) {
  const XLSX = await import("xlsx");
  const header = table.columns.map((c: ColumnDef) => c.name);
  const body = rows.map((row) => table.columns.map((c) => row.values[c.id] ?? ""));
  const sheet = XLSX.utils.aoa_to_sheet([header, ...body]);
  sheet["!cols"] = table.columns.map((c) => ({
    wch: Math.max(
      12,
      Math.min(40, Math.max(c.name.length + 2, ...rows.map((r) => (r.values[c.id] ?? "").length + 2))),
    ),
  }));
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Dados");
  const safeName = table.name.replace(/[^\p{L}\p{N}\-_ ]/gu, "").trim() || "tabela";
  XLSX.writeFile(book, `${safeName}.xlsx`);
}