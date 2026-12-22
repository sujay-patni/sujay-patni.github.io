import Signature from "@/components/Signature";
import { usePortfolioData } from "@/lib/portfolio-data";

export default function HeroHeader() {
  const { personal } = usePortfolioData();
  return (
    <header>
      <div className="shell-label">
        <span>$</span> whoami --full
      </div>
      <h1 className="hero-name">
        <Signature>{personal.name}</Signature>
      </h1>
      <div className="byline">
        {personal.title} <span>@</span> {personal.company}
      </div>
      <div className="place">{personal.location}</div>
    </header>
  );
}
