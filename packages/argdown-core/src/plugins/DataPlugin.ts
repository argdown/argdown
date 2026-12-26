import * as yaml from "js-yaml";
import { createTokenInstance, IToken } from "chevrotain";
import { ArgdownPluginError } from "../ArgdownPluginError.js";
import { IArgdownPlugin, IRequestHandler } from "../IArgdownPlugin.js";
import { ITokenNodeHandler } from "../ArgdownTreeWalker.js";
import { IArgdownRequest, IArgdownResponse } from "../index.js";
export enum FrontMatterSettingsModes {
  IGNORE = "ignore",
  DEFAULT = "default",
  PRIORITY = "priority"
}
import defaultsDeep from "lodash.defaultsdeep";
import merge from "lodash.merge";
import { mergeDefaults, isObject } from "../utils.js";

/**
 * Settings for the DataPlugin
 */
export interface IDataSettings {
  /**
   * If set to "ignore", any settings in the frontmatter will be ignored.
   * If set to "default" or undefined the front matter yaml data settings are merged as default settings into the request object.
   * If set to "priority" the yaml data settings overwrite any external settings.
   * This makes it possible to configure plugins without using an external argdown.config.js file.
   */
  frontMatterSettingsMode?: FrontMatterSettingsModes;
  /**
   * If false the YAML data of arguments, statements and headings is always parsed with the outer curly brackets.
   * In this case the YAML data has to always be in inline format which looks similar to JSON data.
   *
   * If true the data is parsed without the outer curly brackets if the opening bracket is followed by a line break.
   * This means that the YAML data has to be in block format instead of the JSON-like inline format.
   */
  switchToBlockFormatIfMultiline?: boolean;
}
declare module "../index.js" {
  interface IArgdownRequest {
    /**
     * Settings for the [[DataPlugin]]
     */
    data?: IDataSettings;
  }
  interface IArgdownResponse {
    /**
     * Front matter meta data provided by the [[DataPlugin]]
     */
    frontMatter?: any;
  }
}
/**
 * The default settings of the DataPlugin
 */
const defaultSettings: IDataSettings = {
  frontMatterSettingsMode: FrontMatterSettingsModes.PRIORITY,
  switchToBlockFormatIfMultiline: true
};
const frontMatterStartPattern = /^\s*={3,}/;
const frontMatterEndPattern = /={3,}\s*$/;
const blockFormatStartPattern = /^{[ \t]*(\n\r|\n)/;
const blockFormatEndPattern = /}\s*$/;
/**
 * Creates a token for the character at the given position of the token image, so that errors can point to it.
 */
const createErrorToken = (token: IToken, position: number) => {
  const index = Math.min(position, token.image.length - 1);
  const linesBefore = token.image.slice(0, index).split("\n");
  const line = token.startLine! + linesBefore.length - 1;
  const column =
    linesBefore.length === 1
      ? token.startColumn! + index
      : linesBefore[linesBefore.length - 1].length + 1;
  const offset = token.startOffset + index;
  return createTokenInstance(
    token.tokenType,
    token.image.charAt(index),
    offset,
    offset,
    line,
    line,
    column,
    column
  );
};
/**
 * The DataPlugin parses Argdown YAML front matter and YAML data of statements, arguments, headings or inferences.
 * In the ParserPlugin the Argdown lexer treats these sections as single tokens so that their contents are ignored by the Argdown parser. Instead the YAML parsing is done
 * afterwards in this plugin by traversing the produced AST and using the `js-yaml` parser for parsing the content of the FrontMatter and Data tokens.
 *
 * The parsed data is added to the AST nodes and the data model elements it is meant for.
 * If multiple data sections exist for the same argument or equivalence class, the data is merged in order of appearance (last wins).
 *
 * The front matter data is added to the topmost AST `argdown` node and to the [[IDataResponse.frontMatter]] response property.
 * By default (or if `response.data.mergeFrontMatterIntoRequest` is true) the front matter is also merged into the request object so that it can be used to configure subsequent plugins.
 *
 * If the YAML of a section is invalid, the section is skipped and an error is added to the [[IArgdownResponse.parserErrors]] response property.
 * If `request.throwExceptions` is true, an [[ArgdownPluginError]] is thrown as well.
 *
 * Depends on data of: [[ParserPlugin]]
 */
export class DataPlugin implements IArgdownPlugin {
  name = "DataPlugin";
  defaults: IDataSettings;
  tokenListeners: { [eventId: string]: ITokenNodeHandler };
  constructor(config?: IDataSettings) {
    this.defaults = defaultsDeep({}, config, defaultSettings);
    this.tokenListeners = {
      Data: (request, response, token, parentNode) => {
        let dataStr = token.image;
        let dataOffset = 0;
        const settings = this.getSettings(request);
        if (settings.switchToBlockFormatIfMultiline) {
          const match = blockFormatStartPattern.exec(dataStr);
          if (match) {
            dataOffset = match[0].length;
            dataStr = dataStr
              .substr(match[0].length)
              .replace(blockFormatEndPattern, "");
          }
        }
        const data = this.loadYaml(
          request,
          response,
          token,
          dataStr,
          dataOffset
        );
        if (parentNode) {
          parentNode.data = data;
        }
      },
      FrontMatter: (request, response, token, parentNode) => {
        const dataOffset = frontMatterStartPattern.exec(token.image)![0].length;
        const dataStr = token.image
          .replace(frontMatterStartPattern, "")
          .replace(frontMatterEndPattern, "");
        const data: any = this.loadYaml(
          request,
          response,
          token,
          dataStr,
          dataOffset
        );
        if (parentNode) {
          parentNode.data = data;
        }
        response.frontMatter = data;
        const settings = this.getSettings(request);
        if (
          data &&
          isObject(data) &&
          settings.frontMatterSettingsMode !== FrontMatterSettingsModes.IGNORE
        ) {
          if (
            settings.frontMatterSettingsMode ===
            FrontMatterSettingsModes.DEFAULT
          ) {
            defaultsDeep(request, data);
          } else {
            merge(request, data);
          }
        }
      }
    };
  }
  /**
   * Parses the YAML content of a token. Returns undefined if the YAML is invalid.
   *
   * @param dataOffset the position of dataStr in the token image
   */
  private loadYaml(
    request: IArgdownRequest,
    response: IArgdownResponse,
    token: IToken,
    dataStr: string,
    dataOffset: number
  ) {
    try {
      return yaml.load(dataStr);
    } catch (e) {
      if (!(e instanceof yaml.YAMLException)) {
        throw e;
      }
      const errorToken = createErrorToken(
        token,
        dataOffset + (e.mark?.position ?? 0)
      );
      response.parserErrors = response.parserErrors || [];
      response.parserErrors.push({
        name: "InvalidYamlException",
        message: `Invalid YAML: ${e.reason}`,
        token: errorToken,
        resyncedTokens: [],
        context: { ruleStack: [], ruleOccurrenceStack: [] }
      });
      if (request.throwExceptions) {
        throw new ArgdownPluginError(
          this.name,
          "invalid-yaml",
          `Invalid YAML at ${errorToken.startLine}:${errorToken.startColumn}: ${e.reason}`
        );
      }
      return undefined;
    }
  }
  getSettings(request: IArgdownRequest) {
    if (isObject(request.data)) {
      return request.data;
    } else {
      request.data = {};
      return request.data;
    }
  }
  prepare: IRequestHandler = (request) => {
    mergeDefaults(this.getSettings(request), this.defaults);
  };
  //   run: IRequestHandler = (request, response, logger) => {};
}
