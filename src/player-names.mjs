export const NAME_LIMIT=10;
const segmenter=typeof Intl.Segmenter==='function'?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
export function characters(value){const text=String(value??'');return segmenter?Array.from(segmenter.segment(text),part=>part.segment):Array.from(text)}
// Count visible Unicode characters, not UTF-16 units. Never restrict a writing system.
export function limitName(value){return characters(value).slice(0,NAME_LIMIT).join('')}
export function playerName(value,fallback){return limitName(String(value??'').trim())||fallback}
