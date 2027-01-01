import { parse } from '@babel/parser'; import MagicString from 'magic-string';
const ID='virtual:imageforge',R='\0'+ID;
const dsl=(v)=>{const o={},rest=[];for(const t of v.split(/\s+/).filter(Boolean)){const m=/^if-(w|h|q)-(\d+)$/.exec(t);if(m)o[m[1]]=+m[2];else if(t==='if-crop')o.fit='fill';else if(t==='if-webp')o.f='webp';else rest.push(t)}return{o,rest}};
export default ({service}={})=>({name:'imageforge',enforce:'pre',resolveId:i=>i===ID?R:null,
load:i=>i===R?`export const forge=(s,o)=>{const S=${JSON.stringify(service??'')};if(!S||typeof s!=='string'||!/^\\/(?!\\/)/.test(s))return s;return 'https://img.repl.net/'+S+s+'?'+['w','h','fit','q','f'].filter(k=>o[k]!=null).map(k=>k+'='+o[k]).join('&')}`:null,
transform(c,id){const f=id.split('?')[0];if(!/\.[jt]sx$/.test(f)||f.includes('/node_modules/')||!c.includes('if-'))return;
const s=new MagicString(c);let n=0;const walk=x=>{if(!x||typeof x!=='object')return;if(Array.isArray(x))return x.forEach(walk);
if(x.type==='JSXOpeningElement'){const at=k=>x.attributes.find(a=>a.type==='JSXAttribute'&&a.name.name===k),cl=at('className'),sr=at('src');
if(cl){const o={};let hit=0;const lits=[];if(cl.value?.type==='StringLiteral')lits.push(cl.value);else if(cl.value?.expression?.type==='CallExpression')cl.value.expression.arguments.forEach(a=>a.type==='StringLiteral'&&lits.push(a));
for(const l of lits){const d=dsl(l.value);if(Object.keys(d.o).length){hit=1;Object.assign(o,d.o);s.overwrite(l.start+1,l.end-1,d.rest.join(' ')||' ')}}
if(hit&&sr?.value){if(o.w==null)o.w=0;n++;const e=sr.value.type==='StringLiteral'?JSON.stringify(sr.value.value):c.slice(sr.value.expression.start,sr.value.expression.end);s.overwrite(sr.value.start,sr.value.end,`{__if(${e}, ${JSON.stringify(o)})}`)}}}
for(const k in x)if(k!=='loc')walk(x[k])};walk(parse(c,{sourceType:'module',plugins:['jsx','typescript']}).program);
if(!n)return;s.prepend(`import { forge as __if } from '${ID}';`);return{code:s.toString(),map:s.generateMap({hires:true})}}});
