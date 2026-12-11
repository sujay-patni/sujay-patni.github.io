"use client";

import { PortfolioDataProvider, usePortfolioData } from "@/lib/portfolio-data";
import HiddenA11yContent from "@/components/HiddenA11yContent";
import TerminalDesign from "@/designs/terminal/index";

export type PortfolioView = {
  initialPage?: "home" | "projects";
  initialProjectSlug?: string;
};

const DESIGNS: Record<string, React.ComponentType<PortfolioView>> = {
  terminal: TerminalDesign,
};

function ActiveDesign(props: PortfolioView) {
  const { config } = usePortfolioData();
  const Design = DESIGNS[config.active_design] ?? TerminalDesign;
  return <Design {...props} />;
}

export default function PortfolioShell(props: PortfolioView) {
  return (
    <PortfolioDataProvider>
      {!props.initialPage && <HiddenA11yContent />}
      <ActiveDesign {...props} />
    </PortfolioDataProvider>
  );
}
