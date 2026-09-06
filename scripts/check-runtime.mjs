import assert from 'node:assert/strict';
import {readFileSync, readdirSync, existsSync} from 'node:fs';
import {resolve, dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import vm from 'node:vm';
import * as THREE from '../dist/vendor/three.module.js';

// Exercise the real app module with a simulated DOM, texture loader and renderer.
// This catches startup and frame-loop integration errors. It does not render pixels.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
for (const mobile of [false, true]) {
  const frames = [], elements = new Map(), loaded = [];
  let shaderHooks = 0;
  class Element {
    constructor(id) {this.id = id; this.style = {}; this.hidden = id === 'error'; this.handlers = {};}
    addEventListener(name, fn) {(this.handlers[name] ||= []).push(fn);}
    setAttribute() {}
    appendChild() {}
    focus() {}
    setPointerCapture() {}
    getBoundingClientRect() {return {left: 0, top: 0, width: 66, height: 66};}
    async fire(name, event = {}) {for (const fn of this.handlers[name] || []) await fn(event);}
  }
  const element = id => {
    if (!elements.has(id)) elements.set(id, new Element(id));
    return elements.get(id);
  };
  const doc = {
    hidden: false, getElementById: element, addEventListener() {},
    body: {classList: {toggle() {}, remove() {}}}, documentElement: {}
  };
  class TextureLoader {
    async loadAsync(url) {
      assert(existsSync(fileURLToPath(url)), `Missing texture: ${url}`);
      loaded.push(url);
      const texture = new THREE.Texture(); texture.name = url; return texture;
    }
  }
  class Renderer {
    constructor() {
      this.domElement = new Element('canvas');
      this.capabilities = {maxSamples: 4, getMaxAnisotropy: () => 16};
      this.extensions = {has: () => true}; this.shadowMap = {};
      this.info = {reset() {}, render: {triangles: 0}};
      this.ratio = 1;
    }
    setSize(w, h) {this.width = w; this.height = h;}
    setPixelRatio(r) {this.ratio = r;}
    getDrawingBufferSize(v) {return v.set(this.width * this.ratio, this.height * this.ratio);}
    setRenderTarget() {}
    render() {}
    async compileAsync(scene) {
      const materials = new Set();
      scene.traverse(o => {if (o.material) materials.add(o.material); if (o.customDepthMaterial) materials.add(o.customDepthMaterial);});
      for (const material of materials) {
        if (!material.isMeshStandardMaterial && !material.isMeshDepthMaterial) continue;
        const base = material.isMeshDepthMaterial ? THREE.ShaderLib.depth : THREE.ShaderLib.standard;
        const shader = {vertexShader: base.vertexShader, fragmentShader: base.fragmentShader, uniforms: {}};
        material.onBeforeCompile(shader, this); shaderHooks++;
        assert(!shader.vertexShader.includes('undefined') && !shader.fragmentShader.includes('undefined'));
      }
    }
  }
  const context = vm.createContext({
    console, URL, performance, document: doc, innerWidth: mobile ? 390 : 1440,
    innerHeight: mobile ? 844 : 900, devicePixelRatio: 2,
    matchMedia: query => ({matches: query.includes('coarse') && mobile}),
    requestAnimationFrame: fn => frames.push(fn),
    setTimeout: (fn, delay) => {if (!delay) queueMicrotask(fn); return 1;}, clearTimeout() {}
  });
  context.window = context; context.addEventListener = () => {};
  const exports = {...THREE, TextureLoader, WebGLRenderer: Renderer};
  const three = new vm.SyntheticModule(Object.keys(exports), function () {
    for (const [name, value] of Object.entries(exports)) this.setExport(name, value);
  }, {context});
  const modules = new Map();
  const paths = ['dist/forest.js', ...readdirSync(resolve(root, 'dist/lib')).filter(f => f.endsWith('.js')).map(f => `dist/lib/${f}`)];
  for (const file of paths) {
    const path = resolve(root, file);
    modules.set(path, new vm.SourceTextModule(readFileSync(path, 'utf8'), {
      context, identifier: path, initializeImportMeta(meta) {meta.url = pathToFileURL(path).href;}
    }));
  }
  const app = modules.get(resolve(root, 'dist/forest.js'));
  await app.link((specifier, ref) => {
    const path = resolve(dirname(ref.identifier), specifier);
    if (path.endsWith('/vendor/three.module.js')) return three;
    assert(modules.has(path), `Unknown module: ${path}`); return modules.get(path);
  });
  await app.evaluate();
  assert.equal(context.__forestInfo.version, 3);
  assert.equal(context.__forestInfo.treeVariants, 12);
  assert.equal(element('error').hidden, true);
  assert.equal(element('loading').style.opacity, '0');
  assert(loaded.length === 16 && shaderHooks > 0);
  assert(loaded.some(url => url.endsWith(`tree_bark_03_diff_${mobile ? '1k' : '4k'}.jpg`)));
  let now = performance.now();
  const frame = () => {assert(frames.length > 0); frames.shift()(now += 16.67);};
  frame(); frame();
  for (const mode of ['mist', 'evening', 'morning']) {
    element('atmosphere').value = mode; await element('atmosphere').fire('change'); frame();
  }
  await element('walk').fire('click'); frame();
  await element('reset').fire('click'); frame();
  for (const detail of ['balanced', 'high', 'balanced']) {
    element('quality').value = detail; await element('quality').fire('change');
    await new Promise(setImmediate); frame();
    assert.equal(context.__forestInfo.quality, detail);
  }
  const {createMaterials} = modules.get(resolve(root, 'dist/lib/materials.js')).namespace;
  const mats = await createMaterials(new Renderer(), {value: 0}, {value: 1}, null, false);
  const pending = mats.setDetail('balanced');
  await mats.setDetail('high'); await pending;
  assert(mats.wood.map.name.endsWith('_diff_4k.jpg'), 'A stale request overrode the latest quality choice');
  await mats.setDetail('balanced');
  assert(mats.leafDepth.alphaMap === mats.leaves.alphaMap, 'Leaf shadows use a stale alpha map');
  console.log(`${mobile ? 'Mobile' : 'Desktop'} app simulation passed: startup, frames, atmospheres, walking, reset, quality changes and texture race.`);
}
console.log('GPU shader compilation, visual quality and frame rate require browser/device testing.');
