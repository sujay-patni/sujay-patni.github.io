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
        <small>Last {weeks.length} weeks</small>
      </a>
      <div
        className="week-grid"
        role="img"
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
        <p>
          <strong>{number.format(activity.totalContributionsAllTime)}</strong>{" "}
          contributions all time
        </p>
        <p>{number.format(activity.totalContributions)} in the past year</p>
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
