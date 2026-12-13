"use client";

import { useEffect, useRef } from "react";

const CHARACTERS = "ABCEGKRSXZ0235689";
const COLORS = ["#2b5bff", "#da5cff"];
const FRAME_INTERVAL = 1000 / 24;

function drawStream(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsed: number,
) {
  const compact = width < 640;
  const columns = compact ? 24 : Math.min(72, Math.floor(width / 18));
  const rows = compact ? 2 : 3;
  const phase = elapsed / 1000;
  context.clearRect(0, 0, width, height);
  context.font = `700 ${compact ? 11 : 15}px ui-monospace, monospace`;
  context.textAlign = "center";

  for (let stream = 0; stream < 4; stream++) {
    context.fillStyle = COLORS[stream % COLORS.length];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const position = (column + (phase * 3 + stream * 0.27 + row * 0.33) % 1) / columns;
        const x = width * (position * 1.12 - 0.045);
        const spread = (stream - 1.5) * height * 0.21 * Math.sin(position * Math.PI);
        const curve = height * (-0.26 * Math.cos(position * Math.PI) + 0.05 * position);
        const y = height * 0.52 + curve + spread + (row - (rows - 1) / 2) * 17;
        const spark = (Math.sin(column * 0.28 + phase * 3 - stream * 0.9) + 1) / 2;
        const fade = Math.sin(Math.PI * position);
        const glyphIndex = (column * 11 + row * 3 + stream * 7 + Math.floor(phase * 3)) % CHARACTERS.length;
        context.globalAlpha = Math.max(0, fade * (0.13 + spark * 0.52) / (row + 1));
        context.fillText(CHARACTERS[glyphIndex], x, y);
      }
    }
  }
  context.globalAlpha = 1;
}

export default function AsciiStreamCanvas({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastPaint = 0;

    function tick(now: number) {
      frameId = window.requestAnimationFrame(tick);
      if (now - lastPaint < FRAME_INTERVAL) return;
      elapsed.current += lastPaint === 0 ? 0 : Math.min(now - lastPaint, FRAME_INTERVAL * 2);
      lastPaint = now;
      if (context) drawStream(context, width, height, elapsed.current);
    }

    function syncAnimation() {
      const shouldPlay = visible && !document.hidden && !paused && !reduceMotion.matches;
      if (shouldPlay && !frameId) {
        frameId = window.requestAnimationFrame(tick);
      } else if (!shouldPlay && frameId) {
        window.cancelAnimationFrame(frameId);
        frameId = 0;
        lastPaint = 0;
      }
    }

    const resize = new ResizeObserver(([entry]) => {
      if (!entry) return;
      ({ width, height } = entry.contentRect);
      const scale = Math.min(window.devicePixelRatio || 1, width < 640 ? 1.25 : 1.5);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
      drawStream(context, width, height, elapsed.current);
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      syncAnimation();
    });

    resize.observe(canvas);
    visibility.observe(canvas);
    document.addEventListener("visibilitychange", syncAnimation);
    reduceMotion.addEventListener("change", syncAnimation);

    return () => {
      window.cancelAnimationFrame(frameId);
      resize.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", syncAnimation);
      reduceMotion.removeEventListener("change", syncAnimation);
    };
  }, [paused]);

  return <canvas ref={ref} className="absolute size-full" data-xpay-ascii="" aria-hidden="true" />;
}
