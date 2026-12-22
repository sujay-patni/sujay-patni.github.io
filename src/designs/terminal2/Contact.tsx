"use client";

import { usePortfolioData } from "@/lib/portfolio-data";

export default function Contact({ large = false }: { large?: boolean }) {
  const { personal, config } = usePortfolioData();
  return (
    <footer id="contact" className={large ? "contact large" : "contact"}>
      <h2>Talk to me</h2>
      <a className="mail" href={`mailto:${personal.email}`}>{personal.email}</a>
      <div className="row">
        <a className="act" href={personal.github}>GitHub</a>
        <a className="act" href={personal.linkedin}>LinkedIn</a>
        {config.resume_path && <a className="act" href={config.resume_path} download={config.resume_download_name || true}>Download resume</a>}
      </div>
    </footer>
  );
}
