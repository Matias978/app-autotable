# Foto para Tabela — app de extração de dados de imagens

Um app simples onde você define as colunas da sua tabela, tira/envia fotos dos objetos, e a IA lê a imagem e preenche uma linha por foto. No final, você baixa a planilha em .xlsx.

## Como vai funcionar

1. **Criar tabela**: você dá um nome e adiciona as colunas (ex.: "Código", "Descrição", "Validade", "Preço"). Cada coluna pode ter uma dica opcional ("onde encontrar / o que pegar") que orienta a leitura.
2. **Adicionar foto**: botão de câmera (no celular abre a câmera direto) ou upload de arquivo. Pode enviar várias fotos de uma vez.
3. **Extração**: cada foto é enviada à IA junto com o esquema das colunas e suas dicas. A resposta preenche uma nova linha da tabela. Status por foto: processando / pronto / erro (com botão de tentar de novo).
4. **Revisar e corrigir**: a tabela aparece em grade editável — qualquer célula pode ser corrigida à mão. Miniatura da foto em cada linha para conferência. Linhas podem ser excluídas.
5. **Exportar**: botão "Baixar Excel (.xlsx)" gera a planilha com os cabeçalhos das colunas e as linhas extraídas.

Os dados ficam salvos no próprio navegador (sem login). Você pode manter várias tabelas e voltar nelas depois; as fotos ficam guardadas junto para conferência.

## Telas

- `/` — lista das suas tabelas + botão "Nova tabela".
- `/tabela/$id` — editor: colunas no topo, área de captura de fotos, grade de dados, botão de exportar.

## Detalhes técnicos

- **Extração**: server function do TanStack Start chamando o Lovable AI Gateway com `openai/gpt-5.6-sol`, imagem enviada como bloco `image_url` (data URL) e saída estruturada montada dinamicamente a partir das colunas definidas pelo usuário. Uma chamada por foto, com tratamento explícito de erro 429 (limite) e 402 (créditos) exibido na interface.
- **Armazenamento local**: IndexedDB (tabelas, colunas, linhas e blobs das fotos), que suporta imagens sem os limites do localStorage. Fotos redimensionadas no navegador antes do envio para reduzir custo e tempo.
- **Excel**: geração no cliente com a biblioteca `xlsx`, download direto.
- **Interface**: React + Tailwind com shadcn/ui, pensada primeiro para celular (foto na hora) e funcionando bem no desktop. Visual claro e enxuto, foco na grade de dados.
