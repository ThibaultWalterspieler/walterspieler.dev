import { FC } from "react";

import ExperienceCard from "@/components/experiences/experience-card";
import { prepareTechnologies } from "@/components/experiences/prepare-technologies";
import { formatDateDiff } from "@/lib/date";
import { ExperiencePost } from "@payload-types";

type Props = {
  experiencePosts: (number | ExperiencePost)[] | null | undefined;
};

const ExperiencesBlock: FC<Props> = async (props) => {
  const { experiencePosts } = props;

  return (
    <>
      {experiencePosts?.map(async (experiencePost) => {
        if (
          typeof experiencePost !== "number" &&
          typeof experiencePost.experience !== "number" &&
          experiencePost.experience
        ) {
          const difference =
            experiencePost.experience.endDate &&
            (await formatDateDiff(
              experiencePost.experience.startDate,
              experiencePost.experience.endDate,
            ));

          return (
            <ExperienceCard
              buttonLabel={"Read more on"}
              description={experiencePost.description || ""}
              duration={{
                start: experiencePost.experience.startDate,
                end: experiencePost.experience.endDate,
                difference,
              }}
              key={experiencePost.id}
              link={experiencePost.experience.companyWebsite || ""}
              logo={""}
              relatedWorkPostSlug={experiencePost.slug}
              // Prepared here, on the server, so simple-icons stays out of the client bundle.
              technologies={prepareTechnologies(
                experiencePost.experience.usedTechnologies,
              )}
              title={experiencePost.title}
            />
          );
        }
      })}
    </>
  );
};

export default ExperiencesBlock;
