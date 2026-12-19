import type { ScreenAssistantView, ScreenInkMark } from "@openbot/contracts/ipc";
import { NO_SPACE_SCRIPT } from "@openbot/ui/utils";
import { createEffect, createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { ComputerUseAgentCursor } from "../computer-use/ComputerUseAgentCursor";
import { screenInkPort } from "./screen-ink-port";
import { type ReplyScene, replyPlacement, replySpace, roomBesideTarget } from "./screen-reply-placement";
import "./screen-ink.css";

type Drawing = CanvasRenderingContext2D;

function palette(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(`--openbot-${name}`).trim();
}

function clock(ctx: Drawing, diameter: number, mark: ScreenInkMark) {
  const radius = diameter / 2;
  ctx.translate(radius, radius);
  ctx.fillStyle = mark.fill ?? palette("paper");
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  const face = mark.color ?? palette("paper-text");
  ctx.strokeStyle = face;
  ctx.lineWidth = mark.stroke ?? Math.max(1, radius * 0.015);
  if (mark.stroke !== 0) ctx.stroke();
  ctx.lineCap = "butt";
  for (let i = 0; i < 60; i++) {
    ctx.lineWidth = radius * (i % 5 ? 0.012 : 0.042);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.92);
    ctx.lineTo(0, -radius * (i % 5 ? 0.86 : 0.74));
    ctx.stroke();
    ctx.rotate(Math.PI / 30);
  }
  const time = new Date();
  const hand = (angle: number, length: number, width: number, color: string) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = radius * width;
    ctx.beginPath();
    ctx.moveTo(0, radius * 0.09);
    ctx.lineTo(0, -length * radius);
    ctx.stroke();
    ctx.restore();
  };
  hand(((time.getHours() + time.getMinutes() / 60) * Math.PI) / 6, 0.53, 0.083, face);
  hand(((time.getMinutes() + time.getSeconds() / 60) * Math.PI) / 30, 0.81, 0.053, face);
  const angle = (time.getSeconds() * Math.PI) / 30;
  const red = palette("file-red");
  hand(angle, 0.66, 0.021, red);
  ctx.rotate(angle);
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.arc(0, -radius * 0.66, radius * 0.065, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.041, 0, Math.PI * 2);
  ctx.fill();
}

const words = new Intl.Segmenter(undefined, { granularity: "word" });

function labelLines(ctx: Drawing, text: string, width: number) {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    if (ctx.measureText(paragraph).width <= width) {
      lines.push(paragraph);
      continue;
    }
    let line = "";
    for (const { segment } of words.segment(paragraph)) {
      const pieces = ctx.measureText(segment).width > width ? Array.from(segment) : [segment];
      for (const piece of pieces) {
        if (line && ctx.measureText(line + piece).width > width) {
          lines.push(line.trimEnd());
          line = "";
        }
        line += line ? piece : piece.trimStart();
      }
    }
    if (line) lines.push(line);
  }
  return lines;
}

function label(ctx: Drawing, mark: ScreenInkMark, x: number, y: number, dx: number, width: number, height: number) {
  const size = mark.size ?? 19;
  ctx.font = `500 ${size}px ${palette("font-sans")}`;
  ctx.textBaseline = "top";
  const padding = mark.fill && mark.text ? size * 0.5 : 0;
  let left = padding;
  if (mark.kind === "check") left += size * 1.52;
  const available = Math.min(width, Math.max(dx, size * 12));
  const lines = mark.text ? labelLines(ctx, mark.text, Math.max(size, available - left - padding)) : [];
  const step = size * 1.31;
  const length = Math.max(0, ...lines.map((line) => ctx.measureText(line).width)) + left + padding;
  const blockHeight = step * Math.max(lines.length, 1) + padding * 1.7;
  ctx.translate(Math.min(0, width - x - length), Math.min(0, height - y - blockHeight));
  if (mark.fill && mark.text) {
    ctx.fillStyle = mark.fill;
    ctx.beginPath();
    ctx.roundRect(0, 0, length, blockHeight, size * 0.5);
    ctx.fill();
  }
  if (mark.kind === "check") {
    ctx.lineWidth = Math.max(2, size * 0.12);
    ctx.translate(padding, padding);
    ctx.beginPath();
    if (mark.checked) {
      ctx.strokeStyle = palette("success");
      ctx.moveTo(0, size * 0.53);
      ctx.lineTo(size * 0.34, size * 0.87);
      ctx.lineTo(size * 0.97, size * 0.14);
    } else {
      ctx.strokeStyle = palette("paper-text-dim");
      ctx.arc(size * 0.49, size * 0.5, size * 0.41, 0, Math.PI * 2);
    }
    ctx.stroke();
    ctx.translate(-padding, -padding);
    if (!mark.text) return;
  }
  if (!mark.fill) {
    ctx.shadowColor = palette("shadow-popover-ambient");
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
  }
  ctx.fillStyle = mark.color ?? palette("text-on-accent");
  for (const [i, line] of lines.entries()) ctx.fillText(line, left, padding + i * step);
}

function shapeLabel(ctx: Drawing, mark: ScreenInkMark, dx: number, dy: number) {
  if (!mark.text) return;
  const space = mark.kind === "ellipse" ? 0.71 : 0.91;
  const width = Math.abs(dx) * space;
  const height = Math.abs(dy) * space;
  if (width < 1 || height < 1) return;
  let size = mark.size ?? 19;
  ctx.font = `500 ${size}px ${palette("font-sans")}`;
  const lines = labelLines(ctx, mark.text, width);
  if (!lines.length) return;
  size = Math.min(size, height / (1.22 * lines.length));
  ctx.font = `500 ${size}px ${palette("font-sans")}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = mark.color && mark.color !== mark.fill ? mark.color : palette("text-on-accent");
  for (const [index, line] of lines.entries())
    ctx.fillText(line, dx / 2, dy / 2 + (index - (lines.length - 1) / 2) * size * 1.22, width);
}

function drawTarget(ctx: Drawing, mark: ScreenInkMark) {
  const ring = mark.kind === "ring";
  const radius = (mark.size ?? (ring ? 54 : 13)) / 2;
  ctx.fillStyle = ctx.strokeStyle;
  if (!ring) {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 7, 0, Math.PI * 2);
    ctx.globalAlpha = 0.22;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.save();
  ctx.strokeStyle = palette("text-on-accent");
  ctx.lineWidth = ring ? (mark.stroke || 3) + 2 : 4;
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1;
  ctx.shadowColor = palette("media-control-scrim");
  ctx.stroke();
  ctx.restore();
  if (ring) {
    ctx.lineWidth = mark.stroke || 3;
    ctx.stroke();
  } else ctx.fill();
}

function paintMark(ctx: Drawing, mark: ScreenInkMark, width: number, height: number) {
  const x = (mark.x * width) / 1000;
  const y = (mark.y * height) / 1000;
  const dx = ((mark.x2 ?? 1000) * width) / 1000 - x;
  const dy = ((mark.y2 ?? 1000) * height) / 1000 - y;
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = mark.stroke || 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = mark.color ?? palette("accent");
  if (mark.kind === "label" || mark.kind === "check") label(ctx, mark, x, y, dx, width, height);
  else if (mark.kind === "point" || mark.kind === "ring") drawTarget(ctx, mark);
  else if (mark.kind === "clock") {
    const diameter = Math.max(1, Math.min(Math.abs(dx), Math.abs(dy)));
    ctx.translate((dx - diameter) / 2, (dy - diameter) / 2);
    clock(ctx, diameter, mark);
  } else {
    ctx.beginPath();
    if (mark.kind === "box") ctx.roundRect(0, 0, dx, dy, Math.min(14, Math.abs(dx) / 4, Math.abs(dy) / 4));
    else if (mark.kind === "ellipse")
      ctx.ellipse(dx / 2, dy / 2, Math.abs(dx) / 2, Math.abs(dy) / 2, 0, 0, Math.PI * 2);
    else {
      const points = (mark.points ?? []).map(([a, b]) => ({
        x: ((a ?? 0) * width) / 1000 - x,
        y: ((b ?? 0) * height) / 1000 - y,
      }));
      ctx.moveTo(0, 0);
      const [first, second] = points;
      if (mark.kind === "arrow" && first && second) ctx.bezierCurveTo(first.x, first.y, second.x, second.y, dx, dy);
      else if (mark.kind === "arrow" && first) ctx.quadraticCurveTo(first.x, first.y, dx, dy);
      else {
        for (const point of points) ctx.lineTo(point.x, point.y);
        if (mark.x2 !== undefined && mark.y2 !== undefined) ctx.lineTo(dx, dy);
      }
      if (mark.kind === "arrow") {
        ctx.shadowBlur = 3;
        ctx.shadowOffsetY = 1;
        ctx.shadowColor = palette("media-control-scrim");
        const previous = second ?? first ?? { x: 0, y: 0 };
        const angle = Math.atan2(dy - previous.y, dx - previous.x);
        const length = Math.max(9, ctx.lineWidth * 3.5);
        for (const side of [angle - 0.44, angle + 0.44]) {
          ctx.moveTo(dx, dy);
          ctx.lineTo(dx - length * Math.cos(side), dy - length * Math.sin(side));
        }
      }
    }
    if (mark.fill) {
      ctx.fillStyle = mark.fill;
      ctx.fill();
    }
    if (mark.stroke !== 0) ctx.stroke();
    if (mark.kind === "box" || mark.kind === "ellipse") shapeLabel(ctx, mark, dx, dy);
  }
  ctx.restore();
}

function InkDrawing(props: { marks: readonly ScreenInkMark[] }) {
  let canvas!: HTMLCanvasElement;
  createEffect(
    () => props.marks,
    (marks) => {
      const paint = () => {
        const { innerWidth: width, innerHeight: height, devicePixelRatio: scale } = window;
        const pixelsWide = Math.round(width * scale);
        const pixelsHigh = Math.round(height * scale);
        if (canvas.width !== pixelsWide) canvas.width = pixelsWide;
        if (canvas.height !== pixelsHigh) canvas.height = pixelsHigh;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        ctx.clearRect(0, 0, width, height);
        for (const mark of marks) paintMark(ctx, mark, width, height);
      };
      paint();
      window.addEventListener("resize", paint);
      const timer = marks.some((mark) => mark.kind === "clock") ? setInterval(paint, 1000) : undefined;
      return () => {
        clearInterval(timer);
        window.removeEventListener("resize", paint);
      };
    },
  );
  return <canvas ref={canvas} />;
}

function fitReply(box: HTMLDivElement, width: number, height: number, size: number, dense = false) {
  const minimum = dense ? 8 : 10;
  box.toggleAttribute("data-dense", dense);
  box.style.maxWidth = `${width}px`;
  box.style.maxHeight = `${height}px`;
  box.style.fontSize = `${size}px`;
  while (box.scrollHeight > box.clientHeight + 1 && size > minimum) {
    size = Math.max(minimum, Math.min(size - 1, Math.floor(size * Math.sqrt(height / box.scrollHeight))));
    box.style.fontSize = `${size}px`;
  }
  if (box.scrollHeight > box.clientHeight + 1) return false;
  if (!dense && box.offsetWidth >= width - 1) {
    const range = document.createRange();
    range.selectNodeContents(box);
    const compactWidth = Math.ceil(range.getBoundingClientRect().width + 2 * size);
    if (compactWidth < width) {
      const before = box.scrollHeight;
      box.style.maxWidth = `${compactWidth}px`;
      if (box.scrollHeight > before + 1) box.style.maxWidth = `${width}px`;
    }
  }
  return true;
}

const MAX_WORD_STEPS = 60;

function splitReplyToken(token: string) {
  if (!NO_SPACE_SCRIPT.test(token)) return [token];
  const parts: string[] = [];
  let start = 0;
  let previous = "";
  for (const { index, segment, isWordLike } of words.segment(token)) {
    if (!isWordLike) continue;
    if (previous && (NO_SPACE_SCRIPT.test(previous) || NO_SPACE_SCRIPT.test(segment))) {
      parts.push(token.slice(start, index));
      start = index;
    }
    previous = segment;
  }
  parts.push(token.slice(start));
  return parts;
}

function replyWords(text: string) {
  const parts = (text.match(/\s*\S+\s*/gu) ?? [text]).flatMap(splitReplyToken);
  const items = [{ text: parts[0] ?? text, start: 0 }];
  const stride = Math.ceil(parts.length / MAX_WORD_STEPS);
  let beats = 0;
  for (let index = 1; index < parts.length; index += stride) {
    const previous = parts[index - 1] ?? "";
    beats += /[.!?…。！？][\p{Pe}\p{Pf}"']*\s*$/u.test(previous) ? 2 : /[,;:،，、：；]\s*$/u.test(previous) ? 1.5 : 1;
    items.push({ text: parts.slice(index, index + stride).join(""), start: beats });
  }
  return { items, beats: Math.max(1, beats) };
}

function InkReply(props: { scene: ReplyScene; bounds: { width: number; height: number } }) {
  const text = createMemo(() => props.scene.reply.text);
  const reveal = createMemo(() => replyWords(text()));
  let box!: HTMLDivElement;
  let space: ReturnType<typeof replySpace>;
  let compact = false;
  const place = () => {
    const { x, y, coversTarget } = replyPlacement(space, { width: box.offsetWidth, height: box.offsetHeight });
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
    return coversTarget;
  };
  onSettled(() => {
    const observer = new ResizeObserver(place);
    observer.observe(box);
    return () => observer.disconnect();
  });
  createEffect(
    () => ({
      space: replySpace(props.scene, props.bounds),
      text: text(),
      size: props.scene.reply.size,
    }),
    (current, previous) => {
      space = current.space;
      const { text, size } = current;
      const fitScreen = () => {
        const width = Math.min(space.area.width, (text.length > 420 ? 42 : text.length > 120 ? 32 : 25) * size);
        if (!fitReply(box, width, space.maxHeight, size)) fitReply(box, space.area.width, space.maxHeight, size, true);
      };
      if (
        compact ||
        previous?.text !== text ||
        previous.size !== size ||
        previous.space.area.width !== space.area.width ||
        previous.space.maxHeight !== space.maxHeight
      ) {
        fitScreen();
        compact = false;
      }
      if (!place()) return;
      const room = roomBesideTarget(space, size);
      if (!room) return;
      compact = fitReply(box, room.width, room.height, size);
      if (!compact) fitScreen();
      place();
    },
  );
  return (
    <div
      ref={box}
      class="screen-ink-reply"
      dir="auto"
      data-tinted={props.scene.reply.color ? "" : undefined}
      style={{ "--reply-color": props.scene.reply.color ?? undefined, "--reply-beats": reveal().beats }}
    >
      <For each={reveal().items}>{(word) => <span style={{ "--word-start": word.start }}>{word.text}</span>}</For>
    </div>
  );
}

export function ScreenInkSurface() {
  const [view, setView] = createSignal<ScreenAssistantView | null>(null);
  const viewport = () => ({ width: window.innerWidth, height: window.innerHeight });
  const [bounds, setBounds] = createSignal(viewport());
  const drawing = createMemo(() => {
    const marks = view()?.marks.filter((mark) => mark.kind !== "pointer");
    return marks?.length ? marks : undefined;
  });
  const cursor = () => view()?.marks.find((mark) => mark.kind === "pointer");
  const preview = () => cursor()?.id === "target";
  onSettled(() => {
    const resize = () => {
      setBounds(viewport());
    };
    window.addEventListener("resize", resize);
    const screenAsk = screenInkPort();
    let pending = true;
    const unlisten = screenAsk.onAssistantView((value) => {
      pending = false;
      setView(value);
    });
    void screenAsk
      .takeInk()
      .then((value) => {
        if (pending) setView(value);
      })
      .catch(unlisten);
    return () => {
      pending = false;
      window.removeEventListener("resize", resize);
      unlisten();
    };
  });
  const scene = createMemo(() => {
    const state = view();
    return state?.reply ? { ...state, reply: state.reply } : undefined;
  });
  return (
    <div class="screen-ink" inert>
      <Show when={drawing()}>{(marks) => <InkDrawing marks={marks()} />}</Show>
      <Show when={cursor()}>
        {(point) => (
          <ComputerUseAgentCursor
            x={(point().x * bounds().width) / 1000}
            y={(point().y * bounds().height) / 1000}
            rapid={preview()}
            name={point().text}
            color={point().color}
          />
        )}
      </Show>
      <Show when={scene()}>{(current) => <InkReply scene={current()} bounds={bounds()} />}</Show>
    </div>
  );
}
