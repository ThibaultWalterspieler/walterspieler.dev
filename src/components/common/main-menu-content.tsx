import { FC } from "react";

import LiveVisitorCount from "@/components/common/live-visitor-count";
import MainMenuItems from "@/components/common/main-menu-items";
import MiscMenu from "@/components/misc-menu";
import { cn } from "@/lib/utils";
import { MainMenu, Me } from "@payload-types";

type Props = {
  me: Me;
  mainMenu: MainMenu;
  showLiveVisitorCount: boolean;
};

const MainMenuContent: FC<Props> = (props) => {
  const { me, mainMenu, showLiveVisitorCount } = props;

  return (
    <>
      <header>
        <div className="hidden w-full flex-col p-4 md:flex">
          <span className="text-lg font-bold">{me.fullName}</span>
          <span className="text-muted text-xs">{me.role}</span>
        </div>
        <MainMenuItems items={mainMenu.menuItems} />
      </header>
      <footer
        className={cn(
          "border-t-border flex justify-between gap-3 p-5 md:border-t",
          // The count shares the row of "Other" at every width, so the footer
          // keeps its height whether or not a count has arrived.
          showLiveVisitorCount ? "items-center" : "lg:flex-col xl:flex-row",
        )}
      >
        <MiscMenu labels={{ legalNotice: "Legal Notice" }} title={"Other"} />
        {showLiveVisitorCount && <LiveVisitorCount />}
      </footer>
    </>
  );
};

export default MainMenuContent;
