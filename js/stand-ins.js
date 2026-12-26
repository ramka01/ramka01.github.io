// Some files in assets/ are placeholders made for this site. Put the real file in their place under
// the same name and nothing else has to change: a different size in bytes means it is the real one.
const SIZES = {
  'assets/audio/act-2.m4a': 1318950,
  'assets/audio/act-3.m4a': 1712243,
  'assets/audio/act-4.m4a': 1425093,
  'assets/video/arcane-bg.mp4': 3953819,
  'assets/video/arcane-bg-tall.mp4': 1961520,
};
const asked = {};

export const isStandIn = src => asked[src] ??= !SIZES[src] ? Promise.resolve(false)
  : fetch(src, { method: 'HEAD' }).then(r => Number(r.headers.get('content-length')) === SIZES[src], () => false);
