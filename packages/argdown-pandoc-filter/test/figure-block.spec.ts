const util = require("util");
const exec = util.promisify(require("child_process").exec);
import { expect } from "chai";
import "mocha";
import { buildMapBlock, supportsNativeFigures } from "../src/pandocImage.js";

const caption = "A map";

describe("Map image block", function () {
  it("detects the pandoc major version", function () {
    expect(supportsNativeFigures("3.6.4")).to.be.true;
    expect(supportsNativeFigures("4.0")).to.be.true;
    expect(supportsNativeFigures("2.9.2.1")).to.be.false;
  });

  it("falls back to PANDOC_VERSION from the environment", function () {
    const previous = process.env.PANDOC_VERSION;
    try {
      process.env.PANDOC_VERSION = "3.6.4";
      expect(supportsNativeFigures()).to.be.true;
      process.env.PANDOC_VERSION = "2.9.2.1";
      expect(supportsNativeFigures()).to.be.false;
      delete process.env.PANDOC_VERSION;
      expect(supportsNativeFigures()).to.be.false;
    } finally {
      if (previous === undefined) {
        delete process.env.PANDOC_VERSION;
      } else {
        process.env.PANDOC_VERSION = previous;
      }
    }
  });

  it("emits a native figure for a captioned map on pandoc 3", function () {
    const block = buildMapBlock(
      { caption },
      "data:image/svg+xml;base64,abc",
      "fig-map",
      "3.6.4"
    );
    expect(block).to.deep.equal({
      t: "Figure",
      c: [
        ["fig-map", [], []],
        [null, [{ t: "Plain", c: [{ t: "Str", c: caption }] }]],
        [
          {
            t: "Plain",
            c: [
              {
                t: "Image",
                c: [
                  ["", [], []],
                  [{ t: "Str", c: caption }],
                  ["data:image/svg+xml;base64,abc", ""]
                ]
              }
            ]
          }
        ]
      ]
    });
  });

  it("keeps the width and height on the image, not on the figure", function () {
    const block: any = buildMapBlock(
      { caption, width: 400, height: 300 },
      "map.png",
      "fig-map",
      "3.6.4"
    );
    expect(block.c[0]).to.deep.equal(["fig-map", [], []]);
    expect(block.c[2][0].c[0].c[0]).to.deep.equal([
      "",
      [],
      [
        ["width", "400"],
        ["height", "300"]
      ]
    ]);
  });

  it("keeps the implicit-figure encoding on pandoc 2", function () {
    const block = buildMapBlock(
      { caption },
      "data:image/svg+xml;base64,abc",
      "fig-map",
      "2.9.2.1"
    );
    expect(block).to.deep.equal({
      t: "Para",
      c: [
        {
          t: "Image",
          c: [
            ["fig-map", [], []],
            [{ t: "Str", c: caption }],
            ["data:image/svg+xml;base64,abc", `fig:${caption}`]
          ]
        }
      ]
    });
  });

  it("keeps the implicit-figure encoding when the map has no caption", function () {
    const block: any = buildMapBlock({}, "map.png", "fig-map", "3.6.4");
    expect(block.t).to.equal("Para");
    expect(block.c[0].c[2]).to.deep.equal(["map.png", "fig:"]);
  });

  it("renders a captioned map as a figure through pandoc 3", async function () {
    this.timeout(100000);
    const { stdout: versionOutput } = await exec("pandoc --version");
    const major = parseInt(
      (versionOutput.match(/pandoc (\d+)\./) || ["", "0"])[1],
      10
    );
    if (major < 3) {
      this.skip();
    }
    const { stdout } = await exec(
      "pandoc -f markdown test/example-caption.md --filter dist/index.js -t html"
    );
    expect(stdout).to.contain('id="fig-map"');
    expect(stdout).to.contain("<figcaption");
    expect(stdout).to.contain('alt="A map"');
  });
});
