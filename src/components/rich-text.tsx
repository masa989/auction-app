import sanitizeHtml from "sanitize-html";

// microCMS のリッチエディタの本文(HTML)を、安全な形に整えて表示する。
// 許可したタグと属性だけを残し、スクリプトや、危険なリンクは取り除く
function clean(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "br", "hr", "div", "span",
      "strong", "b", "em", "i", "u", "s", "del", "sub", "sup",
      "a", "ul", "ol", "li", "blockquote", "pre", "code",
      "img", "figure", "figcaption",
      "table", "thead", "tbody", "tfoot", "tr", "th", "td",
    ],
    allowedAttributes: {
      a: ["href"],
      img: ["src", "alt", "width", "height"],
      th: ["colspan", "rowspan"],
      td: ["colspan", "rowspan"],
    },
    allowedSchemes: ["https", "http", "mailto"],
    allowedSchemesByTag: { img: ["https"] },
    allowProtocolRelative: false,
    transformTags: {
      // 外部のリンクは、新しいタブで開く
      a: (tagName, attribs) => ({
        tagName,
        attribs: /^https?:\/\//.test(attribs.href ?? "")
          ? { ...attribs, target: "_blank", rel: "noopener noreferrer" }
          : attribs,
      }),
    },
  });
}

export function RichText({ html }: { html: string }) {
  return (
    <div
      className={[
        "text-sm leading-7 md:text-base",
        "[&_h1]:mb-3 [&_h1]:mt-8 [&_h1]:border-l-4 [&_h1]:border-primary [&_h1]:pl-3 [&_h1]:text-xl [&_h1]:font-bold",
        "[&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:border-l-4 [&_h2]:border-primary [&_h2]:pl-3 [&_h2]:text-xl [&_h2]:font-bold",
        "[&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-bold",
        "[&_h4]:mb-2 [&_h4]:mt-5 [&_h4]:font-bold",
        "[&_p]:my-3",
        "[&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6",
        "[&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6",
        "[&_a]:text-sky-700 [&_a]:underline [&_a]:underline-offset-2",
        "[&_img]:my-4 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded",
        "[&_blockquote]:my-4 [&_blockquote]:border-l-4 [&_blockquote]:pl-4 [&_blockquote]:text-muted-foreground",
        "[&_hr]:my-6 [&_hr]:border-t",
        "[&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:text-sm",
        "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1",
        "[&_table]:my-4 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm",
        "[&_th]:border [&_th]:bg-muted [&_th]:px-3 [&_th]:py-2 [&_th]:text-left",
        "[&_td]:border [&_td]:px-3 [&_td]:py-2",
      ].join(" ")}
      dangerouslySetInnerHTML={{ __html: clean(html) }}
    />
  );
}
