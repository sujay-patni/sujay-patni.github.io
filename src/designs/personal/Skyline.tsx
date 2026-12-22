"use client";

import { useEffect, useRef } from "react";

// A deterministic city silhouette. Only the train moves, on its own CSS layer.
function draw(
  canvas: HTMLCanvasElement,
  train: HTMLCanvasElement,
  mobile: boolean,
) {
  const w = mobile ? 850 : 1680,
    H = 1050;
  if (canvas.dataset.w === String(w)) return;
  canvas.dataset.w = String(w);
  canvas.width = w;
  const c = canvas.getContext("2d");
  if (!c) return;
  let seed = 1225;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const box = (
    x: number,
    y: number,
    a: number,
    b: number,
    color: string | CanvasGradient,
  ) => {
    c.fillStyle = color;
    c.fillRect(x, y, a, b);
  };
  const grad = c.createLinearGradient(0, 0, 0, H);
  [
    "#000000",
    "#020713",
    "#061736",
    "#123b7b",
    "#286fca",
    "#adc6e0",
    "#172f54",
    "#000000",
  ].forEach((col, i) =>
    grad.addColorStop([0, 0.16, 0.35, 0.5, 0.61, 0.693, 0.79, 0.965][i], col),
  );
  box(0, 0, w, H, grad);
  for (let i = 0; i < w * 1.8; i++) {
    const x = rand() * w,
      y = rand() * 640;
    box(
      x,
      y,
      rand() * 1.9 + 0.3,
      1.5,
      "rgba(255,255,255," + rand() ** 5 * 0.8 + ")",
    );
  }
  for (let i = 0; i < 105; i++) {
    const x = rand() * w,
      y = 535 + rand() * 177;
    for (let j = 0; j < 60; j++)
      box(
        x + rand() * 190 - 95,
        y + rand() * 15,
        rand() * 124,
        rand() * 1.5,
        "#d9e4ff0b",
      );
  }
  for (let layer = 0; layer < 3; layer++) {
    let x = -32;
    while (x < w) {
      const bw = 18 + rand() * (38 + layer * 27),
        height = 22 + rand() ** 2 * (120 + layer * 46);
      const y =
        717 + layer * 63 - height * (0.47 + 1.12 * Math.abs((2 * x) / w - 1));
      const body = ["#4568a0", "#173765", "#07172f"][layer],
        shadow = ["#335588", "#102950", "#030d21"][layer];
      box(x, y, bw, 930 - y, body);
      box(x + bw * 0.67, y, bw * 0.33, 930 - y, shadow);
      box(x + bw * 0.22, y - 9, bw * 0.39, 10, body);
      if (rand() < 0.28) {
        box(x + 8, y - 40, 2, 41, shadow);
        box(x + 8, y - 42, 3, 3, "#ff655f");
      }
      for (let yy = y + 5; yy < 860; yy += 9) {
        box(x, yy, bw, 1, shadow);
        const lit = rand() < 0.14;
        for (let xx = x + 3; xx < x + bw - 5; xx += 7) {
          if (rand() < (lit ? 0.76 : 0.17))
            box(xx, yy + 2, 4, 3, rand() > 0.4 ? "#d8e6ffb0" : "#ffe1a791");
        }
      }
      x += bw + rand() * 17;
    }
  }
  box(0, 845, w, 23, "#02040c");
  box(0, 845, w, 2, "#9cadc5");
  for (let x = 0; x < w; x += 202) {
    box(x, 867, 35, 8, "#030611");
    box(x + 7, 867, 21, 122, "#030611");
  }
  for (let x = 0; x < w; x += 4) box(x, 900 + rand() * 35, 5, 125, "#01040c");
  const fade = c.createLinearGradient(0, 865, 0, 986);
  fade.addColorStop(0, "#0000");
  fade.addColorStop(1, "#000");
  box(0, 866, w, 200, fade);
  const t = train.getContext("2d");
  if (!t) return;
  for (let i = 0; i < 4; i++) {
    const x = i * 132;
    t.fillStyle = "#040b1b";
    t.beginPath();
    t.roundRect(x, 9, 130, 48, [i === 0 ? 22 : 5, i === 3 ? 25 : 5, 3, 3]);
    t.fill();
    t.fillStyle = "#c5d7e8";
    t.fillRect(x + 13, 8, 101, 2);
    for (let j = 0; j < 8; j++) {
      t.fillStyle = j % 3 ? "#fff1cb" : "#c4d4ec";
      t.fillRect(x + 11 + j * 14, 22, 11, 13);
    }
    t.fillStyle = "#3a5698";
    t.fillRect(x + 3, 40, 124, 3);
  }
  t.fillStyle = "#ffdfb2";
  t.fillRect(521, 38, 6, 5);
}

export default function Skyline() {
  const sky = useRef<HTMLCanvasElement>(null);
  const train = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const breakpoint = window.matchMedia("(max-width: 740px)");
    const render = () => {
      if (sky.current && train.current)
        draw(sky.current, train.current, breakpoint.matches);
    };
    render();
    breakpoint.addEventListener("change", render);
    return () => breakpoint.removeEventListener("change", render);
  }, []);
  return (
    <div className="city-art" aria-hidden="true">
      <canvas ref={sky} height="1050" />
      <canvas ref={train} width="530" height="58" />
    </div>
  );
}
