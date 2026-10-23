import type { PassageBlock } from "@/types/passage";

export function parsePassageBlocks(content: string): PassageBlock[] {
  const lines = content.split(/\r?\n/);

  const blocks: PassageBlock[] = [];

  let currentBlock: PassageBlock | null = null;

  for (const line of lines) {
    const trimmedLine = line.trim();

    const isLabel = /^[A-Z]$/.test(trimmedLine);

    if (isLabel) {
      if (currentBlock) {
        currentBlock.content = currentBlock.content.trim();
        blocks.push(currentBlock);
      }

      currentBlock = {
        id: crypto.randomUUID(),
        label: trimmedLine,
        content: "",
      };

      continue;
    }

    if (currentBlock) {
      currentBlock.content += `${line}\n`;
    }
  }

  if (currentBlock) {
    currentBlock.content = currentBlock.content.trim();
    blocks.push(currentBlock);
  }

  return blocks;
}
