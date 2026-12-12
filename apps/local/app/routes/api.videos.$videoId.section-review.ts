import { Effect } from "effect";
import { makeLoader } from "@/services/route-action.server";
import { loadSectionReview } from "@/services/section-review.server";

export const loader = makeLoader({
  effect: ({ params }) =>
    Effect.fromNullable(params.videoId).pipe(
      Effect.flatMap(loadSectionReview),
      Effect.catchAll((error) =>
        Effect.logWarning("Section review did not load", error).pipe(
          Effect.as(null)
        )
      )
    ),
});
