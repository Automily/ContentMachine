import {
  AbsoluteFill,
  Audio,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Background } from "./Background";
import { Captions } from "./Captions";
import { fontFamily } from "./fonts";
import type { ShortProps } from "./schema";

const Hook: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 180 } });
  const out = interpolate(frame, [fps * 2.6, fps * 3], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (out <= 0) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 260 }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 76,
          lineHeight: 1.1,
          textAlign: "center",
          color: "black",
          background: "white",
          borderRadius: 28,
          padding: "26px 40px",
          maxWidth: 900,
          transform: `scale(${pop}) rotate(-2deg)`,
          opacity: out,
          boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};

const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end" }}>
      <div
        style={{
          height: 12,
          width: `${(frame / Math.max(1, durationInFrames - 1)) * 100}%`,
          background: "#FFE24A",
        }}
      />
    </AbsoluteFill>
  );
};

const Handle: React.FC<{ handle: string }> = ({ handle }) => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 300 }}>
    <div style={{ fontFamily, fontWeight: 800, fontSize: 40, color: "rgba(255,255,255,0.75)" }}>
      {handle}
    </div>
  </AbsoluteFill>
);

export const ShortVideo: React.FC<ShortProps> = (props) => {
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      <Background images={props.images} backgroundVideo={props.backgroundVideo} theme={props.theme} />
      <Captions captions={props.captions} />
      {props.hook ? <Hook text={props.hook} /> : null}
      {props.handle ? <Handle handle={props.handle} /> : null}
      <ProgressBar />
      {props.audioSrc ? <Audio src={staticFile(props.audioSrc)} /> : null}
    </AbsoluteFill>
  );
};
