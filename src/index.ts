import { readFile } from "node:fs/promises";
import { loadEnv, type Plugin } from "vite";
import { RUNTIME_ID, transformJsx } from "./jsx-transformer.js";
import {
  resolveSettings,
  type ImageForgeOptions,
  type ImageForgeSettings,
} from "./settings.js";

export type { ImageForgeOptions } from "./settings.js";

const PACKAGE_NAME = "@replworks/vite-imageforge";
const VIRTUAL_ID = `\0${RUNTIME_ID}`;

/** Maps every line to the same line of the original source, which the transform guarantees. */
function lineMap(source: string, filename: string) {
  return {
    version: 3 as const,
    names: [],
    sources: [filename],
    sourcesContent: [source],
    mappings: `AAAA${";AACA".repeat(source.split("\n").length - 1)}`,
  };
}

export default function imageforge(options: ImageForgeOptions = {}): Plugin {
  let settings: ImageForgeSettings;

  return {
    name: PACKAGE_NAME,
    enforce: "pre",

    config() {
      return {
        optimizeDeps: { exclude: [PACKAGE_NAME] },
        ssr: { noExternal: [PACKAGE_NAME] },
      };
    },

    configResolved(config) {
      const environment =
        config.envDir === false
          ? process.env
          : loadEnv(config.mode, config.envDir, "IMAGEFORGE_");
      settings = resolveSettings(options, environment);

      if (config.command === "build" && !settings.service) {
        config.logger.warn(
          `[${PACKAGE_NAME}] No service is set, so original images are used. Set IMAGEFORGE_SERVICE or the service option.`,
        );
      }
    },

    resolveId(id) {
      return id === RUNTIME_ID ? VIRTUAL_ID : undefined;
    },

    async load(id) {
      if (id !== VIRTUAL_ID) {
        return undefined;
      }

      const urlApi = await readFile(
        new URL("./url-api.js", import.meta.url),
        "utf8",
      );
      const { baseUrl, service } = settings;

      return `${urlApi}
const settings = ${JSON.stringify({ baseUrl, service })};
export const imageForge = (path, options = {}) => imageForgeWithSettings(path, options, settings);
export const forgeSrc = (src, options) => forgeSrcWithSettings(src, options, settings);
`;
    },

    transform: {
      // Before every other plugin, wherever this one is listed: the React Compiler moves
      // class helper calls out of the element.
      order: "pre",
      handler(code, id) {
        const [filename, query = ""] = id.split("?", 2);
        if (
          !/\.[jt]sx$/.test(filename) ||
          /[\\/]node_modules[\\/]/.test(filename) ||
          /(?:^|&)(?:raw|url)(?:&|=|$)/.test(query)
        ) {
          return undefined;
        }

        const output = transformJsx(code, filename, settings.prefix);

        return output === null
          ? undefined
          : { code: output, map: lineMap(code, filename) };
      },
    },
  };
}
