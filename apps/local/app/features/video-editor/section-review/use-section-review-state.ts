import { useEffect, useRef } from "react";
import type { TimelineItem } from "../clip-state-reducer";
import type { videoStateReducer } from "../video-state-reducer";
import { useSectionReview } from "./section-review-context";
import type { SectionReviewEffect } from "./video-state-reducer-review";

export const useSectionReviewState = (
  items: readonly TimelineItem[],
  replay: boolean
) => {
  const review = useSectionReview();
  const reviewing =
    review !== null &&
    !review.filming &&
    replay &&
    items.some((item) => item.type === "clip-mockup");
  return {
    review: reviewing ? review : null,
    courseWalk: reviewing ? review.neighbours : null,
    effects: {
      "open-course-video": (
        _state: videoStateReducer.State,
        effect: Extract<SectionReviewEffect, { type: "open-course-video" }>
      ) => {
        review?.openVideo(effect.videoId, effect.start);
      },
      "remember-playback-rate": (
        _state: videoStateReducer.State,
        effect: Extract<SectionReviewEffect, { type: "remember-playback-rate" }>
      ) => {
        review?.rememberPlaybackRate(effect.playbackRate);
      },
    },
  };
};

export const useOpenSectionReview = (
  review: ReturnType<typeof useSectionReviewState>["review"],
  dispatch: (action: videoStateReducer.Action) => void
) => {
  const openedWith = useRef(review);
  useEffect(() => {
    const opened = openedWith.current;
    if (!opened) return;
    dispatch({
      type: "section-review-opened",
      start: opened.start,
      rememberedPlaybackRate: opened.rememberedPlaybackRate,
    });
  }, [dispatch]);
};
