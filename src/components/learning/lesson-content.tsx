import type { Element, ElementContent } from "hast";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { CopyButton } from "@/components/learning/copy-button";
import { cn } from "@/lib/utils";

/** Blockquotes that start with one of these bold labels become styled boxes. */
const CALLOUTS: Record<string, string> = {
  "tip:": "border-[#b9dcc8] bg-success-soft",
  "check:": "border-[#b9dcc8] bg-success-soft",
  "you should now see:": "border-[#b9dcc8] bg-success-soft",
  "note:": "border-[#cdd9ea] bg-info-soft",
  "new word:": "border-[#cdd9ea] bg-info-soft",
  "try it:": "border-[#ecd2b8] bg-accent-soft/60",
  "exercise:": "border-[#ecd2b8] bg-accent-soft/60",
  "if it didn't work:": "border-[#ecd9a8] bg-warning-soft",
  "troubleshooting:": "border-[#ecd9a8] bg-warning-soft",
  "important:": "border-[#f1c2bf] bg-danger-soft",
  "stay safe:": "border-[#f1c2bf] bg-danger-soft",
};

function textOf(node: ElementContent | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

function calloutClass(node: Element | undefined) {
  const paragraph = node?.children.find((child): child is Element => child.type === "element" && child.tagName === "p");
  const first = paragraph?.children.find((child) => child.type === "element" || (child.type === "text" && child.value.trim()));
  if (!first || first.type !== "element" || first.tagName !== "strong") return null;
  return CALLOUTS[textOf(first).trim().toLowerCase()] ?? null;
}

const components: Components = {
  a({ href, children }) {
    const external = Boolean(href && /^https?:\/\//.test(href));
    return <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}{external && <span className="sr-only"> (opens in a new tab)</span>}</a>;
  },
  pre({ children, node }) {
    const code = node?.children[0];
    const text = code ? textOf(code).replace(/\n$/, "") : "";
    return <div className="relative"><pre tabIndex={0}>{children}</pre>{text && <CopyButton text={text} />}</div>;
  },
  blockquote({ children, node }) {
    const tone = calloutClass(node);
    if (!tone) return <blockquote>{children}</blockquote>;
    return <aside className={cn("my-6 rounded-xl border px-5 py-1 text-[1.02rem] [&_p]:my-3", tone)}>{children}</aside>;
  },
  img({ src, alt, title }) {
    if (typeof src !== "string") return null;
    // eslint-disable-next-line @next/next/no-img-element -- lesson images are authored content of unknown size
    const image = <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" />;
    // Spans, not figure: Markdown images sit inside a paragraph.
    return title ? <span className="my-6 block">{image}<span className="mt-2 block text-center text-sm text-muted">{title}</span></span> : image;
  },
  table({ children }) {
    return <div className="overflow-x-auto"><table>{children}</table></div>;
  },
};

/** Renders lesson Markdown. Raw HTML in the source is not rendered. */
export function LessonContent({ markdown, className }: { markdown: string; className?: string }) {
  return <div className={cn("prose-lesson", className)}><ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>{markdown}</ReactMarkdown></div>;
}
