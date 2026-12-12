import { expect, it } from "vitest";
import { mergeTimeline } from "@cvm/core/lib/timeline";
import { buildTimelineLines } from "./timeline-lines";

const comment = (
  body: string,
  parent: { clipMockupId?: string; chapterId?: string }
) => ({ clipMockupId: null, chapterId: null, body, ...parent });

it("interleaves Clips' words and Clip Mockups' lines under their Chapters in the shared order, Comments with their owner", () => {
  const lines = buildTimelineLines({
    timeline: mergeTimeline({
      clips: [
        { id: "c2", order: "a5", text: " Now for generics. " },
        { id: "c1", order: "a2", text: "So what is a type?" },
      ],
      chapters: [
        { id: "ch2", order: "a4", name: "Generics" },
        { id: "ch1", order: "a1", name: "Intro" },
      ],
      clipMockups: [
        { id: "m0", order: "a0", line: "Welcome." },
        { id: "m1", order: "a3", line: "Types are sets." },
        { id: "m2", order: "a6", line: "Watch this." },
      ],
    }),
    comments: [
      comment("Keep it short", { chapterId: "ch1" }),
      comment("Point at it", { clipMockupId: "m1" }),
      comment("Then pause", { clipMockupId: "m1" }),
    ],
  });

  expect(lines).toEqual([
    { type: "clip-mockup", id: "m0", text: "Welcome.", comments: [] },
    { type: "chapter", id: "ch1", text: "Intro", comments: ["Keep it short"] },
    { type: "clip", id: "c1", text: "So what is a type?", comments: [] },
    {
      type: "clip-mockup",
      id: "m1",
      text: "Types are sets.",
      comments: ["Point at it", "Then pause"],
    },
    { type: "chapter", id: "ch2", text: "Generics", comments: [] },
    { type: "clip", id: "c2", text: "Now for generics.", comments: [] },
    { type: "clip-mockup", id: "m2", text: "Watch this.", comments: [] },
  ]);
});
