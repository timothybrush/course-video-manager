import { fromPartial } from "@total-typescript/shoehorn";
import { expect, it } from "vitest";
import type { FrontendId, TimelineItem } from "./clip-state-reducer";
import { getInsertionAnchorId } from "./insertion-anchor";

const brand = <T extends string>(s: string): T => s as T;
const id = (s: string) => brand<FrontendId>(s);

const clip = (name: string, extra: { shouldArchive?: boolean } = {}) =>
  fromPartial<TimelineItem>({
    type: "on-database",
    frontendId: id(name),
    databaseId: `db-${name}`,
    ...extra,
  });
const take = (name: string) =>
  fromPartial<TimelineItem>({
    type: "optimistically-added",
    frontendId: id(name),
  });
const chapter = (name: string) =>
  fromPartial<TimelineItem>({
    type: "chapter-on-database",
    frontendId: id(name),
    databaseId: `db-${name}`,
  });
const mockup = (name: string) =>
  fromPartial<TimelineItem>({
    type: "clip-mockup",
    frontendId: id(name),
    clipMockupId: `db-${name}`,
  });

const items = [
  mockup("m0"),
  chapter("A"),
  clip("c1"),
  clip("gone", { shouldArchive: true }),
  mockup("m1"),
  mockup("m2"),
];

it("follows the insertion point from item to item, Clip Mockups included", () => {
  expect(getInsertionAnchorId(items, { type: "start" })).toBeNull();
  expect(
    getInsertionAnchorId(items, {
      type: "after-chapter",
      frontendChapterId: id("A"),
    })
  ).toBe("db-A");
  expect(
    getInsertionAnchorId(items, {
      type: "after-clip",
      frontendClipId: id("c1"),
    })
  ).toBe("db-c1");
  expect(
    getInsertionAnchorId(items, {
      type: "after-clip-mockup",
      frontendClipMockupId: id("m1"),
    })
  ).toBe("db-m1");
});

it("at the end, is the last Clip still there, above the Clip Mockups that end the Video", () => {
  expect(getInsertionAnchorId(items, { type: "end" })).toBe("db-c1");
});

it("holds on the item above a Take until the Take is a saved Clip", () => {
  const afterTake = {
    type: "after-clip",
    frontendClipId: id("take"),
  } as const;
  const filming = [clip("c1"), mockup("m1"), take("take"), mockup("m2")];
  const saved = [clip("c1"), mockup("m1"), clip("take"), mockup("m2")];

  expect(getInsertionAnchorId(filming, afterTake)).toBe("db-m1");
  expect(getInsertionAnchorId(saved, afterTake)).toBe("db-take");
});
