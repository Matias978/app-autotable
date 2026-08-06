import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const InputSchema = z.object({
  imageDataUrl: z.string().min(32),
  columns: z
    .array(
      z.object({
        key: z.string().min(1),
        name: z.string().min(1),
        hint: z.string().default(""),
      }),
    )
    .min(1)
    .max(30),
});

export const extractRow = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => InputSchema.parse(input))
  .handler(async ({ data }) => {
    const { extractRowFromImage } = await import("./extract.server");
    const values = await extractRowFromImage(data.imageDataUrl, data.columns);
    return { values };
  });