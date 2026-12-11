"use client";

import { PortfolioDataProvider, usePortfolioData } from "@/lib/portfolio-data";
import HiddenA11yContent from "@/components/HiddenA11yContent";
import TerminalDesign from "@/designs/terminal/index";

type DesignProps = { initialProjectSlug?: string };

const DESIGNS: Record<string, React.ComponentType<DesignProps>> = {
  terminal: TerminalDesign,
};

function ActiveDesign(props: DesignProps) {
  const { config } = usePortfolioData();
  const Design = DESIGNS[config.active_design] ?? TerminalDesign;
  return <Design {...props} />;
}

export default function Home(props: DesignProps) {
  return (
    <PortfolioDataProvider>
      {!props.initialProjectSlug && <HiddenA11yContent />}
      <ActiveDesign {...props} />
    </PortfolioDataProvider>
  );
}
