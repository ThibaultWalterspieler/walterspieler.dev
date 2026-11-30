import { FC } from "react";

import { sourceDetails } from "@/lib/sources";
import { BlogPost } from "@payload-types";

type Sources = Extract<
  NonNullable<BlogPost["content"]>[number],
  { blockType: "Sources" }
>;

type Props = Pick<Sources, "heading" | "sources">;

/**
 * The Sources block: the pages an article relies on, listed at its end the
 * way the press credits its sources. Each title links to the page.
 */
const SourcesBlock: FC<Props> = ({ heading, sources }) => {
  if (!sources?.length) return null;

  return (
    <section className="border-border my-8 border-t pt-6">
      <h2 className="text-heading text-sm font-semibold tracking-wide uppercase">
        {heading}
      </h2>
      <ul className="mt-3 space-y-2 text-sm">
        {sources.map((source) => {
          const details = sourceDetails(source.publisher, source.date);
          return (
            <li className="text-foreground leading-6" key={source.id}>
              <a
                className="text-accent decoration-accent-muted hover:text-accent-muted wrap-break-word transition-colors hover:underline"
                href={source.url}
                rel="noreferrer"
                target="_blank"
              >
                {source.title}
              </a>
              {details && <span className="text-muted"> · {details}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default SourcesBlock;
