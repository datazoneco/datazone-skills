import { Fragment, ReactNode } from "react";

/**
 * A tiny markdown renderer for the assistant's answers: headings, paragraphs, `**bold**`, `- `/`1.`
 * lists. Citation links (`[1](/oai/tool-call/…)`) and chart blocks are tool artefacts, so they
 * are removed / replaced with a short note rather than shown as raw text.
 */
function clean(text: string): string {
  return text
    .replace(/```chart[\s\S]*?(```|$)/g, "")
    .replace(/```[a-z]*\n?([\s\S]*?)```/g, "$1")
    .replace(/\s?\[(\d+)\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\(\/[^)]*\)/g, "$1");
}

export function MarkdownLite({ text }: { text: string }) {
  // a heading line starts its own block, so "#### Title\n- point" renders as a heading and a list
  const blocks = clean(text).trim().replace(/\n(#{1,4}\s)/g, "\n\n$1").replace(/^(#{1,4}\s.*)\n(?!\n)/gm, "$1\n\n").split(/\n{2,}/);
  return (
    <div className="space-y-2">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((line) => line.trim() !== "");
        if (lines.length === 0) return null;
        if (lines.length === 1 && /^#{1,4}\s/.test(lines[0])) {
          return (
            <p key={bi} className={bi > 0 ? "pt-1.5 font-semibold" : "font-semibold"}>
              {renderInline(lines[0].replace(/^#{1,4}\s/, ""), `${bi}`)}
            </p>
          );
        }
        if (lines.length >= 2 && lines.every((line) => line.trim().startsWith("|"))) {
          const cells = (line: string) => line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
          const rows = lines.filter((line) => !/^\s*\|?[\s:|-]+\|?\s*$/.test(line)).map(cells);
          const [head, ...body] = rows;
          return (
            <div key={bi} className="overflow-x-auto">
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="border-b">
                    {head.map((c, ci) => (
                      <th key={ci} className="px-1.5 py-1 text-left font-medium">
                        {renderInline(c, `${bi}-h${ci}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {body.map((row, ri) => (
                    <tr key={ri} className="border-b border-border/60 last:border-0">
                      {row.map((c, ci) => (
                        <td key={ci} className="px-1.5 py-1">
                          {renderInline(c, `${bi}-${ri}-${ci}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        const isList = lines.every((line) => /^\s*([-*]|\d+[.)])\s+/.test(line));
        if (isList) {
          const ordered = /^\s*\d/.test(lines[0]);
          const Tag = ordered ? "ol" : "ul";
          return (
            <Tag key={bi} className={ordered ? "list-decimal space-y-1 pl-5" : "list-disc space-y-1 pl-5 marker:text-ai"}>
              {lines.map((line, li) => (
                <li key={li}>{renderInline(line.replace(/^\s*([-*]|\d+[.)])\s+/, ""), `${bi}-${li}`)}</li>
              ))}
            </Tag>
          );
        }
        return (
          <p key={bi}>
            {lines.map((line, li) => (
              <Fragment key={li}>
                {li > 0 && <br />}
                {renderInline(line.replace(/^#{1,4}\s/, ""), `${bi}-${li}`)}
              </Fragment>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|(?<![\p{L}\p{N}_])_[^_\n]+_(?![\p{L}\p{N}_]))/gu).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={`${keyPrefix}-${i}`}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("_") && part.endsWith("_") && part.length > 2) {
      return (
        <em key={`${keyPrefix}-${i}`} className="text-muted-foreground">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <Fragment key={`${keyPrefix}-${i}`}>{part}</Fragment>;
  });
}
