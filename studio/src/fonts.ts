import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// Fonts are bundled in public/fonts (SIL OFL) so renders never depend on Google Fonts being reachable.
export const fontFamily = "Montserrat";

for (const weight of ["800", "900"] as const) {
  loadFont({ family: fontFamily, url: staticFile(`fonts/Montserrat-${weight}.woff2`), weight });
}
