import { fromPartial } from "@total-typescript/shoehorn";
import { page, userEvent } from "@vitest/browser/context";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { useContextSelector } from "use-context-selector";
import { afterEach, beforeEach, expect, it, onTestFinished, vi } from "vitest";
import { render } from "vitest-browser-react";
import { UploadProvider } from "@/features/upload-manager/upload-context";
import {
  readStored,
  removeStoredByPrefix,
  writeStored,
} from "@/hooks/use-local-storage";
import { delay } from "@/packages/clock";
import { FakeEventSource } from "@/test-utils/fake-event-source";
import type { VideoEditorLoaderData } from "@/services/video-editor-loader.server";
import { CvmRecorderControls } from "./components/cvm-recorder-controls";
import { FilmingToggle } from "./components/filming-toggle";
import type { CvmRecorderMessage } from "./cvm-recorder-wire";
import { FILMING_STORAGE_KEY, useFilming } from "./filming-toggle";
import { useVideoEditorWiring } from "./use-video-editor-wiring";
import { VideoEditor } from "./video-editor";
import { VideoEditorContext } from "./video-editor-context";

const VIDEO_ID = "v1";
const RECORDER_EVENTS = `/api/videos/${VIDEO_ID}/recorder/events`;

let streamDeckSocketsOpened = 0;
class FakeWebSocket {
  constructor(_url: string) {
    streamDeckSocketsOpened++;
  }
  addEventListener() {}
  send() {}
  close() {}
}

const fetchMock = vi.fn(async (_url: string) => new Response("{}"));

const loaderData = (): VideoEditorLoaderData =>
  fromPartial<VideoEditorLoaderData>({
    video: { id: VIDEO_ID, format: "landscape", title: "Video", rev: 1 },
    items: [],
    clipIdsWithTranscriptWords: [],
    jobEventCursor: 0,
    whiteNoiseAssetPath: "/white-noise.mp4",
    lastPassedCalibration: null,
    checkedAtMs: 0,
    fsData: new Promise(() => {}),
    previousVideoClips: [],
    videoCount: 1,
    referenceCandidates: [],
    animatic: [],
    overlays: [],
    footageNotFound: {},
    previewGainDb: {},
    hasScript: false,
  });

const PlaybackRate = () => (
  <output aria-label="Playback rate">
    {useContextSelector(VideoEditorContext, (ctx) => ctx.playbackRate)}
  </output>
);

function EditRouteWiredAsTheAppDoes() {
  const [filming, setFilming] = useFilming();
  const wiring = useVideoEditorWiring(loaderData(), {
    filming,
    onFilmingChange: setFilming,
  });
  return (
    <VideoEditor
      {...wiring}
      replay
      layout={() => (
        <>
          <FilmingToggle />
          <CvmRecorderControls />
          <PlaybackRate />
        </>
      )}
    />
  );
}

beforeEach(() => {
  streamDeckSocketsOpened = 0;
  FakeEventSource.reset();
  removeStoredByPrefix([FILMING_STORAGE_KEY]);
  fetchMock.mockClear();
  vi.stubGlobal("EventSource", FakeEventSource);
  vi.stubGlobal("WebSocket", FakeWebSocket);
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const editPage = () => {
  const router = createMemoryRouter([
    {
      path: "/",
      element: (
        <UploadProvider>
          <EditRouteWiredAsTheAppDoes />
        </UploadProvider>
      ),
    },
  ]);
  return <RouterProvider router={router} />;
};

const mount = () => render(editPage());

const renderOnServer = (): string => {
  const nothingStored = vi
    .spyOn(Storage.prototype, "getItem")
    .mockReturnValue(null);
  try {
    return renderToString(editPage());
  } finally {
    nothingStored.mockRestore();
  }
};

const recorderStreamOpen = () => FakeEventSource.opened.has(RECORDER_EVENTS);

const teleprompterPopupIsAnswered = async (): Promise<boolean> => {
  const popup = new BroadcastChannel("cvm-teleprompter");
  let answered = false;
  popup.onmessage = (event: MessageEvent<{ type: string }>) => {
    if (event.data.type === "editorState") answered = true;
  };
  popup.postMessage({ type: "hello" });
  await delay(100);
  popup.close();
  return answered;
};

it("in a fresh browser, opens no Stream Deck socket, recorder stream or teleprompter link", async () => {
  const screen = mount();
  const toggle = screen.getByRole("switch");

  await expect.element(toggle).toHaveAttribute("aria-checked", "false");
  expect(streamDeckSocketsOpened).toBe(0);
  expect(recorderStreamOpen()).toBe(false);
  expect(await teleprompterPopupIsAnswered()).toBe(false);
});

it("turning Filming on mounts the machinery without a reload, and the browser remembers it", async () => {
  const screen = mount();
  const toggle = screen.getByRole("switch");

  await toggle.click();

  await expect.element(toggle).toHaveAttribute("aria-checked", "true");
  expect(streamDeckSocketsOpened).toBeGreaterThan(0);
  expect(recorderStreamOpen()).toBe(true);
  expect(await teleprompterPopupIsAnswered()).toBe(true);
  expect(readStored(FILMING_STORAGE_KEY)).toBe("true");
});

it("refuses to turn Filming off mid-Recording-Session, so the session is not stopped", async () => {
  writeStored(FILMING_STORAGE_KEY, "true");
  const screen = mount();
  const toggle = screen.getByRole("switch");
  await expect.element(toggle).toHaveAttribute("aria-checked", "true");
  const recording: CvmRecorderMessage = {
    type: "recording-started",
    recordingSessionId: "s1",
    silenceLength: "short",
    micFile: "mic.mkv",
  };
  FakeEventSource.at(RECORDER_EVENTS).emit(recording.type, recording);

  await toggle.click();

  await expect
    .element(screen.getByRole("alert"))
    .toHaveTextContent(
      "Stop the Recording Session before turning Filming off."
    );
  await expect.element(toggle).toHaveAttribute("aria-checked", "true");
  expect(recorderStreamOpen()).toBe(true);
  const stops = fetchMock.mock.calls.filter(([url]) =>
    url.includes("/recorder/stop")
  );
  expect(stops).toEqual([]);
});

it("the editor's keys work straight after the toggle is clicked", async () => {
  const screen = mount();
  await screen.getByRole("switch").click();

  await userEvent.keyboard("l");

  await expect
    .element(screen.getByLabelText("Playback rate"))
    .toHaveTextContent("2");
});

it("a reload with Filming on hydrates cleanly and never shows Filming off", async () => {
  writeStored(FILMING_STORAGE_KEY, "true");
  const recoverableErrors: string[] = [];
  const container = document.createElement("div");
  container.innerHTML = renderOnServer();
  document.body.append(container);
  const toggle = page.getByRole("switch", { includeHidden: true });
  const filmingOffNote = page.getByTestId("cvm-recorder-filming-off");
  await expect.element(toggle).not.toBeVisible();
  await expect.element(filmingOffNote).not.toBeVisible();

  const root = hydrateRoot(container, editPage(), {
    onRecoverableError: (error) => void recoverableErrors.push(String(error)),
  });
  onTestFinished(() => {
    root.unmount();
    container.remove();
  });

  await expect.element(toggle).toBeVisible();
  await expect.element(toggle).toHaveAttribute("aria-checked", "true");
  await expect.element(filmingOffNote).not.toBeInTheDocument();
  expect(recorderStreamOpen()).toBe(true);
  expect(
    recoverableErrors.filter((error) => /hydration failed/i.test(error))
  ).toEqual([]);
});
