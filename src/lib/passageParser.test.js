"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
var passageParser_1 = require("./passageParser");
var content =
  "\nA\nThe history of libraries...\n\nLibraries were originally created...\n\nB\nLibraries began to change...\n\nC\nModern technology has changed libraries.\n";
var result = (0, passageParser_1.parsePassageBlocks)(content);
console.log(result);
