import {
  ANIMATIC_FPS,
  clipMockupSpeechSeconds,
  segmentFrames,
} from "@/features/animatic/animatic-timeline";
import type { AnimaticSectionRunTime } from "@/features/animatic/animatic-section-clock";
import type { FrontendId, TimelineItem } from "../clip-state-reducer";

const itemFrames = (item: TimelineItem): number => {
  if (item.type === "clip-mockup") {
    return segmentFrames(clipMockupSpeechSeconds(item)).durationInFrames;
  }
  if (item.type !== "on-database") return 0;
  return Math.round((item.sourceEndTime - item.sourceStartTime) * ANIMATIC_FPS);
};

export const editorRunTime = (params: {
  items: readonly TimelineItem[];
  sectionAround: AnimaticSectionRunTime;
  currentClipId: FrontendId | undefined;
  currentTimeInClip: number;
}): { runTime: AnimaticSectionRunTime; frame: number } => {
  const { items, sectionAround, currentClipId } = params;
  const currentIndex = items.findIndex(
    (item) => item.frontendId === currentClipId
  );
  const current = items[currentIndex];
  const framesOf = (list: readonly TimelineItem[]) =>
    list.reduce((total, item) => total + itemFrames(item), 0);
  const framesIntoCurrent = current
    ? Math.min(
        itemFrames(current),
        Math.round(params.currentTimeInClip * ANIMATIC_FPS)
      )
    : 0;
  return {
    runTime: {
      framesBefore: sectionAround.framesBefore,
      totalFrames: sectionAround.totalFrames + framesOf(items),
    },
    frame:
      framesOf(items.slice(0, Math.max(0, currentIndex))) + framesIntoCurrent,
  };
};
