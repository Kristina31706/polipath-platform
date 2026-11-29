import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders user or teacher Markdown. Raw HTML is not rendered, so it is safe for forum posts. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-pp">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
