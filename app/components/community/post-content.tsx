"use client";
import Markdown from "react-markdown";
export function safePostURL(value: string) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : ""; } catch { return ""; }
}
export function PostContent({ body, note = false }: { body: string; note?: boolean }) {
  return <div className={`community-post-body ${note ? "resource-note-body" : ""}`}><Markdown skipHtml allowedElements={["p", "strong", "em", "ul", "ol", "li", "a", "br", "blockquote", "code", "pre", ...(note ? ["h2", "h3"] : [])]} unwrapDisallowed urlTransform={safePostURL} components={{ a: ({ href, children }) => href ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> : <span>{children}</span> }}>{body}</Markdown></div>;
}
