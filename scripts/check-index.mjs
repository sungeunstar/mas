import { readFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const match = html.match(/<script type="module">([\s\S]*)<\/script>/);

if (!match) {
  throw new Error("No module script found in index.html");
}

const scriptWithoutImports = match[1]
  .split("\n")
  .filter((line) => !line.trimStart().startsWith("import "))
  .join("\n");

new Function(scriptWithoutImports);
console.log("index module parse ok");
