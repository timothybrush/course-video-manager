import {
  AnimaticCommentThread,
  commentMenuItems,
  useCommentsByParent,
  type AnimaticCommentTarget,
} from "@/features/animatic/animatic-comments";
import type { Chapter } from "../clip-state-reducer";
import { useVisibleSectionReview } from "./section-review-context";

export const chapterCommentTarget = (
  chapter: Chapter
): AnimaticCommentTarget | null =>
  chapter.type === "chapter-on-database"
    ? { type: "chapter", id: chapter.databaseId }
    : null;

export const TimelineItemComments = (props: {
  target: AnimaticCommentTarget | null;
}) => {
  const review = useVisibleSectionReview();
  const { target } = props;
  if (!review || !target) return null;
  return (
    <AnimaticCommentThread
      target={target}
      className="absolute right-2 top-2 z-10"
      open={review.commentsOpenOn === target.id}
      onOpenChange={(open) => review.onCommentsOpenOn(open ? target.id : null)}
    />
  );
};

export const useTimelineItemCommentMenu = (
  target: AnimaticCommentTarget | null
) => {
  const review = useVisibleSectionReview();
  const comments = useCommentsByParent();
  if (!review || !target) return { items: { open: [], create: [] } };
  return {
    items: commentMenuItems(comments.get(target.id)?.length ?? 0, () =>
      review.onCommentsOpenOn(target.id)
    ),
    onCloseAutoFocus: (e: Event) => e.preventDefault(),
  };
};
