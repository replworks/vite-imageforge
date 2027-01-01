import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  build,
  createLogger,
  createServer,
  type InlineConfig,
  type Rolldown,
} from "vite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { ImageForgeOptions } from "../src/index.js";

// The built package is tested, typed by its source, so types need no build.
const { default: imageforge } = (await import(
  new URL("../dist/index.js", import.meta.url).href
)) as typeof import("../src/index.js");

type Render = (path: string | null | undefined) => string;

const root = fileURLToPath(new URL("./fixtures/app", import.meta.url));
const PATH = "/storage/a.png";
const FORGE = "https://img.repl.net/filmo";
let temporary: string;

beforeAll(async () => {
  temporary = await mkdtemp(join(tmpdir(), "vite-app-"));
});

afterAll(async () => {
  await rm(temporary, { recursive: true, force: true });
});

function config(options: ImageForgeOptions, warnings: string[] = []) {
  const customLogger = createLogger("silent");
  customLogger.warn = (message) => void warnings.push(message);

  return {
    root,
    configFile: false,
    envDir: temporary,
    customLogger,
    // After the React plugins on purpose: the order must not matter.
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      imageforge(options),
    ],
  } satisfies InlineConfig;
}

let count = 0;

async function serverBuild(
  options: ImageForgeOptions,
  extra: InlineConfig = {},
  warnings: string[] = [],
): Promise<Render> {
  const outDir = join(temporary, `server-${++count}`);
  await build({
    ...config(options, warnings),
    ...extra,
    ssr: { noExternal: true },
    build: {
      ssr: "src/server.tsx",
      outDir,
      rolldownOptions: { output: { entryFileNames: "server.mjs" } },
    },
  });

  return (await import(pathToFileURL(join(outDir, "server.mjs")).href)).render;
}

function images(html: string): Record<string, Record<string, string>> {
  return Object.fromEntries(
    [...html.matchAll(/<img ([^>]*?)\/?>/g)].map(([, attributes]) => {
      const values = Object.fromEntries(
        [...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(
          ([, name, value]) => [name, value.replaceAll("&amp;", "&")],
        ),
      );
      return [values["data-id"], values];
    }),
  );
}

describe("server build", () => {
  it("resizes literal, data, helper, component, and direct images", async () => {
    const result = images((await serverBuild({ service: "filmo" }))(PATH));

    expect(result.literal).toMatchObject({
      src: `${FORGE}/cat.jpg?w=480&h=320&fit=fill`,
      class: "rounded",
    });
    expect(result.data.src).toBe(`${FORGE}${PATH}?w=480`);
    expect(result.data).not.toHaveProperty("class");
    expect(result.helper).toMatchObject({
      src: `${FORGE}${PATH}?w=96`,
      class: "size-6 ring",
    });
    expect(result.component.src).toBe(`${FORGE}${PATH}?w=240`);
    expect(result.plain).toMatchObject({ src: PATH, class: "rounded" });
    expect(result.direct.src).toBe(`${FORGE}${PATH}?w=64`);
  });

  it("leaves other values of src unchanged", async () => {
    const render = await serverBuild({ service: "filmo" });

    for (const path of ["https://a.test/b.jpg", "data:image/png,A", "a.png"]) {
      expect(images(render(path)).data.src).toBe(path);
    }
    for (const path of [null, undefined]) {
      expect(images(render(path)).data).not.toHaveProperty("src");
    }
  });

  it("does not add the Vite base", async () => {
    const render = await serverBuild({ service: "filmo" }, { base: "/build/" });

    expect(images(render(PATH)).data.src).toBe(`${FORGE}${PATH}?w=480`);
  });

  it("shows originals and warns once without a service", async () => {
    const warnings: string[] = [];
    const html = (await serverBuild({}, {}, warnings))(PATH);

    expect(html).not.toContain("img.repl.net");
    expect(html).not.toContain("if-");
    expect(images(html).data.src).toBe(PATH);
    expect(
      warnings.filter((warning) => warning.includes("IMAGEFORGE_SERVICE")),
    ).toHaveLength(1);
  });

  it("reads .env and lets options win", async () => {
    await writeFile(
      join(temporary, ".env"),
      "IMAGEFORGE_SERVICE=from-env\nIMAGEFORGE_BASE_URL=https://env.test\n",
    );
    try {
      expect(images((await serverBuild({}))(PATH)).data.src).toBe(
        `https://env.test/from-env${PATH}?w=480`,
      );
      expect(
        images((await serverBuild({ service: "option" }))(PATH)).data.src,
      ).toBe(`https://env.test/option${PATH}?w=480`);
    } finally {
      await rm(join(temporary, ".env"));
    }
  });
});

describe("other environments", () => {
  it("gives the same result in the development server", async () => {
    const expected = (await serverBuild({ service: "filmo" }))(PATH);
    const server = await createServer({
      ...config({ service: "filmo" }),
      cacheDir: join(temporary, "cache"),
      server: { middlewareMode: true, ws: false },
      appType: "custom",
    });
    try {
      const module = await server.ssrLoadModule("/src/server.tsx");
      expect(module.render(PATH)).toBe(expected);

      const browser = await server.transformRequest("/src/App.tsx");
      const runtime = /from "([^"]*vite-imageforge[^"]*)"/.exec(browser!.code);
      const loaded = await server.transformRequest(
        runtime![1].replace("/@id/__x00__", "\0"),
      );
      expect(loaded!.code).toContain('"service":"filmo"');
    } finally {
      await server.close();
    }
  });

  it("gives the same result in a browser build", async () => {
    const expected = (await serverBuild({ service: "filmo" }))(PATH);
    const outDir = join(temporary, "browser");
    const output = (await build({
      ...config({ service: "filmo" }),
      build: {
        outDir,
        sourcemap: true,
        lib: { entry: "src/browser.tsx", formats: ["es"], fileName: "app" },
        rolldownOptions: { external: [/^react/] },
      },
    })) as Rolldown.RolldownOutput[];
    const code = output[0].output[0].code;
    // Bare React imports resolve from the package, so the file runs here.
    const file = fileURLToPath(
      new URL(`../dist/browser-${process.pid}.mjs`, import.meta.url),
    );
    await writeFile(file, code.replace(/\n\/\/# sourceMappingURL=.*/, ""));
    try {
      const { App } = await import(pathToFileURL(file).href);
      expect(
        renderToStaticMarkup(createElement(App, { path: PATH, active: true })),
      ).toBe(expected);
    } finally {
      await rm(file);
    }

    const map = JSON.parse(await readFile(join(outDir, "app.js.map"), "utf8"));
    expect(map.sourcesContent.join()).toContain("rounded if-w-480");
  });
});

describe("files", () => {
  const source = '<img src={a} className="if-w-4" />';

  it.each([
    ["/app/a.tsx", true],
    ["/app/a.jsx?v=1", true],
    ["/app/a.ts", false],
    ["/app/a.tsx?raw", false],
    ["/app/a.tsx?url", false],
    ["/app/node_modules/b/a.jsx", false],
  ])("%s", async (id, changed) => {
    const plugin = imageforge({ service: "filmo" });
    const resolved = plugin.configResolved as (value: unknown) => void;
    resolved({ mode: "test", envDir: false, command: "serve" });
    const { handler } = plugin.transform as {
      handler: (code: string, id: string) => unknown;
    };

    expect(handler(source, id) !== undefined).toBe(changed);
  });
});
