type Col = { key: string; name: string; hint: string };

const GATEWAY = "https://ai.gateway.lovable.dev/v1/responses";

export async function extractRowFromImage(
  imageDataUrl: string,
  columns: Col[],
): Promise<Record<string, string>> {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("LOVABLE_API_KEY não configurada");

  const properties: Record<string, unknown> = {};
  for (const col of columns) {
    properties[col.key] = {
      type: ["string", "null"],
      description: col.hint
        ? `Coluna "${col.name}". Instrução do usuário: ${col.hint}`
        : `Coluna "${col.name}"`,
    };
  }

  const instruction = [
    "Você extrai dados de uma foto para preencher UMA linha de planilha.",
    "Leia com atenção textos, etiquetas, rótulos e números visíveis na imagem.",
    "Preencha cada campo apenas com o que estiver realmente visível na foto.",
    "Se uma informação não estiver na foto, devolva null nesse campo.",
    "Não invente valores. Não acrescente explicações.",
    "Campos a preencher:",
    ...columns.map((c) => `- ${c.key}: ${c.name}${c.hint ? ` (${c.hint})` : ""}`),
  ].join("\n");

  const res = await fetch(GATEWAY, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": apiKey,
      "X-Lovable-AIG-SDK": "fetch",
    },
    body: JSON.stringify({
      model: "openai/gpt-5.6-sol",
      stream: true,
      store: false,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: instruction },
            { type: "input_image", image_url: imageDataUrl },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "linha_da_tabela",
          strict: true,
          schema: {
            type: "object",
            properties,
            required: columns.map((c) => c.key),
            additionalProperties: false,
          },
        },
      },
    }),
  });

  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => "");
    if (res.status === 429) throw new Error("Muitas solicitações. Aguarde alguns segundos e tente de novo.");
    if (res.status === 402) throw new Error("Os créditos de IA acabaram. Adicione créditos no seu workspace.");
    throw new Error(`Falha na leitura da imagem [${res.status}]: ${body.slice(0, 400)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let text = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";
    for (const part of parts) {
      for (const line of part.split("\n")) {
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;
        try {
          const event = JSON.parse(payload) as {
            type?: string;
            delta?: string;
            response?: { output_text?: string };
          };
          if (event.type === "response.output_text.delta" && typeof event.delta === "string") {
            text += event.delta;
          } else if (event.type === "response.completed" && event.response?.output_text) {
            if (!text) text = event.response.output_text;
          }
        } catch {
          // ignore malformed keep-alive chunks
        }
      }
    }
  }

  const trimmed = text.trim();
  if (!trimmed) throw new Error("A IA não conseguiu ler nada nesta foto. Tente uma foto mais nítida.");

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(trimmed) as Record<string, unknown>;
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Não foi possível interpretar a resposta da IA.");
    parsed = JSON.parse(match[0]) as Record<string, unknown>;
  }

  const values: Record<string, string> = {};
  for (const col of columns) {
    const raw = parsed[col.key];
    values[col.key] = raw === null || raw === undefined ? "" : String(raw);
  }
  return values;
}