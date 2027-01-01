import { renderToStaticMarkup } from "react-dom/server";
import { App } from "./App";

export function render(path: string | null | undefined): string {
  return renderToStaticMarkup(<App path={path} active />);
}
