import { Figure, FigureCaption, Image, Para, Plain, Str } from "pandoc-filter";

export interface IMapImageSettings {
  caption?: string;
  width?: number;
  height?: number;
}

const FALLBACK_PANDOC_MAJOR = 2;

const pandocMajorVersion = (version: string | undefined): number => {
  if (!version) {
    return FALLBACK_PANDOC_MAJOR;
  }
  const major = parseInt(version.split(".")[0], 10);
  return Number.isNaN(major) ? FALLBACK_PANDOC_MAJOR : major;
};

/**
 * Pandoc 3 dropped the implicit-figure encoding of pandoc 2, where a `Para`
 * holding a single `Image` with the title `fig:<caption>` became a figure.
 * A filter has to emit the native `Figure` block instead.
 */
export const supportsNativeFigures = (
  version: string | undefined = process.env.PANDOC_VERSION
): boolean => pandocMajorVersion(version) >= 3;

/**
 * Builds the block that replaces an `argdown-map` code block: a native figure
 * for a captioned map on pandoc 3, the implicit-figure encoding everywhere else.
 */
export const buildMapBlock = (
  settings: IMapImageSettings,
  imagePath: string,
  id: string,
  version: string | undefined = process.env.PANDOC_VERSION
) => {
  const caption = settings.caption || "";
  const imageAttributes: [string, string][] = [];
  if (settings.width) {
    imageAttributes.push(["width", settings.width.toString()]);
  }
  if (settings.height) {
    imageAttributes.push(["height", settings.height.toString()]);
  }
  if (caption && supportsNativeFigures(version)) {
    const image = Image(
      ["", [], imageAttributes],
      [Str(caption)],
      [imagePath, ""]
    );
    // pandoc-filter types the short caption as an array, but pandoc itself
    // writes null when a figure has no short caption.
    const noShortCaption = null as unknown as FigureCaption[0];
    return Figure(
      [id, [], []],
      [noShortCaption, [Plain([Str(caption)])]],
      [Plain([image])]
    );
  }
  return Para([
    Image(
      [id, [], imageAttributes],
      [Str(caption)],
      [imagePath, `fig:${caption}`]
    )
  ]);
};
