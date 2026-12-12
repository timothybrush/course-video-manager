import { useState, type MouseEvent } from "react";
import { ClapperboardIcon } from "lucide-react";
import { useContextSelector } from "use-context-selector";
import { cn } from "@/lib/utils";
import { holdsRecordingSession } from "../cvm-recorder-reducer";
import { useSectionReview } from "../section-review/section-review-context";
import { requestFilming } from "../filming-toggle";
import { useShownFilming } from "../hooks/use-shown-filming";
import { useCvmRecorderSelector } from "../use-cvm-recorder-selector";
import { VideoEditorContext } from "../video-editor-context";

export const FilmingToggle = () => {
  const filming = useContextSelector(VideoEditorContext, (ctx) => ctx.filming);
  const shownFilming = useShownFilming();
  const onFilmingChange = useContextSelector(
    VideoEditorContext,
    (ctx) => ctx.onFilmingChange
  );
  const dispatch = useContextSelector(
    VideoEditorContext,
    (ctx) => ctx.dispatch
  );
  const hasClipMockups = useContextSelector(VideoEditorContext, (ctx) =>
    ctx.items.some((item) => item.type === "clip-mockup")
  );
  const review = useSectionReview();
  const holds = useCvmRecorderSelector(holdsRecordingSession);
  const [refusal, setRefusal] = useState<string | null>(null);
  const refusalWhileHeld = holds ? refusal : null;
  if (!onFilmingChange) return null;

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.blur();
    const next = requestFilming(
      { filming, holdsRecordingSession: holds },
      !filming
    );
    setRefusal(next.refusal);
    if (next.filming === filming) return;
    onFilmingChange(next.filming);
    dispatch({
      type: "filming-toggled",
      filming: next.filming,
      rememberedPlaybackRate:
        hasClipMockups && review ? review.rememberedPlaybackRate : 1,
    });
  };

  return (
    <div className="flex items-center gap-2">
      {refusalWhileHeld && (
        <span role="alert" className="text-xs text-amber-500">
          {refusalWhileHeld}
        </span>
      )}
      <button
        type="button"
        role="switch"
        aria-checked={shownFilming === true}
        onClick={onClick}
        title={
          shownFilming
            ? "Filming: the recorder, Stream Deck and teleprompter are connected"
            : "Not filming: no recorder, Stream Deck or teleprompter is connected"
        }
        className={cn(
          "flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium transition-colors",
          shownFilming === null && "invisible",
          shownFilming
            ? "bg-red-600 text-white hover:bg-red-700"
            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
        )}
      >
        <ClapperboardIcon className="size-3.5" />
        {shownFilming ? "Filming" : "Filming off"}
      </button>
    </div>
  );
};
