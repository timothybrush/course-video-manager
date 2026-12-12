import { useContextSelector } from "use-context-selector";
import { useHydrated } from "../section-review/section-review-context";
import { VideoEditorContext } from "../video-editor-context";

export const useShownFilming = (): boolean | null => {
  const hydrated = useHydrated();
  return useContextSelector(VideoEditorContext, (ctx) =>
    hydrated || ctx.onFilmingChange === null ? ctx.filming : null
  );
};
