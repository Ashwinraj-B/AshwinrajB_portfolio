import { useState, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";

// Absolute URLs, protocol-relative URLs and in-page anchors are left alone.
const ABSOLUTE = /^([a-z][a-z0-9+.-]*:|\/\/|#)/i;
const strip = (p: string) => p.replace(/^\.?\//, "");

/** Plain text of a React node tree (used to build heading ids). */
function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && "props" in node) {
    return textOf((node as { props: { children?: ReactNode } }).props.children);
  }
  return "";
}

/** GitHub-style heading slug: "Project overview" -> "project-overview". */
function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, "")
    .replace(/\s/g, "-");
}

/** Heading ids are namespaced so two open READMEs can never clash with the page. */
const headingId = (children: ReactNode) => `readme-${slugify(textOf(children))}`;

/** An image that falls back to a plain link when the address is not a real picture. */
function ReadmeImage({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <a href={src} target="_blank" rel="noreferrer" className="text-primary hover:underline">
        {alt || "Image"}
      </a>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="my-2 inline-block max-w-full rounded"
    />
  );
}

/**
 * Renders a GitHub README as formatted text (headings, lists, tables, code, images).
 * Raw HTML in the README (centred logos, badges, <details>) is rendered, but sanitised with
 * GitHub's own allow-list, so scripts, styles and event handlers are removed.
 * Relative image/link paths are pointed back at the repository.
 */
export default function ReadmeMarkdown({
  source,
  owner,
  repo,
}: {
  source: string;
  owner: string;
  repo: string;
}) {
  const raw = `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/`;
  const blob = `https://github.com/${owner}/${repo}/blob/HEAD/`;

  const components: Components = {
    h1: ({ children }) => (
      <h1 id={headingId(children)} className="mb-3 mt-1 text-xl font-bold">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2
        id={headingId(children)}
        className="mb-2 mt-5 border-b border-border pb-1 text-lg font-semibold"
      >
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 id={headingId(children)} className="mb-2 mt-4 text-base font-semibold">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 id={headingId(children)} className="mb-1 mt-3 text-sm font-semibold">
        {children}
      </h4>
    ),
    p: ({ children }) => <p className="my-2 leading-relaxed">{children}</p>,
    ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
    ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
    blockquote: ({ children }) => (
      <blockquote className="my-2 border-l-2 border-border pl-3 text-muted-foreground">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-4 border-border" />,
    pre: ({ children }) => (
      <pre className="my-3 overflow-x-auto rounded-md bg-secondary p-3 text-xs">{children}</pre>
    ),
    code: ({ children, className }) => (
      <code className={`font-mono ${className ?? ""}`}>{children}</code>
    ),
    table: ({ children }) => (
      <div className="my-3 overflow-x-auto">
        <table className="w-full border-collapse text-xs">{children}</table>
      </div>
    ),
    th: ({ children }) => (
      <th className="border border-border bg-secondary px-2 py-1 text-left font-semibold">
        {children}
      </th>
    ),
    td: ({ children }) => <td className="border border-border px-2 py-1 align-top">{children}</td>,
    a: ({ href, children }) => {
      const url = typeof href === "string" ? href : "";
      if (!url) return <span>{children}</span>;
      if (url.startsWith("#")) {
        // In-page link (table of contents): scroll inside this README, never the page behind it.
        const target = decodeURIComponent(url.slice(1))
          .replace(/^user-content-/, "")
          .toLowerCase();
        return (
          <a
            href={url}
            className="text-primary hover:underline"
            onClick={(event) => {
              event.preventDefault();
              const root = event.currentTarget.closest("[data-readme-root]");
              root?.querySelector(`#${CSS.escape(`readme-${target}`)}`)?.scrollIntoView({
                block: "start",
                behavior: "smooth",
              });
            }}
          >
            {children}
          </a>
        );
      }
      return (
        <a
          href={ABSOLUTE.test(url) ? url : blob + strip(url)}
          target="_blank"
          rel="noreferrer"
          className="text-primary hover:underline"
        >
          {children}
        </a>
      );
    },
    img: ({ src, alt }) => {
      const url = typeof src === "string" ? src : "";
      if (!url) return null;
      return <ReadmeImage src={ABSOLUTE.test(url) ? url : raw + strip(url)} alt={alt ?? ""} />;
    },
  };

  return (
    <div
      data-readme-root
      className="text-sm text-foreground/90 [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-secondary [&_:not(pre)>code]:px-1 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:text-[0.85em]"
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw, rehypeSanitize]}
        components={components}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
