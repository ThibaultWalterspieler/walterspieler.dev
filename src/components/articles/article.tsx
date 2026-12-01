import { FC } from "react";

import { Eye } from "lucide-react";

import { getUpdatedDate } from "@/components/articles/updated-date";
import Content from "@/components/common/content";
import MediaImage from "@/components/common/media-image";
import { H1, P } from "@/components/common/typography";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  formatViews,
  formatViewsInFull,
  PostViews,
} from "@/lib/analytics/post-views";
import { formatDateToDayMonthYear } from "@/lib/date";
import { BlogPost, ExperiencePost } from "@payload-types";

type CommonProps = {
  slug: string;
};

type WorkProps = {
  collection: "experiences";
  content: ExperiencePost;
};

type BlogProps = {
  collection: "blog";
  content: BlogPost;
  /** The header shows no Views when unknown. */
  views?: PostViews;
};

type Props = (WorkProps | BlogProps) & CommonProps;

const Article: FC<Props> = (props) => {
  const { content } = props;

  if (typeof content === "number") return null;

  const blog =
    props.collection === "blog"
      ? {
          updatedDate: getUpdatedDate(props.content.content),
          views: props.views,
        }
      : undefined;
  const updatedDate = blog?.updatedDate;
  const views = blog?.views;

  return (
    <article>
      <div className="mb-8 flex flex-col">
        <H1 className="mb-5">{content.title}</H1>
        <p className="text-muted mb-5 text-sm">
          <time dateTime={content.createdAt}>
            {formatDateToDayMonthYear(content.createdAt)}
          </time>
          {updatedDate && (
            <>
              {" · Updated "}
              <time dateTime={updatedDate}>
                {formatDateToDayMonthYear(updatedDate)}
              </time>
            </>
          )}
          {views ? (
            <>
              {" · "}
              <Tooltip>
                <TooltipTrigger asChild>
                  {/* Focusable so keyboard users can open the tooltip too. */}
                  <span
                    className="inline-flex items-center gap-1 align-bottom tabular-nums"
                    tabIndex={0}
                  >
                    <Eye aria-hidden className="size-3.5" />
                    {formatViews(views.views)}
                  </span>
                </TooltipTrigger>
                <TooltipContent>{formatViewsInFull(views)}</TooltipContent>
              </Tooltip>
            </>
          ) : null}
        </p>
        <Separator />
        <span className="text-muted mt-5 mb-5">
          <P>{content.description}</P>
        </span>
        {content.mainImage && typeof content.mainImage !== "number" && (
          <MediaImage
            className="rounded-lg object-cover lg:max-h-[550px] lg:max-w-full"
            media={content.mainImage}
            preload={true}
          />
        )}
      </div>
      <Content content={content.content} />
    </article>
  );
};

export default Article;
