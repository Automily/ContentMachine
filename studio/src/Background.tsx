import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { ShortProps } from "./schema";

const PALETTES: Record<ShortProps["theme"], [string, string, string]> = {
  sunset: ["#ff512f", "#dd2476", "#3a1c71"],
  ocean: ["#00c6ff", "#0072ff", "#0b1d51"],
  neon: ["#f72585", "#7209b7", "#06d6a0"],
  forest: ["#56ab2f", "#1d5c3a", "#0b2b1f"],
  mono: ["#3a3a3a", "#151515", "#000000"],
};

const resolve = (src: string) => (/^https?:\/\//.test(src) ? src : staticFile(src));

const GradientBackground: React.FC<{ theme: ShortProps["theme"] }> = ({ theme }) => {
  const frame = useCurrentFrame();
  const [a, b, c] = PALETTES[theme];
  const angle = 135 + Math.sin(frame / 90) * 35;
  const blobs = [0, 1, 2, 3];
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${angle}deg, ${a}, ${b} 55%, ${c})` }}>
      {blobs.map((i) => {
        const x = 540 + Math.sin(frame / (70 + i * 13) + i * 2) * 380;
        const y = 960 + Math.cos(frame / (85 + i * 11) + i) * 700;
        const size = 420 + i * 90;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x - size / 2,
              top: y - size / 2,
              width: size,
              height: size,
              borderRadius: "50%",
              background: i % 2 ? a : c,
              opacity: 0.35,
              filter: "blur(90px)",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

const KenBurnsImages: React.FC<{ images: string[] }> = ({ images }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const per = durationInFrames / images.length;
  const fade = 12;
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {images.map((src, i) => {
        const start = i * per;
        const local = frame - start;
        if (local < -fade || local > per + fade) return null;
        const opacity = interpolate(local, [-fade, 0, per, per + fade], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const zoomIn = i % 2 === 0;
        const scale = interpolate(local, [0, per], zoomIn ? [1.05, 1.2] : [1.2, 1.05]);
        const panX = interpolate(local, [0, per], i % 3 === 0 ? [-30, 30] : [30, -30]);
        return (
          <AbsoluteFill key={src + i} style={{ opacity }}>
            <Img
              src={resolve(src)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                transform: `scale(${scale}) translateX(${panX}px)`,
              }}
            />
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

export const Background: React.FC<Pick<ShortProps, "images" | "backgroundVideo" | "theme">> = ({
  images,
  backgroundVideo,
  theme,
}) => {
  let content: React.ReactNode;
  if (backgroundVideo) {
    content = (
      <OffthreadVideo
        src={resolve(backgroundVideo)}
        muted
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
      />
    );
  } else if (images.length > 0) {
    content = <KenBurnsImages images={images} />;
  } else {
    content = <GradientBackground theme={theme} />;
  }
  return (
    <AbsoluteFill>
      {content}
      {/* Darken the middle band so captions stay readable on any background */}
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.05) 30%, rgba(0,0,0,0.45) 60%, rgba(0,0,0,0.25) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
