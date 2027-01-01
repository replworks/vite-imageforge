import { parse, type ParserPlugin } from "@babel/parser";
import { parseDsl } from "./dsl-parser.js";

export const RUNTIME_ID = "@replworks/vite-imageforge/runtime";

const CLASS_HELPERS = new Set(["cn", "clsx", "twMerge"]);

interface SyntaxNode {
  type: string;
  start: number;
  end: number;
  [key: string]: unknown;
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

function isNode(value: unknown): value is SyntaxNode {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { type?: unknown }).type === "string"
  );
}

function visit(node: SyntaxNode, callback: (node: SyntaxNode) => void): void {
  callback(node);
  for (const value of Object.values(node)) {
    for (const child of Array.isArray(value) ? value : [value]) {
      if (isNode(child)) {
        visit(child, callback);
      }
    }
  }
}

function findAttribute(
  element: SyntaxNode,
  name: string,
): SyntaxNode | undefined {
  return (element.attributes as SyntaxNode[]).find(
    (attribute) =>
      attribute.type === "JSXAttribute" &&
      (attribute.name as SyntaxNode).type === "JSXIdentifier" &&
      (attribute.name as SyntaxNode).name === name,
  );
}

function classLiterals(attribute: SyntaxNode): SyntaxNode[] {
  const value = attribute.value;
  if (!isNode(value)) {
    return [];
  }

  const expression =
    value.type === "JSXExpressionContainer"
      ? (value.expression as SyntaxNode)
      : value;
  if (expression.type === "StringLiteral") {
    return [expression];
  }

  const callee = expression.callee;
  return expression.type === "CallExpression" &&
    isNode(callee) &&
    callee.type === "Identifier" &&
    CLASS_HELPERS.has(callee.name as string)
    ? (expression.arguments as SyntaxNode[]).filter(
        (argument) => argument.type === "StringLiteral",
      )
    : [];
}

function elementEdits(
  source: string,
  element: SyntaxNode,
  prefix: string,
  helper: string,
): Edit[] {
  const classAttribute = findAttribute(element, "className");
  const literals = classAttribute ? classLiterals(classAttribute) : [];
  const raw = literals.map((node) =>
    source.slice(node.start + 1, node.end - 1),
  );
  // Parsed together, so the last token wins across every literal of the element.
  const { options, consumed } = parseDsl(raw.join(" "), prefix);
  if (!classAttribute || consumed.length === 0) {
    return [];
  }

  const tokens = new Set(consumed);
  const edits: Edit[] = [];
  literals.forEach((node, index) => {
    const words = raw[index].split(/\s+/).filter(Boolean);
    const remaining = words.filter((word) => !tokens.has(word));
    if (remaining.length === words.length) {
      return;
    }

    const isWholeValue =
      node === classAttribute.value ||
      node === (classAttribute.value as SyntaxNode).expression;
    edits.push(
      remaining.length === 0 && isWholeValue
        ? { start: classAttribute.start, end: classAttribute.end, text: "" }
        : {
            start: node.start + 1,
            end: node.end - 1,
            text: remaining.join(" "),
          },
    );
  });

  const src = findAttribute(element, "src")?.value;
  if (isNode(src)) {
    const open = `${helper}(`;
    const close = `, ${JSON.stringify(options)})`;
    if (src.type === "StringLiteral") {
      edits.push({
        start: src.start,
        end: src.end,
        text: `{${open}${JSON.stringify(src.value)}${close}}`,
      });
    } else if (src.type === "JSXExpressionContainer") {
      edits.push(
        { start: src.start + 1, end: src.start + 1, text: open },
        { start: src.end - 1, end: src.end - 1, text: close },
      );
    }
  }

  return edits;
}

function lineBreaks(text: string): number {
  return text.split("\n").length - 1;
}

/** Returns the rewritten source, or null when no element carries a recognized token. */
export function transformJsx(
  source: string,
  filename: string,
  prefix: string,
): string | null {
  if (!source.includes(prefix)) {
    return null;
  }

  const plugins: ParserPlugin[] = filename.endsWith(".tsx")
    ? ["jsx", "typescript"]
    : ["jsx"];
  const program = parse(source, { sourceType: "module", plugins })
    .program as unknown as SyntaxNode;

  let helper = "__imageForgeSrc";
  while (source.includes(helper)) {
    helper += "_";
  }

  const edits: Edit[] = [];
  visit(program, (node) => {
    if (node.type === "JSXOpeningElement") {
      edits.push(...elementEdits(source, node, prefix, helper));
    }
  });
  if (edits.length === 0) {
    return null;
  }

  let output = source;
  for (const { start, end, text } of edits.sort((a, b) => b.start - a.start)) {
    // Lost line breaks are put back, so every later statement keeps its line.
    const lost = lineBreaks(source.slice(start, end)) - lineBreaks(text);
    output =
      output.slice(0, start) +
      text +
      "\n".repeat(Math.max(0, lost)) +
      output.slice(end);
  }

  // Imports are hoisted; at the end, it moves no line and stays behind directives.
  return `${output}\nimport { forgeSrc as ${helper} } from ${JSON.stringify(RUNTIME_ID)};\n`;
}
