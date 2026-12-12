import { describe, expect, it } from "vitest";
import { fromPartial } from "@total-typescript/shoehorn";
import {
  formatSectionClock,
  sectionClockAt,
} from "@/features/animatic/animatic-section-clock";
import { segmentFrames } from "@/features/animatic/animatic-timeline";
import type {
  ClipMockupOnTimeline,
  ClipOnDatabase,
  FrontendId,
  TimelineItem,
} from "../clip-state-reducer";
import { editorRunTime } from "./editor-run-time";

const brand = <T extends string>(s: string): T => s as T;
const id = (s: string) => brand<FrontendId>(s);

const mockup = (name: string, durationSeconds: number): TimelineItem =>
  fromPartial<ClipMockupOnTimeline>({
    type: "clip-mockup",
    frontendId: id(name),
    durationSeconds,
    line: "",
  });

const clip = (name: string, seconds: number): TimelineItem =>
  fromPartial<ClipOnDatabase>({
    type: "on-database",
    frontendId: id(name),
    sourceStartTime: 5,
    sourceEndTime: 5 + seconds,
  });

const ITEMS = [mockup("m1", 2), clip("c1", 10), mockup("m2", 4)];
const sectionAround = { framesBefore: 900, totalFrames: 1800 };
const m1Frames = segmentFrames(2).durationInFrames;
const m2Frames = segmentFrames(4).durationInFrames;

describe("editorRunTime", () => {
  it("adds the Video's Clips and Clip Mockups to the Videos around it", () => {
    expect(
      editorRunTime({
        items: ITEMS,
        sectionAround,
        currentClipId: id("c1"),
        currentTimeInClip: 3,
      })
    ).toEqual({
      runTime: {
        framesBefore: 900,
        totalFrames: 1800 + m1Frames + 300 + m2Frames,
      },
      frame: m1Frames + 90,
    });
  });

  it("never runs past the item on screen", () => {
    expect(
      editorRunTime({
        items: ITEMS,
        sectionAround,
        currentClipId: id("m1"),
        currentTimeInClip: 99,
      }).frame
    ).toBe(m1Frames);
  });

  it("stands at the start with nothing on screen", () => {
    expect(
      editorRunTime({
        items: ITEMS,
        sectionAround,
        currentClipId: undefined,
        currentTimeInClip: 4,
      }).frame
    ).toBe(0);
  });

  it("reads as the time left at the speed the author watches at", () => {
    const at = editorRunTime({
      items: [clip("c1", 60)],
      sectionAround: { framesBefore: 0, totalFrames: 1800 },
      currentClipId: id("c1"),
      currentTimeInClip: 0,
    });
    expect(formatSectionClock(sectionClockAt({ ...at, playbackRate: 2 }))).toBe(
      "1:00 left"
    );
  });
});
