"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parsePassageBlocks = parsePassageBlocks;
function parsePassageBlocks(content) {
  var lines = content.split(/\r?\n/);
  var blocks = [];
  var currentBlock = null;
  for (var _i = 0, lines_1 = lines; _i < lines_1.length; _i++) {
    var line = lines_1[_i];
    var trimmedLine = line.trim();
    var isLabel = /^[A-Z]$/.test(trimmedLine);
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
      currentBlock.content += "".concat(line, "\n");
    }
  }
  if (currentBlock) {
    currentBlock.content = currentBlock.content.trim();
    blocks.push(currentBlock);
  }
  return blocks;
}
