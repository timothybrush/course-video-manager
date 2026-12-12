import { useMemo } from "react";
import { useContextSelector } from "use-context-selector";
import { AnimaticBrokenFiles } from "@/features/animatic/animatic-broken-files";
import { animaticClipMockupsOf } from "../clip-mockup-playback";
import { VideoEditorContext } from "../video-editor-context";
import { useVisibleSectionReview } from "./section-review-context";

export const BrokenClipMockups = () => {
  const review = useVisibleSectionReview();
  const items = useContextSelector(VideoEditorContext, (ctx) => ctx.items);
  const mockups = useMemo(() => animaticClipMockupsOf(items), [items]);
  return review ? <AnimaticBrokenFiles mockups={mockups} /> : null;
};
