export type ColumnDef = {
  id: string;
  name: string;
  hint: string;
};

export type TableDoc = {
  id: string;
  name: string;
  createdAt: number;
  columns: ColumnDef[];
};

export type RowStatus = "pending" | "done" | "error";

export type RowDoc = {
  id: string;
  tableId: string;
  createdAt: number;
  status: RowStatus;
  error?: string | undefined;
  values: Record<string, string>;
  photo?: Blob | undefined;
};