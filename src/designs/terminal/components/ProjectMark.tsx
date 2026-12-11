import Image from "next/image";
import { FileText, Terminal } from "lucide-react";
import type { ProjectItem } from "@/types/portfolio";

export default function ProjectMark({ project, large = false }: { project: ProjectItem; large?: boolean }) {
  const size = large ? 64 : 44;
  const Symbol = project.slug === "notion-sync" ? FileText : Terminal;
  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-accent-2)] ${large ? "size-16" : "size-11"}`}
      aria-hidden="true"
    >
      {project.logo ? (
        <Image src={project.logo} alt="" width={size} height={size} className="size-full object-cover" />
      ) : (
        <Symbol size={large ? 28 : 20} />
      )}
    </span>
  );
}
