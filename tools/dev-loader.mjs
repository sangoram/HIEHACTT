// Sends the functions' "@netlify/blobs" import to the local stand-in (tools/blobs-stub.mjs).
export async function resolve(specifier, context, next) {
  if (specifier === '@netlify/blobs') return { url: new URL('./blobs-stub.mjs', import.meta.url).href, shortCircuit: true };
  return next(specifier, context);
}
