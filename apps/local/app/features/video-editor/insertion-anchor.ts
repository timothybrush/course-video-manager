import type {
  FrontendInsertionPoint,
  TimelineItem,
} from "./clip-state-reducer";
import { isActive } from "./insert-at-point";
import { indexAfterInsertionPoint } from "./video-editor-selectors";

const savedIdOf = (item: TimelineItem): string | null => {
  switch (item.type) {
    case "on-database":
    case "chapter-on-database":
      return item.databaseId;
    case "clip-mockup":
      return item.clipMockupId;
    case "optimistically-added":
    case "effect-clip-optimistically-added":
    case "chapter-optimistically-added":
      return null;
  }
};

export const getInsertionAnchorId = (
  items: TimelineItem[],
  insertionPoint: FrontendInsertionPoint
): string | null => {
  const above = items
    .slice(0, indexAfterInsertionPoint(items, insertionPoint))
    .findLast((item) => isActive(item) && savedIdOf(item) !== null);
  return above ? savedIdOf(above) : null;
};
