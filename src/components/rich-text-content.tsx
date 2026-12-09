import { sanitizeRichHtml } from "@/lib/sanitize-html";
import { cn } from "@/lib/utils";

export const RICH_PROSE_CLASSES =
  "text-sm leading-relaxed [&_p]:my-1 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5 [&_a]:text-primary [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs [&_h2]:text-base [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold";

export function RichTextContent({ html, className }: { html: string; className?: string }) {
  const safeHtml = sanitizeRichHtml(html);
  if (!safeHtml) return null;

  return (
    <div
      className={cn(RICH_PROSE_CLASSES, className)}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
