import { FC, Fragment } from "react";

import clsx from "clsx";

import ChartBlock from "@/components/blocks/chart-block";
import CodeBlockSection from "@/components/blocks/code-block";
import EditorNoteBlock from "@/components/blocks/editor-note-block";
import ExperiencesBlock from "@/components/blocks/experiences-block";
import SocialsBlock from "@/components/blocks/social-block";
import SourcesBlock from "@/components/blocks/sources-block";
import PageLink from "@/components/common/page-link";
import { Button } from "@/components/ui/button";
import ScriptCopyBtn from "@/components/ui/script-copy-btn";
import { TweetCard } from "@/components/ui/tweet-card";
import SerializeLexical from "@/lib/payload/lexical/Serialize";
import { BlogPost, ExperiencePost, Page } from "@payload-types";

type Props = {
  content: (Page | BlogPost | ExperiencePost)["content"];
  className?: string;
};

const Content: FC<Props> = (props) => {
  const { content, className } = props;

  return (
    <div className={clsx(className)}>
      {content?.map((content) => {
        switch (content.blockType) {
          case "Paragraph":
            // No wrapper: consecutive Paragraph blocks read as one flow, so a
            // heading or paragraph opening a block keeps its top margin.
            return (
              <Fragment key={content?.id}>
                {content?.paragraph?.root?.children && (
                  <SerializeLexical nodes={content.paragraph.root.children} />
                )}
              </Fragment>
            );
          case "Experience":
            return (
              <ExperiencesBlock
                experiencePosts={content.experiencePost}
                key={content?.id}
              />
            );
          case "MySocials":
            return <SocialsBlock key={content?.id} socials={content.socials} />;
          case "button":
            return (
              <div
                className={clsx("my-6 flex justify-start")}
                key={content?.id}
              >
                {content.isExternal ? (
                  <Button asChild variant="outline">
                    <a
                      href={content.externalUrl || ""}
                      rel="noreferrer"
                      target="_blank"
                    >
                      {content.label}
                    </a>
                  </Button>
                ) : content.page && typeof content.page !== "number" ? (
                  <Button asChild variant="outline">
                    <PageLink href={content.page?.slug || ""}>
                      {content.label}
                    </PageLink>
                  </Button>
                ) : null}
              </div>
            );
          case "ScriptCopyBtn":
            return (
              <ScriptCopyBtn
                className="my-5"
                codeLanguage="shell"
                commandMap={content.commandMap}
                key={content?.id}
                showMultiplePackageOptions={true}
              />
            );
          case "Code":
            return content.code ? (
              <CodeBlockSection
                code={content.code}
                key={content.id}
                language={content.language}
                lineNumbers={content.lineNumbers}
                title={content.title}
              />
            ) : null;
          case "Chart":
            return (
              <ChartBlock
                data={content.data}
                key={content.id}
                kind={content.kind}
                source={content.source}
                title={content.title}
              />
            );
          case "EditorNote":
            return (
              <EditorNoteBlock
                body={content.body}
                date={content.date}
                key={content.id}
                kind={content.kind}
              />
            );
          case "Sources":
            return (
              <SourcesBlock
                heading={content.heading}
                key={content.id}
                sources={content.sources}
              />
            );
          case "TweetCard":
            return (
              <TweetCard
                className="my-5 shadow-2xl"
                id={content.tweetId}
                key={content?.id}
              />
            );
        }
      })}
    </div>
  );
};

export default Content;
