const cache=new Map();
export function assetURL(name){
 if(cache.has(name))return cache.get(name);
 const pack=globalThis.__COLD_STAGE_PACK__,raw=pack?.[name];if(!raw)return './assets/'+name;
 const bytes=Uint8Array.from(atob(raw),c=>c.charCodeAt(0));
 const url=URL.createObjectURL(new Blob([bytes],{type:name.endsWith('.mp3')?'audio/mpeg':'model/gltf-binary'}));
 cache.set(name,url);delete pack[name];return url;
}
