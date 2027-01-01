import { imageForge } from "@replworks/vite-imageforge/runtime";
import { clsx as cn } from "clsx";

interface Props {
  path: string | null | undefined;
  active: boolean;
}

function Picture(props: { src?: string; className?: string }) {
  return <img {...props} data-id="component" />;
}

export function App({ path, active }: Props) {
  const src = path ?? undefined;

  return (
    <>
      <img
        data-id="literal"
        src="/cat.jpg"
        className="rounded if-w-480 if-h-320 if-crop"
      />
      <img data-id="data" src={src} className="if-w-480" />
      <img
        data-id="helper"
        src={src}
        className={cn("size-6 if-w-96", active && "ring")}
      />
      <Picture src={src} className="if-w-240" />
      <img data-id="plain" src={src} className="rounded" />
      <img data-id="direct" src={imageForge(path, { w: 64 }) ?? undefined} />
    </>
  );
}
