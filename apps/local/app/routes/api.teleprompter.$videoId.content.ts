/**
 * What the teleprompter puts on the glass, for one video: its title, its
 * Setup Instructions and its whole timeline (Chapters, Clips' words and Clip
 * Mockups' lines). Polled every few seconds so edits made in the main
 * window appear without a reload. Never the Old Script.
 */
import { buildTimelineLines } from "@/features/teleprompter/timeline-lines";
import { ClipMockupCommentOperationsService } from "@/services/db-clip-mockup-comment-operations.server";
import { readTimeline } from "@/services/db-timeline.server";
import { VideoOperationsService } from "@/services/db-video-operations.server";
import { DrizzleService } from "@/services/drizzle-service.server";
import { makeLoader } from "@/services/route-action.server";
import { Effect } from "effect";

export const loader = makeLoader({
  effect: ({ params }) =>
    Effect.gen(function* () {
      const videoId = params.videoId ?? "";
      const videoOps = yield* VideoOperationsService;
      const commentOps = yield* ClipMockupCommentOperationsService;
      const db = yield* DrizzleService;
      const [video, timeline, comments] = yield* Effect.all(
        [
          videoOps.getVideoWithLessonById(videoId),
          readTimeline(db, videoId),
          commentOps.listClipMockupCommentsByVideoId(videoId),
        ],
        { concurrency: "unbounded" }
      );
      return {
        title: video.title,
        setupInstructions: video.setupInstructions ?? "",
        timeline: buildTimelineLines({ timeline, comments }),
      };
    }),
});
