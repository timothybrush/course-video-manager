import { expect, it } from "vitest";
import { ReducerTester } from "@/test-utils/reducer-tester";
import {
  ALL_SOURCES_INCLUDED,
  createInitialSuggestionsState,
  suggestionsStateReducer,
} from "./suggestions-reducer";

it("aims at the Clip Mockup after the insertion point, asking again when that changes, and never without the Animatic", () => {
  const animatic = 'Mockup 1: "Hello"';
  const initial = createInitialSuggestionsState({
    videoId: "v1",
    included: ALL_SOURCES_INCLUDED,
    pickedFiles: [],
  });
  const context = { ...initial.context, animatic };

  const sent = new ReducerTester(suggestionsStateReducer, initial)
    .send({ type: "editor-context-changed", context })
    .send({ type: "suggestions-opened", by: "tab" })
    .send({
      type: "editor-context-changed",
      context: { ...context, targetClipMockup: animatic },
    })
    .send({ type: "source-toggled", source: "animatic" })
    .getEffects()
    .flatMap((effect) =>
      effect.type === "stream-suggestion" ? [effect.input] : []
    );

  expect(sent).toEqual([
    { animatic, clips: [] },
    { animatic, clips: [], targetClipMockup: animatic },
    { clips: [] },
  ]);
});
