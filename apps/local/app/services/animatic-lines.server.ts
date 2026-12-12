import { Effect } from "effect";
import { buildAnimaticLines } from "@/features/animatic/animatic-lines";
import { ClipMockupCommentOperationsService } from "@/services/db-clip-mockup-comment-operations.server";
import { projectAnimatic } from "@/services/db-animatic-order.server";
import type { TimelineItem } from "@/services/db-timeline.server";

export const animaticLinesOfTimeline = (
  videoId: string,
  timeline: readonly TimelineItem[]
) =>
  Effect.gen(function* () {
    const commentOps = yield* ClipMockupCommentOperationsService;
    const comments = yield* commentOps.listClipMockupCommentsByVideoId(videoId);
    const animatic = projectAnimatic(timeline);
    return buildAnimaticLines({
      clipMockups: animatic.clipMockups,
      chapters: animatic.chapters,
      comments,
    });
  });
