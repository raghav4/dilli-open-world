// Reads an .fbx file in Node with three.js's own loader (textures are handled separately).
import fs from 'node:fs';
const img = () => ({ addEventListener() {}, removeEventListener() {}, style: {} });
globalThis.window ??= globalThis; globalThis.self ??= globalThis; globalThis.document ??= { createElementNS: img, createElement: img };
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
export function readFBX(file) { const b = fs.readFileSync(file), w = console.warn; console.warn = () => {}; try { return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); } finally { console.warn = w; } }
