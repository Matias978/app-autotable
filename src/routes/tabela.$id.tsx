import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  Download,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { extractRow } from "@/lib/extract.functions";
import { deleteRow, getTable, listRows, newId, saveRow, saveTable } from "@/lib/db";
import { dataUrlToBlob, fileToResizedDataUrl } from "@/lib/image";
import { downloadXlsx } from "@/lib/excel";
import type { RowDoc, TableDoc } from "@/lib/types";

export const Route = createFileRoute("/tabela/$id")({
  head: () => ({
    meta: [
      { title: "Editar tabela — Foto para Tabela" },
      {
        name: "description",
        content:
          "Ajuste as colunas, adicione fotos e revise as linhas extraídas antes de exportar para Excel.",
      },
      { property: "og:title", content: "Editar tabela — Foto para Tabela" },
      {
        property: "og:description",
        content: "Adicione fotos, revise as linhas extraídas e baixe a planilha em .xlsx.",
      },
    ],
  }),
  component: TablePage,
});

function TablePage() {
  const { id } = useParams({ from: "/tabela/$id" });
  const runExtract = useServerFn(extractRow);
  const [table, setTable] = useState<TableDoc | null>(null);
  const [rows, setRows] = useState<RowDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(0);
  const [previews, setPreviews] = useState<Record<string, string>>({});
  const cameraRef = useRef<HTMLInputElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void (async () => {
      const t = await getTable(id);
      setTable(t ?? null);
      setRows(await listRows(id));
      setLoading(false);
    })();
  }, [id]);

  useEffect(() => {
    const urls: Record<string, string> = {};
    for (const row of rows) {
      if (row.photo) urls[row.id] = URL.createObjectURL(row.photo);
    }
    setPreviews(urls);
    return () => Object.values(urls).forEach((u) => URL.revokeObjectURL(u));
  }, [rows]);

  const persistTable = useCallback(async (next: TableDoc) => {
    setTable(next);
    await saveTable(next);
  }, []);

  async function processRow(row: RowDoc, currentTable: TableDoc, dataUrl: string) {
    setBusy((n) => n + 1);
    try {
      const result = await runExtract({
        data: {
          imageDataUrl: dataUrl,
          columns: currentTable.columns.map((c) => ({ key: c.id, name: c.name, hint: c.hint })),
        },
      });
      const done: RowDoc = { ...row, status: "done", values: result.values, error: undefined };
      await saveRow(done);
      setRows((prev) => prev.map((r) => (r.id === done.id ? done : r)));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Falha na leitura da foto";
      const failed: RowDoc = { ...row, status: "error", error: message };
      await saveRow(failed);
      setRows((prev) => prev.map((r) => (r.id === failed.id ? failed : r)));
      toast.error(message);
    } finally {
      setBusy((n) => n - 1);
    }
  }

  async function handleFiles(files: FileList | null) {
    if (!files || !table) return;
    if (table.columns.length === 0) {
      toast.error("Adicione ao menos uma coluna antes de enviar fotos");
      return;
    }
    for (const file of Array.from(files)) {
      try {
        const dataUrl = await fileToResizedDataUrl(file);
        const photo = await dataUrlToBlob(dataUrl);
        const row: RowDoc = {
          id: newId(),
          tableId: table.id,
          createdAt: Date.now(),
          status: "pending",
          values: {},
          photo,
        };
        await saveRow(row);
        setRows((prev) => [...prev, row]);
        void processRow(row, table, dataUrl);
      } catch {
        toast.error(`Não foi possível ler o arquivo ${file.name}`);
      }
    }
  }

  async function retryRow(row: RowDoc) {
    if (!table || !row.photo) return;
    const pending: RowDoc = { ...row, status: "pending", error: undefined };
    await saveRow(pending);
    setRows((prev) => prev.map((r) => (r.id === pending.id ? pending : r)));
    const dataUrl = await blobToDataUrl(row.photo);
    void processRow(pending, table, dataUrl);
  }

  async function updateCell(row: RowDoc, columnId: string, value: string) {
    const next: RowDoc = { ...row, values: { ...row.values, [columnId]: value } };
    setRows((prev) => prev.map((r) => (r.id === next.id ? next : r)));
    await saveRow(next);
  }

  async function removeRow(rowId: string) {
    await deleteRow(rowId);
    setRows((prev) => prev.filter((r) => r.id !== rowId));
  }

  if (loading) {
    return <div className="p-8 text-sm text-muted-foreground">Carregando…</div>;
  }

  if (!table) {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <h1 className="font-display text-xl font-semibold">Tabela não encontrada</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Ela pode ter sido excluída ou criada em outro dispositivo.
        </p>
        <Button asChild className="mt-5">
          <Link to="/">Voltar ao início</Link>
        </Button>
      </div>
    );
  }

  const doneRows = rows.filter((r) => r.status === "done");

  return (
    <main className="min-h-screen bg-background pb-28">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-4">
          <Button asChild variant="ghost" size="icon" aria-label="Voltar">
            <Link to="/">
              <ArrowLeft className="size-4" />
            </Link>
          </Button>
          <Input
            value={table.name}
            aria-label="Nome da tabela"
            className="h-9 max-w-xs border-transparent bg-transparent px-1 font-display text-lg font-semibold shadow-none focus-visible:border-input"
            onChange={(e) => void persistTable({ ...table, name: e.target.value })}
          />
          <span className="ml-auto text-sm text-muted-foreground">
            {rows.length} linha{rows.length === 1 ? "" : "s"}
          </span>
          <Button
            variant="outline"
            disabled={doneRows.length === 0}
            onClick={() => void downloadXlsx(table, rows)}
          >
            <Download className="size-4" /> Excel
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-5xl space-y-8 px-5 py-6">
        <section className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display font-semibold">Colunas</h2>
              <p className="text-sm text-muted-foreground">
                A dica orienta a IA sobre o que buscar na foto para cada coluna.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                void persistTable({
                  ...table,
                  columns: [...table.columns, { id: newId(), name: "Nova coluna", hint: "" }],
                })
              }
            >
              <Plus className="size-4" /> Coluna
            </Button>
          </div>

          <div className="mt-4 space-y-3">
            {table.columns.map((col) => (
              <div key={col.id} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_auto]">
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Nome</Label>
                  <Input
                    value={col.name}
                    onChange={(e) =>
                      void persistTable({
                        ...table,
                        columns: table.columns.map((c) =>
                          c.id === col.id ? { ...c, name: e.target.value } : c,
                        ),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Dica de leitura (opcional)</Label>
                  <Input
                    value={col.hint}
                    placeholder="Ex.: número embaixo do código de barras"
                    onChange={(e) =>
                      void persistTable({
                        ...table,
                        columns: table.columns.map((c) =>
                          c.id === col.id ? { ...c, hint: e.target.value } : c,
                        ),
                      })
                    }
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remover coluna ${col.name}`}
                    onClick={() =>
                      void persistTable({
                        ...table,
                        columns: table.columns.filter((c) => c.id !== col.id),
                      })
                    }
                  >
                    <X className="size-4 text-muted-foreground" />
                  </Button>
                </div>
              </div>
            ))}
            {table.columns.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma coluna. Adicione a primeira.</p>
            )}
          </div>
        </section>

        <section>
          <h2 className="font-display font-semibold">Dados extraídos</h2>
          <p className="mb-3 text-sm text-muted-foreground">
            Toque em qualquer célula para corrigir o que a IA leu.
          </p>

          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
              <Camera className="mx-auto size-8 text-muted-foreground" />
              <p className="mt-3 font-medium">Nenhuma foto ainda</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Cada foto que você enviar se torna uma linha da tabela.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/60">
                    <th className="w-16 p-2 text-left font-medium text-muted-foreground">Foto</th>
                    {table.columns.map((col) => (
                      <th key={col.id} className="min-w-40 p-2 text-left font-medium">
                        {col.name}
                      </th>
                    ))}
                    <th className="w-12 p-2" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-border last:border-0">
                      <td className="p-2 align-middle">
                        {previews[row.id] ? (
                          <a href={previews[row.id]} target="_blank" rel="noreferrer">
                            <img
                              src={previews[row.id]}
                              alt="Foto de origem da linha"
                              className="size-12 rounded-md object-cover"
                            />
                          </a>
                        ) : (
                          <div className="size-12 rounded-md bg-muted" />
                        )}
                      </td>
                      {table.columns.map((col) => (
                        <td key={col.id} className="p-1 align-middle">
                          {row.status === "pending" ? (
                            <span className="flex items-center gap-2 px-2 text-muted-foreground">
                              <Loader2 className="size-3.5 animate-spin" /> lendo…
                            </span>
                          ) : (
                            <Input
                              value={row.values[col.id] ?? ""}
                              aria-label={`${col.name} da linha`}
                              className="h-9 border-transparent bg-transparent shadow-none focus-visible:border-input"
                              onChange={(e) => void updateCell(row, col.id, e.target.value)}
                            />
                          )}
                        </td>
                      ))}
                      <td className="p-1 text-right">
                        <div className="flex justify-end">
                          {row.status === "error" && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Tentar de novo"
                              title={row.error}
                              onClick={() => void retryRow(row)}
                            >
                              <RefreshCw className="size-4 text-destructive" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Excluir linha"
                            onClick={() => void removeRow(row.id)}
                          >
                            <Trash2 className="size-4 text-muted-foreground" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-3">
          <Button className="flex-1" onClick={() => cameraRef.current?.click()}>
            <Camera className="size-4" /> Tirar foto
          </Button>
          <Button variant="outline" className="flex-1" onClick={() => fileRef.current?.click()}>
            <ImagePlus className="size-4" /> Enviar imagens
          </Button>
          {busy > 0 && (
            <span className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> {busy}
            </span>
          )}
        </div>
      </div>

      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </main>
  );
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Falha ao ler a foto salva"));
    reader.readAsDataURL(blob);
  });
}