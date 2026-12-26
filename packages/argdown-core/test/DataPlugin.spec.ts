import { expect } from "chai";
import {
  ArgdownApplication,
  ParserPlugin,
  ModelPlugin,
  DataPlugin,
  FrontMatterSettingsModes,
  ArgdownPluginError
} from "../src/index";
import { it, describe } from "mocha";

let app = new ArgdownApplication();

describe("DataPlugin", function () {
  const parserPlugin = new ParserPlugin();
  const modelPlugin = new ModelPlugin();
  const dataPlugin = new DataPlugin();
  app.addPlugin(parserPlugin, "parse-input");
  app.addPlugin(dataPlugin, "build-model");
  app.addPlugin(modelPlugin, "build-model");

  it("can parse data", function () {
    const source = `
===
author: Christian Voigt
title: My first front matter
list: [1,2,3,4]
testBool: true
===

# Heading 1 {hello: world}

[A]: text {guten: tag}

[A] {
    prop1:
        - 1
        - 2
        - 3
    prop2:
        a: 1
        b: 2
        c: 3
    }

<B>: text {myObject: {name: Klaus, list: [1,2,3]}}

<B> {auf: wiedersehen}
        `;
    const request = {
      process: ["parse-input", "build-model"],
      input: source,
      logLevel: "error",
      testBool: false
    };
    const result = app.run(request);
    // console.log(JSON.stringify(request));
    expect(request["testBool"]).to.be.true;
    expect((<any>request).title).to.equal("My first front matter");
    expect(result.parserErrors!.length).to.equal(0);
    expect(result.lexerErrors!.length).to.equal(0);
    expect(result.ast!.data.author).to.equal("Christian Voigt");
    expect(result.ast!.data.title).to.equal("My first front matter");
    expect(result.frontMatter!.author).to.equal("Christian Voigt");
    expect(result.frontMatter!.title).to.equal("My first front matter");
    expect(result.frontMatter!.list.length).to.equal(4);
    expect(result.sections![0].data.hello).to.equal("world");
    expect(result.statements!["A"].members[0].data.guten).to.equal("tag");
    expect(result.statements!["A"].data.guten).to.equal("tag");
    expect(result.statements!["A"].data.prop1.length).to.equal(3);
    expect(result.statements!["A"].data.prop1[2]).to.equal(3);
    expect(result.statements!["A"].data.prop2["c"]).to.equal(3);
    expect(result.arguments!["B"].data.myObject.name).to.equal("Klaus");
    expect(result.arguments!["B"].data.myObject.list[1]).to.equal(2);
    expect(result.arguments!["B"].data.myObject.list.length).to.equal(3);
    expect(result.arguments!["B"].data.auf).to.equal("wiedersehen");
  });
  it("can overwrite graphVizSettings", () => {
    const input = `
====
dot: { graphVizSettings: { rankDir: "YES!" } }
====    

test
`;
    const request = {
      process: ["parse-input", "build-model"],
      input,
      logLevel: "error",
      dot: { graphVizSettings: { rankDir: "BT" } },
      data: { frontMatterSettingsMode: FrontMatterSettingsModes.PRIORITY }
    };
    app.run(request);
    expect((<any>request).dot.graphVizSettings.rankDir).to.equal("YES!");
  });
  it("reports invalid data and processes the rest of the document", () => {
    const input = `<Argument with invalid yaml>

  (1) If it rains the grass grows.
  {
    declarations:
      "p": "It rains"
      "p": "The grass grows"
  }
  (2) Rains.
  -----
  (3) Wet.

[Claim]: claim {color: red, color: blue}

[Other]: claim {color: green}
`;
    const result = app.run({ process: ["parse-input", "build-model"], input });
    expect(
      result.parserErrors!.map((e) => [
        e.token.startLine,
        e.token.startColumn,
        input.substring(e.token.startOffset, e.token.startOffset + 5),
        e.message
      ])
    ).to.deep.equal([
      [7, 7, '"p": ', "Invalid YAML: duplicated mapping key"],
      [13, 29, "color", "Invalid YAML: duplicated mapping key"]
    ]);
    expect(result.arguments!["Argument with invalid yaml"].pcs.length).to.equal(
      3
    );
    expect(result.statements!["Claim"].data).to.be.undefined;
    expect(result.statements!["Other"].data.color).to.equal("green");
  });
  it("reports invalid front matter and processes the rest of the document", () => {
    const input = `
===
title: One
title: Two
===

[A]: text
`;
    const result = app.run({ process: ["parse-input", "build-model"], input });
    expect(result.parserErrors!.length).to.equal(1);
    const { message, token } = result.parserErrors![0];
    expect(message).to.equal("Invalid YAML: duplicated mapping key");
    expect(token.startLine).to.equal(4);
    expect(token.startColumn).to.equal(1);
    expect(result.frontMatter).to.be.undefined;
    expect(result.statements!["A"]).to.exist;
  });
  it("throws an ArgdownPluginError for invalid data if throwExceptions is true", () => {
    const request = {
      process: ["parse-input", "build-model"],
      input: "[A]: text {color: red, color: blue}",
      throwExceptions: true
    };
    expect(() => app.run(request)).to.throw(
      ArgdownPluginError,
      "Invalid YAML at 1:24: duplicated mapping key"
    );
  });
});
