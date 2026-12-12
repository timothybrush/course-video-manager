import { expect, it } from "vitest";
import { render } from "vitest-browser-react";
import { TYPE } from "./teleprompter-settings";
import { TimelineGlass } from "./timeline-glass";
import type { TimelineLine } from "./timeline-lines";

const line = (type: TimelineLine["type"], id: string): TimelineLine => ({
  type,
  id,
  text: `The words of ${id}`,
  comments: [],
});

const LINES: readonly TimelineLine[] = [
  line("chapter", "Intro"),
  ...Array.from({ length: 12 }, (_, i) => line("clip", `clip ${i + 1}`)),
  ...Array.from({ length: 12 }, (_, i) =>
    line("clip-mockup", `mockup ${i + 1}`)
  ),
];

const glass = (
  insertionAnchorId: string | null,
  lines: readonly TimelineLine[] = LINES
) => (
  <div style={{ position: "relative", width: 1024, height: 500 }}>
    <TimelineGlass lines={lines} insertionAnchorId={insertionAnchorId} />
  </div>
);

const READ_LINE = (500 * TYPE.readLine) / 100;

const pressReset = () =>
  window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));

it("opens at the insertion point, follows it, and reset returns to it", () => {
  const screen = render(glass("clip 12"));
  const top = screen.container.getBoundingClientRect().top;
  const bottomOf = (id: string) =>
    Array.from(screen.container.querySelectorAll("[data-timeline-line]"))
      .find((row) => row.textContent === `The words of ${id}`)
      ?.getBoundingClientRect().bottom ?? Number.NaN;
  const expectReadLineUnder = (id: string) =>
    expect(Math.abs(bottomOf(id) - top - READ_LINE)).toBeLessThan(2);
  const scroller = screen.container.querySelector("[data-timeline-scroller]");

  expectReadLineUnder("clip 12");

  screen.rerender(glass("mockup 6"));
  expectReadLineUnder("mockup 6");

  screen.rerender(glass("new clip"));
  expectReadLineUnder("mockup 6");

  const withNewClip = LINES.flatMap((row) =>
    row.id === "mockup 6" ? [row, line("clip", "new clip")] : [row]
  );
  screen.rerender(glass("new clip", withNewClip));
  expectReadLineUnder("new clip");

  scroller?.scrollTo({ top: 0 });
  pressReset();
  expectReadLineUnder("new clip");

  screen.rerender(glass(null, withNewClip));
  expect(scroller?.scrollTop).toBe(0);
});
