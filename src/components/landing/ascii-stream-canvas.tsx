"use client";

import { useEffect, useRef } from "react";

const CHARACTERS = "ABCEGKRSXZ0235689";
const FRAME_INTERVAL = 1000 / 24;
const MOTTO = "XPay Solutions For Your Business";

function drawStream(
  ctx: CanvasRenderingContext2D, width: number, height: number, elapsed: number,
  colors: string[], pointer: number,
) {
  const compact = width < 640;
  const count = compact ? 5 : 9;
  const spacing = compact ? 11 : 14;
  const phase = elapsed / 1000;
  ctx.clearRect(0, 0, width, height);
  ctx.font = (compact ? "9" : "11") + "px ui-monospace, monospace";
  ctx.textAlign = "center";

  for (let lane = 0; lane < count; lane++) {
    const color = colors[lane % colors.length];
    const depth = lane / count;
    const spark = (phase * .12 + lane * .317) % 1;
    const bend = Math.sin(phase * .54 + lane) * .038;
    const y = (x: number) => {
      const t = x - .53;
      const fan = t * t * (1.2 + depth * 1.45);
      const lift = Math.exp(-80 * (pointer - x) ** 2) * .095;
      return height * (.87 - fan - t * (.24 + bend) + Math.sin(8 * x + lane * .45 + bend) * (.07 + depth * .07) - lift);
    };

    ctx.beginPath();
    for (let pos = 0; pos <= width + 10; pos += 10) ctx.lineTo(pos, y(pos / width));
    ctx.lineWidth = lane % 3 === 1 ? 1.25 : .6;
    ctx.strokeStyle = color;
    ctx.globalAlpha = lane % 3 === 1 ? .61 : .28;
    ctx.stroke();
    ctx.fillStyle = color;
    const offset = (phase * (21 + 34 * depth)) % spacing;
    for (let pos = offset, column = 0; pos <= width; pos += spacing, column++) {
      const x = pos / width;
      const arc = y(x);
      const light = Math.exp(-52 * (spark - x) ** 2);
      const sequence = column - Math.floor(phase * (21 + 34 * depth) / spacing) + lane * 31;
      const chars = lane === 0 ? MOTTO + "   " : CHARACTERS;
      const index = ((sequence % chars.length) + chars.length) % chars.length;
      ctx.globalAlpha = (.18 + light * .55) * (lane % 2 ? .65 : 1);
      ctx.fillText(chars[index], pos, arc - 4);
    }

    const cx = spark * width, cy = y(spark);
    ctx.globalAlpha = .9;
    const beam = ctx.createRadialGradient(cx, cy, 0, cx, cy, 11);
    beam.addColorStop(0, "#fffce0");
    beam.addColorStop(.11, color);
    beam.addColorStop(1, color + "00");
    ctx.fillStyle = beam;
    ctx.fillRect(cx - 15, cy - 15, 30, 30);
  }
  ctx.globalAlpha = 1;
}

export default function XPayFinancialDataStream({ paused }: { paused: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const tokens = getComputedStyle(canvas);
    const colors = ["--xpay-gold", "--xpay-lime", "--xpay-champagne"].map(name => tokens.getPropertyValue(name).trim());
    let visible = false;
    let target = -1;
    let pointer = -1;
    const move = (event: PointerEvent) => {
      if (visible && !paused && !reduceMotion.matches && event.pointerType === "mouse") {
        target = event.clientX / Math.max(1, width);
      }
    };
    let width = 0;
    let height = 0;
    let frameId = 0;
    let lastPaint = 0;

    function tick(now: number) {
      frameId = window.requestAnimationFrame(tick);
      if (now - lastPaint < FRAME_INTERVAL) return;
      elapsed.current += lastPaint === 0 ? 0 : Math.min(now - lastPaint, FRAME_INTERVAL * 2);
      lastPaint = now;
      pointer += (target - pointer) * .12;
      if (context) drawStream(context, width, height, elapsed.current, colors, pointer);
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
      drawStream(context, width, height, elapsed.current, colors, pointer);
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? false;
      syncAnimation();
    });

    resize.observe(canvas);
    window.addEventListener("pointermove", move, { passive: true });
    visibility.observe(canvas);
    document.addEventListener("visibilitychange", syncAnimation);
    reduceMotion.addEventListener("change", syncAnimation);

    return () => {
      window.cancelAnimationFrame(frameId);
      resize.disconnect();
      window.removeEventListener("pointermove", move);
      visibility.disconnect();
      document.removeEventListener("visibilitychange", syncAnimation);
      reduceMotion.removeEventListener("change", syncAnimation);
    };
  }, [paused]);

  return <canvas ref={ref} className="absolute size-full" data-xpay-ascii="" aria-hidden="true" />;
}
