// Headings and opening lines settle out of random characters the first time they come into view.
import { calm } from "./letters";

const SIGNS = "0123456789#%&*+=<>/";
// Only letters in sentences, because a line can break after a sign.
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const any = (from: string) => from[(Math.random() * from.length) | 0];

/** Runs once for each of them inside `root`. Returns a function that stops it. */
export function decodeHeadings(root: HTMLElement) {
  if (calm()) return () => {};
  const restore = new Set<() => void>();

  function decode(heading: HTMLElement) {
    const nodes: { node: Text; text: string }[] = [];
    const walk = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) nodes.push({ node: walk.currentNode as Text, text: walk.currentNode.nodeValue ?? "" });
    const total = nodes.reduce((sum, { text }) => sum + text.length, 0), start = performance.now();
    // A number rolls for longer, so it reads as counting.
    const signs = heading.matches("p") ? LETTERS : SIGNS;
    const length = /\d/.test(nodes[0]?.text ?? "") ? 1100 : Math.min(1000, 300 + total * 14);
    let raf = 0;
    const finish = () => {
      cancelAnimationFrame(raf);
      nodes.forEach(({ node, text }) => (node.nodeValue = text));
      heading.removeAttribute("aria-label");
      restore.delete(finish);
    };
    const step = (now: number) => {
      const done = ((now - start) / length) * total;
      if (done >= total) return finish();
      let i = 0;
      for (const { node, text } of nodes) {
        node.nodeValue = text.replace(/[^\s,]/g, (c, at: number) => (i + at < done ? c : any(/\d/.test(c) ? "0123456789" : signs)));
        i += text.length;
      }
      raf = requestAnimationFrame(step);
    };
    if (!heading.matches("p")) heading.setAttribute("aria-label", nodes.map(({ text }) => text).join(""));
    restore.add(finish);
    step(start);
  }

  const watching = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (!isIntersecting) return;
    watching.unobserve(target);
    decode(target as HTMLElement);
  }), { rootMargin: "0px 0px -6% 0px" });
  root.querySelectorAll<HTMLElement>("h2:not(:has(button)), .lead").forEach((heading) => watching.observe(heading));
  return () => {
    watching.disconnect();
    restore.forEach((finish) => finish());
  };
}
