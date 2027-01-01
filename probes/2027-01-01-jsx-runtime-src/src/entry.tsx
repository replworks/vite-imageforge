import { renderToStaticMarkup } from 'react-dom/server'; import { App } from './app';
export const out = renderToStaticMarkup(<App actor={{ image_url: '/storage/actor-images/a.png', big: true }} />).replaceAll('><','>\n<'); export const none = renderToStaticMarkup(<App actor={{ image_url: null, big: false }} />).split('/>')[1];
