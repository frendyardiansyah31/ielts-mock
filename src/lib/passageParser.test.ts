import { parsePassageBlocks } from "./passageParser";

const content = `
A
The history of libraries...

Libraries were originally created...

B
Libraries began to change...

C
Modern technology has changed libraries.
`;

const result = parsePassageBlocks(content);

console.log(result);
