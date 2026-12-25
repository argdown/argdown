import { expect } from "chai";
import { describe, it } from "mocha";
import { AsyncArgdownApplication } from "../src/index.js";
import { IArgdownRequest, IArgdownResponse } from "@argdown/core";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = new AsyncArgdownApplication();

describe("AsyncArgdownApplication", function () {
  it("can run async", async function () {
    let plugin1 = {
      name: "TestPlugin2",
      runAsync: (_request: IArgdownRequest, response: IArgdownResponse) => {
        return new Promise((resolve) => {
          setTimeout(() => {
            (<any>response).asyncRunCompleted = true;
            resolve(response);
          }, 500);
        });
      }
    };
    let plugin2 = {
      name: "TestPlugin1",
      run({}, response: IArgdownResponse) {
        if ((<any>response).asyncRunCompleted) {
          (<any>response).syncRunCompleted = true;
        }
        return response;
      }
    };
    app.addPlugin(plugin1, "test");
    app.addPlugin(plugin2, "test");
    const response_2 = await app.runAsync({
      process: ["test"],
      input: "Hallo Welt!"
    });
    expect((<any>response_2).asyncRunCompleted).to.be.true;
    expect((<any>response_2).syncRunCompleted).to.be.true;
  });
  it("can load json config", async () => {
    const config = await app.loadConfig(
      path.resolve(__dirname + "/argdown.config.json")
    );
    expect(config.input).to.equal("Hallo World!");
  });
  it("can load js config with config as default export", async () => {
    const config = await app.loadConfig(
      path.resolve(__dirname + "/argdown.config.js")
    );
    expect(config.input).to.equal("Hallo World!");
  });
  it("can load js config with config as property of default export", async () => {
    const config = await app.loadConfig(
      path.resolve(__dirname + "/argdown2.config.js")
    );
    expect(config.input).to.equal("Hallo World!");
  });
  it("can load js config exported as a named export", async () => {
    const config = await app.loadConfig(
      path.resolve(__dirname + "/argdown3.config.js")
    );
    expect(config.input).to.equal("Hallo World!");
  });

  describe("ignored files", () => {
    // Relative to the package folder, from which the tests are run
    const folder = "test/_folder";
    const load = async (inputPath: string, ignore?: string[]) => {
      const loaded: string[] = [];
      const collectApp = new AsyncArgdownApplication();
      collectApp.addPlugin(
        {
          name: "CollectPlugin",
          run: (request: IArgdownRequest) => {
            loaded.push(path.relative(__dirname, request.inputPath!));
          }
        },
        "collect"
      );
      await collectApp.load({ inputPath, ignore, process: ["collect"] });
      return loaded.map((file) => file.split(path.sep).join("/")).sort();
    };
    const expectNoFiles = async (inputPath: string, ignore?: string[]) => {
      let error: any;
      try {
        await load(inputPath, ignore);
      } catch (e) {
        error = e;
      }
      expect(error?.code).to.equal("no-files-found");
    };

    it("loads a file from a folder starting with an underscore", async () => {
      expect(await load(`${folder}/a.argdown`)).to.deep.equal([
        "_folder/a.argdown"
      ]);
    });
    it("skips partials and nested underscore folders in such a folder", async () => {
      expect(await load(`${folder}/**/*.argdown`)).to.deep.equal([
        "_folder/a.argdown",
        "_folder/sub/b.argdown"
      ]);
    });
    it("skips partials in braces", async () => {
      expect(
        await load(`${folder}/{sub/b,sub/_partial}.argdown`)
      ).to.deep.equal(["_folder/sub/b.argdown"]);
    });
    it("skips partials outside of the current directory", async () => {
      const cwd = process.cwd();
      process.chdir(path.join(__dirname, "_folder", "sub"));
      try {
        expect(await load("../*.argdown")).to.deep.equal(["_folder/a.argdown"]);
      } finally {
        process.chdir(cwd);
      }
    });
    it("does not load a partial", async () => {
      await expectNoFiles(`${folder}/_partial.argdown`);
    });
    it("skips underscore folders matched by a wildcard", async () => {
      await expectNoFiles("test/**/*.argdown");
    });
    it("keeps custom ignore patterns relative to the current directory", async () => {
      await expectNoFiles(`${folder}/*.argdown`, [`${folder}/*`]);
    });
  });
});
