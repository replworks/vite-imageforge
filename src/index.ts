import type { Plugin } from "vite";

export default function imageforge(): Plugin {
  return { name: "@replworks/vite-imageforge", enforce: "pre" };
}
