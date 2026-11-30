import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { useMemo } from "react";
import {
  AbsoluteFill,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { fontFamily } from "./fonts";

const HIGHLIGHT = "#FFE24A";

const Page: React.FC<{ page: ReturnType<typeof createTikTokStyleCaptions>["pages"][number] }> = ({
  page,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeMs = (frame / fps) * 1000 + page.startMs;
  const enter = spring({ frame, fps, config: { damping: 200 }, durationInFrames: 6 });

  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", top: 260 }}>
      <div
        style={{
          fontFamily,
          fontWeight: 900,
          fontSize: 104,
          lineHeight: 1.1,
          textAlign: "center",
          textTransform: "uppercase",
          color: "white",
          padding: "0 70px",
          transform: `scale(${0.85 + enter * 0.15})`,
          WebkitTextStroke: "16px black",
          paintOrder: "stroke",
          textShadow: "0 10px 30px rgba(0,0,0,0.5)",
        }}
      >
        {page.tokens.map((t) => {
          const active = t.fromMs <= timeMs && t.toMs > timeMs;
          const word = t.text.trimStart();
          const lead = t.text.slice(0, t.text.length - word.length);
          return (
            <span key={t.fromMs}>
              {lead}
              <span
                style={{
                  color: active ? HIGHLIGHT : "white",
                  display: "inline-block",
                }}
              >
                {word}
              </span>
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

export const Captions: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const { fps } = useVideoConfig();
  const { pages } = useMemo(
    () => createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 900 }),
    [captions],
  );
  return (
    <AbsoluteFill>
      {pages.map((page, i) => {
        const next = pages[i + 1];
        const from = Math.floor((page.startMs / 1000) * fps);
        const endMs = next ? next.startMs : page.startMs + page.durationMs + 600;
        const duration = Math.max(1, Math.ceil(((endMs - page.startMs) / 1000) * fps));
        return (
          <Sequence key={page.startMs} from={from} durationInFrames={duration} layout="none">
            <Page page={page} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
