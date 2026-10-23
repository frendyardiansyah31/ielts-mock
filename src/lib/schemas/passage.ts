import { z } from "zod";

export const PassageBlockSchema = z.object({
  id: z.string().min(1, "Block ID is required"),
  label: z.string().min(1, "Block label is required"),
  content: z.string().min(1, "Block content is required"),
});

export const PassageBlocksSchema = z.array(PassageBlockSchema);

export type PassageBlock = z.infer<typeof PassageBlockSchema>;
