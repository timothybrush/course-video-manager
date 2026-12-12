import type { TimelineEntry } from "@cvm/core/lib/timeline";
import {
  groupCommentsByParent,
  type CommentParentIds,
} from "@/features/animatic/animatic-lines";

export type TimelineLine = {
  readonly type: "chapter" | "clip" | "clip-mockup";
  readonly id: string;
  readonly text: string;
  readonly comments: readonly string[];
};

type Row = { readonly id: string; readonly order: string };

export const buildTimelineLines = (params: {
  readonly timeline: readonly TimelineEntry<
    Row & { readonly text: string },
    Row & { readonly name: string },
    Row & { readonly line: string }
  >[];
  readonly comments: readonly (CommentParentIds & { readonly body: string })[];
}): TimelineLine[] => {
  const byParent = groupCommentsByParent(params.comments);
  const commentsOf = (id: string) =>
    (byParent.get(id) ?? []).map((comment) => comment.body);

  return params.timeline.map((item): TimelineLine => {
    const { id } = item.data;
    switch (item.type) {
      case "chapter":
        return {
          type: "chapter",
          id,
          text: item.data.name,
          comments: commentsOf(id),
        };
      case "clip":
        return { type: "clip", id, text: item.data.text.trim(), comments: [] };
      case "clipMockup":
        return {
          type: "clip-mockup",
          id,
          text: item.data.line,
          comments: commentsOf(id),
        };
    }
  });
};
