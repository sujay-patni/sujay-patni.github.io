import Link from "next/link";
import activity from "../../../../../../public/github-data.json";
import { usePortfolioData } from "@/lib/portfolio-data";

const weeks = activity.weeks.slice(-32).filter((week) => week.length);
const number = new Intl.NumberFormat("en-US");

export default function RightPanel() {
  const { skills, personal } = usePortfolioData();
  return (
    <aside className="activity">
      <a href={personal.github} className="shell-label">
        <span>$</span> github --activity ↗
      </a>
      <div
        className="week-grid"
        aria-label={`GitHub activity over ${weeks.length} weeks`}
      >
        {weeks.map((week) => (
          <div key={week[0].date}>
            {week.map(({ date, count }) => (
              <i
                key={date}
                title={`${date} · ${count} contributions`}
                style={{
                  opacity: count
                    ? Math.min(1, 0.2 + Math.sqrt(count) / 8)
                    : undefined,
                }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="activity-total">
        <strong>{number.format(activity.totalContributions)}</strong>{" "}
        contributions this past year · {weeks.length} weeks shown
      </div>
      <Link href="/skills/" className="shell-label">
        <span>$</span> cat skills.txt ↗
      </Link>
      <dl>
        {skills.map(({ category, items }) => (
          <div key={category}>
            <dt>{category}</dt>
            <dd>{items.join(" · ")}</dd>
          </div>
        ))}
      </dl>
    </aside>
  );
}
