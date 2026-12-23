"use client";

import { usePortfolioData } from "@/lib/portfolio-data";

export default function Contact() {
  const { personal, config } = usePortfolioData();
  return (
    <footer id="contact" className="contact">
      <h2>Talk to me</h2>
      <p className="reach">
        <a href={`mailto:${personal.email}`}>{personal.email}</a>
        {personal.phone && <a href={`tel:${personal.phone.replace(/[^+\d]/g, "")}`}>{personal.phone}</a>}
        {personal.location && <span>{personal.location}</span>}
      </p>
      <div className="row">
        {config.resume_path && <a className="act main" href={config.resume_path} target="_blank" rel="noopener">View resume</a>}
        {config.resume_path && <a className="act" href={config.resume_path} download={config.resume_download_name || true}>Download resume</a>}
        <a className="act" href={personal.github}>GitHub</a>
        <a className="act" href={personal.linkedin}>LinkedIn</a>
      </div>
    </footer>
  );
}
