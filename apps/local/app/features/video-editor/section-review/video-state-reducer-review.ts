import type { EffectReducer } from "use-effect-reducer";
import {
  resolveCourseStep,
  type AnimaticNeighbours,
  type AnimaticStart,
} from "@/features/animatic/animatic-course-walk";
import type { FrontendId } from "../clip-state-reducer";
import type { videoStateReducer } from "../video-state-reducer";
import {
  preloadFor,
  type PlaybackTimeline,
} from "../video-state-reducer-playback";

type State = videoStateReducer.State;
type Exec = Parameters<
  EffectReducer<State, videoStateReducer.Action, videoStateReducer.Effect>
>[2];

type StepKey =
  | "press-arrow-left"
  | "press-arrow-right"
  | "press-ctrl-arrow-left"
  | "press-ctrl-arrow-right";

export type SectionReviewAction =
  | { type: "press-ctrl-arrow-left" }
  | { type: "press-ctrl-arrow-right" }
  | { type: "playback-rate-chosen"; playbackRate: number }
  | {
      type: "filming-toggled";
      filming: boolean;
      rememberedPlaybackRate: number;
    }
  | {
      type: "section-review-opened";
      start: AnimaticStart | null;
      rememberedPlaybackRate: number;
    };

export type SectionReviewEffect =
  | { type: "open-course-video"; videoId: string; start: AnimaticStart }
  | { type: "remember-playback-rate"; playbackRate: number };

const STEPS: Record<
  StepKey,
  { level: "clip-mockup" | "section"; delta: -1 | 1 }
> = {
  "press-arrow-left": { level: "clip-mockup", delta: -1 },
  "press-arrow-right": { level: "clip-mockup", delta: 1 },
  "press-ctrl-arrow-left": { level: "section", delta: -1 },
  "press-ctrl-arrow-right": { level: "section", delta: 1 },
};

const playableIndexOf = (
  { itemIds, playableIds }: PlaybackTimeline,
  itemId: FrontendId | undefined,
  delta: -1 | 1
): number => {
  if (itemId === undefined) return delta === 1 ? -1 : 0;
  const playable = playableIds.indexOf(itemId);
  if (playable !== -1) return playable;
  const before = new Set(itemIds.slice(0, itemIds.indexOf(itemId)));
  const playablesBefore = playableIds.filter((id) => before.has(id)).length;
  return delta === 1 ? playablesBefore - 1 : playablesBefore;
};

const itemOnScreen = (state: State): FrontendId | undefined =>
  state.runningState === "paused"
    ? (Array.from(state.selectedClipsSet).pop() ?? state.currentClipId)
    : state.currentClipId;

export const stepPlayhead = (
  timeline: PlaybackTimeline,
  state: State,
  key: StepKey,
  neighbours: AnimaticNeighbours,
  exec: Exec
): State => {
  const { level, delta } = STEPS[key];
  const from = itemOnScreen(state);
  const step = resolveCourseStep({
    level,
    delta,
    index: playableIndexOf(timeline, from, delta),
    count: timeline.playableIds.length,
    secondsIn: from === state.currentClipId ? state.currentTimeInClip : 0,
    neighbours,
  });
  if (step === null) return state;
  if (step.type === "open") {
    exec({
      type: "open-course-video",
      videoId: step.videoId,
      start: step.start,
    });
    return state;
  }
  const target = timeline.playableIds[step.index];
  if (!target) return state;
  return preloadFor(timeline, {
    ...state,
    currentClipId: target,
    currentTimeInClip: 0,
    playheadRestarts:
      state.playheadRestarts + (target === state.currentClipId ? 1 : 0),
    runningState: step.playback === "play" ? "playing" : state.runningState,
    selectedClipsSet: new Set([target]),
    scrubSeekTime: undefined,
  });
};

export const sectionReviewOpened = (
  timeline: PlaybackTimeline,
  state: State,
  action: Extract<SectionReviewAction, { type: "section-review-opened" }>
): State => {
  const atRate = { ...state, playbackRate: action.rememberedPlaybackRate };
  const opened = openedByCourseWalk(timeline, atRate, action.start ?? "first");
  return action.start === null
    ? {
        ...opened,
        runningState: state.runningState,
        selectedClipsSet: state.selectedClipsSet,
      }
    : opened;
};

const openedByCourseWalk = (
  timeline: PlaybackTimeline,
  state: State,
  start: AnimaticStart
): State => {
  const target = timeline.playableIds.at(start === "first" ? 0 : -1);
  if (!target) return state;
  return preloadFor(timeline, {
    ...state,
    currentClipId: target,
    runningState: "playing",
    selectedClipsSet: new Set([target]),
    showLastFrameOfVideo: false,
  });
};

export const chosenRate = (
  state: State,
  courseWalk: AnimaticNeighbours | null,
  exec: Exec
): State => {
  if (courseWalk) {
    exec({ type: "remember-playback-rate", playbackRate: state.playbackRate });
  }
  return state;
};

export const filmingToggled = (
  state: State,
  action: Extract<SectionReviewAction, { type: "filming-toggled" }>
): State => ({
  ...state,
  playbackRate: action.filming ? 1 : action.rememberedPlaybackRate,
});
