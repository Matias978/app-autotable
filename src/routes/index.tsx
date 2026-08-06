import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Camera, FileSpreadsheet, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createTable, deleteTable, listRows, listTables, newId } from "@/lib/db";
import type { TableDoc } from "@/lib/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Foto para Tabela — extraia dados de fotos para Excel" },
      {
        name: "description",
        content:
          "Defina as colunas da sua planilha, fotografe os objetos e a IA preenche cada linha. Exporte em .xlsx com um clique.",
      },
      { property: "og:title", content: "Foto para Tabela — extraia dados de fotos para Excel" },
      {
        property: "og:description",
        content: "Crie o esquema, tire a foto, receba a linha preenchida. Exportação direta para Excel.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const [tables, setTables] = useState<TableDoc[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [columns, setColumns] = useState<string[]>(["", "", ""]);

  async function refresh() {
    const list = await listTables();
    setTables(list);
    const entries = await Promise.all(
      list.map(async (t) => [t.id, (await listRows(t.id)).length] as const),
    );
    setCounts(Object.fromEntries(entries));
    setLoading(false);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleCreate() {
    const cols = columns.map((c) => c.trim()).filter(Boolean);
    if (!name.trim()) {
      toast.error("Dê um nome para a tabela");
      return;
    }
    if (cols.length === 0) {
      toast.error("Adicione pelo menos uma coluna");
      return;
    }
    const table = await createTable(
      name.trim(),
      cols.map((c) => ({ id: newId(), name: c, hint: "" })),
    );
    setOpen(false);
    setName("");
    setColumns(["", "", ""]);
    await refresh();
    toast.success("Tabela criada");
    window.location.href = `/tabela/${table.id}`;
  }

  async function handleDelete(id: string, tableName: string) {
    if (!window.confirm(`Excluir a tabela "${tableName}" e todas as fotos dela?`)) return;
    await deleteTable(id);
    await refresh();
    toast.success("Tabela excluída");
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-5 py-6">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Camera className="size-5" />
          </span>
          <div>
            <h1 className="font-display text-xl leading-tight font-semibold tracking-tight">
              Foto para Tabela
            </h1>
            <p className="text-sm text-muted-foreground">
              Você define as colunas, a foto preenche a linha.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-8">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Minhas tabelas</h2>
          <Button onClick={() => setOpen(true)}>
            <Plus className="size-4" /> Nova tabela
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : tables.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center">
            <FileSpreadsheet className="mx-auto size-8 text-muted-foreground" />
            <p className="mt-3 font-medium">Nenhuma tabela ainda</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Crie sua primeira tabela definindo as colunas que você quer preencher a partir das fotos.
            </p>
            <Button className="mt-5" onClick={() => setOpen(true)}>
              <Plus className="size-4" /> Criar tabela
            </Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {tables.map((table) => (
              <li
                key={table.id}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <Link to="/tabela/$id" params={{ id: table.id }} className="min-w-0 flex-1">
                  <p className="truncate font-medium">{table.name}</p>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {table.columns.length} coluna{table.columns.length === 1 ? "" : "s"} ·{" "}
                    {counts[table.id] ?? 0} linha{(counts[table.id] ?? 0) === 1 ? "" : "s"} ·{" "}
                    {table.columns.map((c) => c.name).join(", ")}
                  </p>
                </Link>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Excluir ${table.name}`}
                  onClick={() => void handleDelete(table.id, table.name)}
                >
                  <Trash2 className="size-4 text-muted-foreground" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display">Nova tabela</DialogTitle>
            <DialogDescription>
              Dê um nome e liste as colunas. Você pode ajustar tudo depois.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="table-name">Nome da tabela</Label>
              <Input
                id="table-name"
                value={name}
                placeholder="Ex.: Inventário do estoque"
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Colunas</Label>
              {columns.map((col, i) => (
                <Input
                  key={i}
                  value={col}
                  placeholder={["Ex.: Código", "Ex.: Descrição", "Ex.: Validade"][i] ?? "Nome da coluna"}
                  onChange={(e) =>
                    setColumns((prev) => prev.map((c, idx) => (idx === i ? e.target.value : c)))
                  }
                />
              ))}
              <Button variant="outline" size="sm" onClick={() => setColumns((p) => [...p, ""])}>
                <Plus className="size-4" /> Adicionar coluna
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void handleCreate()}>Criar tabela</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}