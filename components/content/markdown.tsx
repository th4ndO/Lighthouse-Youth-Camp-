import ReactMarkdown from "react-markdown";

/**
 * Server-rendered Markdown for news posts and notes. react-markdown ignores
 * raw HTML by default, so editors can't inject scripts. Ships no client JS.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-lyc">
      <ReactMarkdown
        components={{
          a: ({ href, children }) => {
            const external = href?.startsWith("http");
            return (
              <a href={href} className="font-semibold underline" {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {children}
              </a>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
