import { FC } from "react";

import LiveVisitorCount from "@/components/common/live-visitor-count";
import MainMenuItems from "@/components/common/main-menu-items";
import MiscMenu from "@/components/misc-menu";
import { LIVE_VISITORS_URL } from "@/lib/live-visitors";
import { cn } from "@/lib/utils";
import { MainMenu, Me } from "@payload-types";

const MainMenuContent: FC<{ me: Me; mainMenu: MainMenu }> = (props) => {
  const { me, mainMenu } = props;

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
          // The count shares the row of "Other" at every width: stacked beneath
          // it, its box would make the footer taller even while no count shows.
          LIVE_VISITORS_URL ? "items-center" : "lg:flex-col xl:flex-row",
        )}
      >
        <MiscMenu labels={{ legalNotice: "Legal Notice" }} title={"Other"} />
        {LIVE_VISITORS_URL && <LiveVisitorCount />}
      </footer>
    </>
  );
};

export default MainMenuContent;
