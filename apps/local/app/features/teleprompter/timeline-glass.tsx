import { useLayoutEffect, useRef } from "react";
import { ScriptMarkdown } from "./script-markdown";
import { TYPE, textStyle } from "./teleprompter-settings";
import type { TimelineLine } from "./timeline-lines";
import { useTeleprompterActions } from "./use-teleprompter-actions";

export function TimelineGlass(props: {
  lines: readonly TimelineLine[];
  insertionAnchorId: string | null;
}) {
  const { lines, insertionAnchorId } = props;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const anchor = lines.find((line) => line.id === insertionAnchorId);
  const nudge = TYPE.fontSize * TYPE.lineHeight * 3;

  const scrollToInsertionPoint = () => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    if (insertionAnchorId === null) {
      scroller.scrollTo({ top: 0 });
      return;
    }
    const row = anchorRef.current;
    if (!row) return;
    const insertionPoint =
      row.getBoundingClientRect().bottom - scroller.getBoundingClientRect().top;
    scroller.scrollTo({
      top:
        scroller.scrollTop +
        insertionPoint -
        (scroller.clientHeight * TYPE.readLine) / 100,
    });
  };

  useLayoutEffect(scrollToInsertionPoint, [insertionAnchorId, anchor?.text]);

  useTeleprompterActions({
    advance: () =>
      scrollerRef.current?.scrollBy({ top: nudge, behavior: "smooth" }),
    back: () =>
      scrollerRef.current?.scrollBy({ top: -nudge, behavior: "smooth" }),
    reset: scrollToInsertionPoint,
  });

  return (
    <div
      ref={scrollerRef}
      data-timeline-scroller
      className="absolute inset-0 overflow-y-auto [scrollbar-width:none]"
    >
      <div
        className="mx-auto pt-8"
        style={{ ...textStyle(), width: `${TYPE.measure}ch`, maxWidth: "92vw" }}
      >
        {lines.map((line) => (
          <div
            key={line.id}
            ref={line === anchor ? anchorRef : undefined}
            data-timeline-line={line.type}
            className={
              line.type === "chapter"
                ? "mb-6 mt-10 first:mt-0"
                : "mb-8 empty:mb-0"
            }
            style={line.type === "chapter" ? CHAPTER_STYLE : undefined}
          >
            {line.type === "chapter" ? (
              line.text
            ) : line.text === "" ? null : (
              <ScriptMarkdown>{line.text}</ScriptMarkdown>
            )}
            <Comments comments={line.comments} />
          </div>
        ))}
        <div style={{ height: "60vh" }} />
      </div>
    </div>
  );
}

const CHAPTER_STYLE: React.CSSProperties = {
  fontSize: `${TYPE.fontSize * 0.55}px`,
  lineHeight: 1.35,
  fontWeight: 600,
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  color: "var(--color-neutral-400)",
};

function Comments(props: { comments: readonly string[] }) {
  if (props.comments.length === 0) return null;
  return (
    <div
      className="mt-2 flex flex-col gap-1 border-l-2 border-amber-400/60 pl-3"
      style={{
        fontSize: `${TYPE.fontSize * TYPE.cueScale}px`,
        fontWeight: 400,
        lineHeight: 1.4,
        letterSpacing: 0,
        textTransform: "none",
        color: "var(--color-amber-300)",
      }}
    >
      {props.comments.map((body, i) => (
        <p key={i} data-timeline-comment className="whitespace-pre-wrap">
          {body}
        </p>
      ))}
    </div>
  );
}
