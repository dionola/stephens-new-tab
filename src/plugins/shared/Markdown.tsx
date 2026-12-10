import React, { FC } from "react";
import { MdInline, parseMarkdown } from "./claude";

const Inline: FC<{ parts: MdInline[] }> = ({ parts }) => (
  <>
    {parts.map((p, i) =>
      p.bold ? <strong key={i}>{p.text}</strong> : p.italic ? <em key={i}>{p.text}</em> : p.code ? <code key={i}>{p.text}</code> : <React.Fragment key={i}>{p.text}</React.Fragment>,
    )}
  </>
);

/** Renders a safe subset of Markdown as React nodes (no HTML injection). */
export const Markdown: FC<{ text: string }> = ({ text }) => {
  const blocks = parseMarkdown(text);
  const out: React.ReactNode[] = [];
  let list: React.ReactNode[] = [];
  const flush = () => {
    if (list.length) out.push(<ul key={`ul${out.length}`}>{list}</ul>);
    list = [];
  };
  blocks.forEach((b, i) => {
    if (b.type === "li") list.push(<li key={i}><Inline parts={b.parts} /></li>);
    else {
      flush();
      out.push(b.type === "h" ? <h5 key={i}><Inline parts={b.parts} /></h5> : <p key={i}><Inline parts={b.parts} /></p>);
    }
  });
  flush();
  return <div className="plus-md">{out}</div>;
};
