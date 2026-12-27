import { describe, it, expect } from "vitest";
import { ArgdownApplication, ParserPlugin, ModelPlugin } from "@argdown/core";
import { TextDocument } from "vscode-languageserver-textdocument";
import { provideRenameWorkspaceEdit } from "../src/providers/provideRenameWorkspaceEdit";

const app = new ArgdownApplication();
app.addPlugin(new ParserPlugin(), "parse-input");
app.addPlugin(new ModelPlugin(), "build-model");

/**
 * Renames the element at the first occurrence of `target` and returns the source after the edits were applied
 */
const rename = (source: string, target: string, newName: string): string => {
  const doc = TextDocument.create("file:///test.argdown", "argdown", 1, source);
  const response = app.run({
    process: ["parse-input", "build-model"],
    input: source,
    logLevel: "error"
  });
  const position = doc.positionAt(source.indexOf(target) + 1);
  const edit = provideRenameWorkspaceEdit(response, newName, position, doc);
  return TextDocument.applyEdits(doc, edit.changes![doc.uri]);
};

describe("provideRenameWorkspaceEdit", function () {
  it("keeps the space after a statement mention", function () {
    const source = `[a]: A

[b]: B

[c]: @[a] @[b].`;
    expect(rename(source, "[a]", "aa")).to.equal(`[aa]: A

[b]: B

[c]: @[aa] @[b].`);
  });
  it("keeps the space after an argument mention", function () {
    const source = `<a>: A

[c]: See @<a> and @<a>.`;
    expect(rename(source, "<a>", "aa")).to.equal(`<aa>: A

[c]: See @<aa> and @<aa>.`);
  });
  it("keeps the space after a tag", function () {
    const source = `[a]: Some #old text #(old).`;
    expect(rename(source, "#old", "new")).to.equal(
      `[a]: Some #(new) text #(new).`
    );
  });
  it("keeps a tab after a mention", function () {
    const source = `[a]: A

[c]: @[a]\tis true.`;
    expect(rename(source, "[a]", "aa")).to.equal(`[aa]: A

[c]: @[aa]\tis true.`);
  });
});
