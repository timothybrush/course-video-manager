import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { teleprompterSession } from "./teleprompter-session";
import { TeleprompterGlass } from "./teleprompter-glass";

const render = (glass: teleprompterSession.Glass) =>
  renderToStaticMarkup(<TeleprompterGlass glass={glass} />);

const SETUP = "- [ ] Open the **cohort** repo";

const LINES: teleprompterSession.Content["timeline"] = [
  { type: "chapter", id: "ch1", text: "Intro", comments: ["Keep it short"] },
  { type: "clip", id: "c1", text: "Hello again.", comments: [] },
  {
    type: "clip-mockup",
    id: "m1",
    text: "So what is a type?",
    comments: ["Point at the diagram"],
  },
  { type: "chapter", id: "ch2", text: "Generics", comments: [] },
  { type: "clip-mockup", id: "m2", text: "Now for generics.", comments: [] },
];

const inOrder = (html: string, texts: string[]) => {
  const at = texts.map((t) => html.indexOf(t));
  expect(at.every((i) => i >= 0)).toBe(true);
  expect(at).toEqual([...at].sort((a, b) => a - b));
};

describe("TeleprompterGlass", () => {
  it("pins the Setup Instructions above the Suggestion", () => {
    const html = render({
      setupInstructions: SETUP,
      body: {
        kind: "suggestion",
        suggestion: { id: 1, text: "Say this next.", previousClips: [] },
      },
    });
    expect(html).toContain("data-setup-instructions");
    inOrder(html, ["cohort", "Say this next."]);
  });

  it("pins the Setup Instructions above the timeline, Clips and Clip Mockups under their Chapter headings", () => {
    const html = render({
      setupInstructions: SETUP,
      body: { kind: "timeline", lines: LINES, insertionAnchorId: "c1" },
    });
    inOrder(html, [
      "cohort",
      "Intro",
      "Hello again.",
      "So what is a type?",
      "Generics",
      "Now for generics.",
    ]);
    expect(html.match(/data-timeline-line="chapter"/g)).toHaveLength(2);
    expect(html.match(/data-timeline-line="clip(-mockup)?"/g)).toHaveLength(3);
  });

  it("shows each Clip Mockup Comment under its line or Chapter", () => {
    const html = render({
      setupInstructions: null,
      body: { kind: "timeline", lines: LINES, insertionAnchorId: "c1" },
    });
    inOrder(html, [
      "Intro",
      "Keep it short",
      "So what is a type?",
      "Point at the diagram",
      "Generics",
    ]);
    expect(html.match(/data-timeline-comment/g)).toHaveLength(2);
  });

  it("leaves the pinned block out when there are no Setup Instructions", () => {
    const html = render({
      setupInstructions: null,
      body: {
        kind: "suggestion",
        suggestion: { id: 1, text: "Say this next.", previousClips: [] },
      },
    });
    expect(html).not.toContain("data-setup-instructions");
    expect(html).toContain("Say this next.");
  });

  it("shows the empty state's message below the Setup Instructions", () => {
    const html = render({
      setupInstructions: SETUP,
      body: { kind: "empty", message: "The timeline is empty." },
    });
    inOrder(html, ["cohort", "The timeline is empty."]);
  });

  it("shows an empty state alone when there is nothing to pin", () => {
    const html = render({
      setupInstructions: null,
      body: {
        kind: "empty",
        message: "No Setup Instructions, and no Suggestion yet.",
      },
    });
    expect(html).not.toContain("data-setup-instructions");
    expect(html).toContain("No Setup Instructions, and no Suggestion yet.");
  });
});
