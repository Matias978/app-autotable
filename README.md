# 📸➡️📊 AutoTable — Da foto para a planilha

**Transforme fotos de formulários, etiquetas e registros em tabelas do Excel, usando IA (OCR + transcrição inteligente).**

🔗 **App online:** https://autotable.lovable.app

---

## 💡 O problema

Em laboratórios, indústrias e escritórios, muita informação ainda nasce no papel: formulários, etiquetas, fichas e anotações.
Passar esses dados para uma planilha é lento, repetitivo e sujeito a erros de digitação.

## ✅ A solução

O AutoTable deixa **você definir a estrutura** e a **IA faz a transcrição**:

1. **Monte o cabeçalho** da sua tabela (os nomes das colunas que você quer preencher)
2. **Tire uma foto** ou envie a imagem do documento
3. A IA **lê a imagem (OCR)**, identifica as informações pedidas e **preenche cada coluna**
4. **Revise** os dados na tela e **exporte para Excel (.xlsx)**

Você orienta quais informações pegar e onde colocar. Simples e funcional.

## ✨ Funcionalidades

- 🧩 Tabelas com colunas personalizadas
- 🤖 Extração de dados de imagens com IA (OCR + interpretação do conteúdo)
- ✏️ Revisão e edição dos dados antes de exportar
- 📥 Exportação para Excel
- 📱 Funciona no navegador do computador e do celular

## 🛠️ Tecnologias

- **TypeScript** + **React** (TanStack Router / TanStack Start)
- **Vite** e **Tailwind CSS**, com componentes **shadcn/ui**
- **IA multimodal** para leitura e transcrição das imagens
- Geração de planilhas **.xlsx** no próprio app

## 🚀 Rodando localmente

```sh
git clone https://github.com/Matias978/app-autotable.git
cd app-autotable
npm install
npm run dev
```

> A extração por IA precisa da variável de ambiente `LOVABLE_API_KEY`.

---

Desenvolvido por **Matheus Matias** · [LinkedIn](https://www.linkedin.com/in/matheusmatiass)
