import { Suspense } from "react";

import { cacheLife } from "next/cache";
import Image from "next/image";
import {
  enrichTweet,
  type EnrichedTweet,
  type TweetProps,
  type TwitterComponents,
} from "react-tweet";
import { getTweet, type Tweet } from "react-tweet/api";

import { cn } from "@/lib/utils";

type TwitterIconProps = {
  className?: string;
  [key: string]: unknown;
};

type EnrichedTweetWithCard = EnrichedTweet & {
  card?: {
    binding_values: {
      thumbnail_image_large: {
        image_value: { url: string; height: number; width: number };
      };
    };
  };
};

const Twitter = ({ className, ...props }: TwitterIconProps) => (
  <svg
    className={className}
    fill="currentColor"
    height="1em"
    stroke="currentColor"
    strokeWidth="0"
    viewBox="0 0 24 24"
    width="1em"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <g>
      <path d="M0 0h24v24H0z" fill="none"></path>
      <path d="M22.162 5.656a8.384 8.384 0 0 1-2.402.658A4.196 4.196 0 0 0 21.6 4c-.82.488-1.719.83-2.656 1.015a4.182 4.182 0 0 0-7.126 3.814 11.874 11.874 0 0 1-8.62-4.37 4.168 4.168 0 0 0-.566 2.103c0 1.45.738 2.731 1.86 3.481a4.168 4.168 0 0 1-1.894-.523v.052a4.185 4.185 0 0 0 3.355 4.101 4.21 4.21 0 0 1-1.89.072A4.185 4.185 0 0 0 7.97 16.65a8.394 8.394 0 0 1-6.191 1.732 11.83 11.83 0 0 0 6.41 1.88c7.693 0 11.9-6.373 11.9-11.9 0-.18-.005-.362-.013-.54a8.496 8.496 0 0 0 2.087-2.165z"></path>
    </g>
  </svg>
);

const Verified = ({ className, ...props }: TwitterIconProps) => (
  <svg
    aria-label="Verified Account"
    className={className}
    viewBox="0 0 24 24"
    {...props}
  >
    <g fill="currentColor">
      <path d="M22.5 12.5c0-1.58-.875-2.95-2.148-3.6.154-.435.238-.905.238-1.4 0-2.21-1.71-3.998-3.818-3.998-.47 0-.92.084-1.336.25C14.818 2.415 13.51 1.5 12 1.5s-2.816.917-3.437 2.25c-.415-.165-.866-.25-1.336-.25-2.11 0-3.818 1.79-3.818 4 0 .494.083.964.237 1.4-1.272.65-2.147 2.018-2.147 3.6 0 1.495.782 2.798 1.942 3.486-.02.17-.032.34-.032.514 0 2.21 1.708 4 3.818 4 .47 0 .92-.086 1.335-.25.62 1.334 1.926 2.25 3.437 2.25 1.512 0 2.818-.916 3.437-2.25.415.163.865.248 1.336.248 2.11 0 3.818-1.79 3.818-4 0-.174-.012-.344-.033-.513 1.158-.687 1.943-1.99 1.943-3.484zm-6.616-3.334l-4.334 6.5c-.145.217-.382.334-.625.334-.143 0-.288-.04-.416-.126l-.115-.094-2.415-2.415c-.293-.293-.293-.768 0-1.06s.768-.294 1.06 0l1.77 1.767 3.825-5.74c.23-.345.696-.436 1.04-.207.346.23.44.696.21 1.04z" />
    </g>
  </svg>
);

export const truncate = (str: string | null, length: number) => {
  if (!str || str.length <= length) return str;
  return `${str.slice(0, length - 3)}...`;
};

const Skeleton = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => {
  return <div className={cn("bg-surface rounded-md", className)} {...props} />;
};

export const TweetSkeleton = ({
  className,
  ...props
}: {
  className?: string;
  [key: string]: unknown;
}) => (
  <div
    className={cn(
      "flex size-full max-h-max min-w-72 flex-col gap-2 rounded-lg border p-4",
      className,
    )}
    {...props}
  >
    <div className="flex flex-row gap-2">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <Skeleton className="h-10 w-full" />
    </div>
    <Skeleton className="h-20 w-full" />
  </div>
);

export const TweetNotFound = ({
  className,
  ...props
}: {
  className?: string;
  [key: string]: unknown;
}) => (
  <div
    className={cn(
      "flex size-full flex-col items-center justify-center gap-2 rounded-lg border p-4",
      className,
    )}
    {...props}
  >
    <h3>Tweet not found</h3>
  </div>
);

export const TweetHeader = ({ tweet }: { tweet: EnrichedTweet }) => (
  <div className="flex flex-row justify-between tracking-tight">
    <div className="flex items-center space-x-2">
      <a href={tweet.user.url} rel="noreferrer" target="_blank">
        <Image
          alt={tweet.user.screen_name}
          className="overflow-hidden rounded-full border border-transparent"
          height={48}
          src={tweet.user.profile_image_url_https}
          title={`Profile picture of ${tweet.user.name}`}
          width={48}
        />
      </a>
      <div>
        <a
          className="flex items-center font-semibold whitespace-nowrap"
          href={tweet.user.url}
          rel="noreferrer"
          target="_blank"
        >
          {truncate(tweet.user.name, 20)}
          {tweet.user.verified ||
            (tweet.user.is_blue_verified && (
              <Verified className="ml-1 inline size-4 text-blue-500" />
            ))}
        </a>
        <div className="flex items-center space-x-1">
          <a
            className="text-muted text-sm"
            href={tweet.user.url}
            rel="noreferrer"
            target="_blank"
          >
            @{truncate(tweet.user.screen_name, 16)}
          </a>
        </div>
      </div>
    </div>
    <a href={tweet.url} rel="noreferrer" target="_blank">
      <span className="sr-only">Link to tweet</span>
      <Twitter className="size-5 items-start text-[#3BA9EE] transition-transform hover:scale-105" />
    </a>
  </div>
);

export const TweetBody = ({ tweet }: { tweet: EnrichedTweet }) => (
  <div className="leading-normal tracking-tighter break-words">
    {tweet.entities.map((entity, idx) => {
      switch (entity.type) {
        case "url":
        case "symbol":
        case "hashtag":
        case "mention":
          return (
            <a
              className="text-muted text-sm font-normal"
              href={entity.href}
              key={idx}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span>{entity.text}</span>
            </a>
          );
        case "text":
          return (
            <span
              className="text-sm font-normal"
              dangerouslySetInnerHTML={{ __html: entity.text }}
              key={idx}
            />
          );
      }
    })}
  </div>
);

export const TweetMedia = ({ tweet }: { tweet: EnrichedTweetWithCard }) => (
  <div className="flex flex-1 items-center justify-center">
    {tweet.video && (
      <video
        autoPlay
        className="rounded-xl border shadow-sm"
        loop
        muted
        playsInline
        poster={tweet.video.poster}
      >
        <source src={tweet.video.variants[0].src} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    )}
    {tweet.photos && (
      <div className="relative flex transform-gpu snap-x snap-mandatory gap-4 overflow-x-auto">
        <div className="shrink-0 snap-center sm:w-2" />
        {tweet.photos.map((photo) => (
          <Image
            alt={tweet.text}
            className="h-64 w-5/6 shrink-0 snap-center snap-always rounded-xl border object-cover shadow-sm"
            height={photo.height}
            key={photo.url}
            src={photo.url}
            title={"Photo by " + tweet.user.name}
            width={photo.width}
          />
        ))}
        <div className="shrink-0 snap-center sm:w-2" />
      </div>
    )}
    {!tweet.video &&
      !tweet.photos &&
      tweet?.card?.binding_values?.thumbnail_image_large?.image_value.url && (
        <Image
          alt={tweet.text}
          className="h-64 rounded-xl border object-cover shadow-sm"
          height={
            tweet.card.binding_values.thumbnail_image_large.image_value.height
          }
          src={tweet.card.binding_values.thumbnail_image_large.image_value.url}
          width={
            tweet.card.binding_values.thumbnail_image_large.image_value.width
          }
        />
      )}
  </div>
);

export const MagicTweet = ({
  tweet,
  className,
  ...props
}: {
  tweet: Tweet;
  components?: TwitterComponents;
  className?: string;
}) => {
  const enrichedTweet = enrichTweet(tweet);
  return (
    <div
      className={cn(
        "border-border bg-surface relative flex size-full max-w-lg flex-col gap-2 overflow-hidden rounded-lg border p-4 backdrop-blur-md",
        className,
      )}
      {...props}
    >
      <TweetHeader tweet={enrichedTweet} />
      <TweetBody tweet={enrichedTweet} />
      <TweetMedia tweet={enrichedTweet} />
    </div>
  );
};

// An uncached fetch is request-time data under Cache Components: the tweet would
// be fetched from X on every visit and left out of the prerendered page.
// Never throws: during a prerender, an error thrown from a cached function fails
// the build even when the caller catches it. A failure (X down, an invalid id)
// is kept for an hour instead and shows the "not found" card.
const getCachedTweet = async (id: string) => {
  "use cache";

  try {
    const tweet = await getTweet(id);
    cacheLife("days");
    return tweet;
  } catch (error) {
    console.error(error);
    cacheLife("hours");
    return undefined;
  }
};

/**
 * TweetCard
 */
export const TweetCard = async ({
  id,
  components,
  fallback = <TweetSkeleton />,
  ...props
}: Omit<TweetProps, "onError"> & {
  className?: string;
}) => {
  const tweet = id ? await getCachedTweet(id) : undefined;

  if (!tweet) {
    const NotFound = components?.TweetNotFound || TweetNotFound;
    return <NotFound {...props} />;
  }

  return (
    <Suspense fallback={fallback}>
      <MagicTweet tweet={tweet} {...props} />
    </Suspense>
  );
};
