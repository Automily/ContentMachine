import { Composition } from "remotion";
import { ShortVideo } from "./ShortVideo";
import { shortSchema, type ShortProps } from "./schema";

export const FPS = 30;

const demoWords = "This is a preview of your next viral short. Edit the script file and render it.".split(" ");

const defaultProps: ShortProps = {
  hook: "Did you know this?",
  audioSrc: null,
  captions: demoWords.map((w, i) => ({
    text: (i === 0 ? "" : " ") + w,
    startMs: 400 + i * 320,
    endMs: 400 + (i + 1) * 320,
    timestampMs: null,
    confidence: null,
  })),
  images: [],
  backgroundVideo: null,
  theme: "sunset",
  durationInSeconds: 6,
  handle: "",
};

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Short"
      component={ShortVideo}
      schema={shortSchema}
      width={1080}
      height={1920}
      fps={FPS}
      durationInFrames={FPS * 6}
      defaultProps={defaultProps}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(1, Math.ceil(props.durationInSeconds * FPS)),
      })}
    />
  );
};
