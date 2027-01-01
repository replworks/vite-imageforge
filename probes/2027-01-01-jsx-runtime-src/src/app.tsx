import { cn } from './cn';
type A = { image_url: string | null; big: boolean };
const Pic = (p: { src?: string; className?: string }) => <img {...p} alt="" />;
export function App({ actor }: { actor: A }) { return <>
<img src="/cat.jpg" className="rounded if-w-480 if-crop" alt="" />
<img src={actor.image_url ?? undefined} className="rounded if-w-480" alt="" />
<img src={actor.image_url!} className={cn('size-6 if-w-96', actor.big && 'ring')} alt="" />
<img src="https://i.ytimg.com/a.jpg" className="if-w-480" alt="" />
<Pic src={actor.image_url!} className="if-w-240 if-webp" />
<img src="/plain.jpg" className="rounded" alt="" /></>; }
