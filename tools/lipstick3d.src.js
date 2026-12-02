/* AuraBlend 3D lipstick viewer.
   Mounts on every element with [data-lip3d]. Options come from data attributes:
     data-hex="#A72E40"  data-finish="satin|matte|gloss"  data-cap="1"  data-auto="1"  data-intro="1"  data-extend="1"
   Change it later by dispatching:  el.dispatchEvent(new CustomEvent('lip:set', { detail: { hex, finish, extend } }))
   If WebGL is missing, the element keeps its built-in SVG fallback. */
import {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Color, LatheGeometry, CylinderGeometry, Vector2,
  MeshPhysicalMaterial, MeshBasicMaterial, PlaneGeometry, CanvasTexture, DirectionalLight, AmbientLight,
  PMREMGenerator, SRGBColorSpace, NeutralToneMapping, TorusGeometry
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); }
  catch (e) { return false; }
}

const FINISH = {
  matte: { roughness: 0.82, clearcoat: 0.0, clearcoatRoughness: 0.6, sheen: 0.35 },
  satin: { roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35, sheen: 0.15 },
  gloss: { roughness: 0.16, clearcoat: 1.0, clearcoatRoughness: 0.04, sheen: 0.0 }
};

function lathe(points, seg = 96) { return new LatheGeometry(points.map(p => new Vector2(p[0], p[1])), seg); }

function bulletGeometry(r, h, slant) {
  const g = new CylinderGeometry(r, r, h, 96, 80, false);
  const pos = g.attributes.position, top = h / 2;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const cut = top - ((x + r) / (2 * r)) * slant;          // slanted plane, high on the left
    // soften the rim a touch so the tip does not look like a hard knife edge
    const edge = Math.max(0, Math.min(1, (y - (cut - 0.06)) / 0.06));
    const ny = Math.min(y, cut);
    pos.setY(i, ny);
    if (edge > 0 && y < top) { const k = 1 - 0.035 * edge; pos.setX(i, x * k); pos.setZ(i, pos.getZ(i) * k); }
  }
  g.translate(0, h / 2, 0);
  g.computeVertexNormals();
  return g;
}

function shadowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(30,8,24,.55)'); g.addColorStop(.55, 'rgba(30,8,24,.18)'); g.addColorStop(1, 'rgba(30,8,24,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

function mount(el) {
  if (el.__lip) return el.__lip;
  const opt = el.dataset;
  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 0.95;
  const canvas = renderer.domElement;
  canvas.className = 'lip3d__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  el.appendChild(canvas);

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  scene.add(new AmbientLight(0xffffff, 0.25));
  const key = new DirectionalLight(0xfff1ea, 1.6); key.position.set(3, 6, 5); scene.add(key);
  const rim = new DirectionalLight(0xffc6dc, 1.1); rim.position.set(-5, 3, -4); scene.add(rim);

  const camera = new PerspectiveCamera(30, 1, 0.1, 100);
  const hasCap = opt.cap === '1';

  /* materials */
  const gold = new MeshPhysicalMaterial({ color: 0xd9b27c, metalness: 1, roughness: 0.22, clearcoat: 0.4, clearcoatRoughness: 0.2 });
  const goldBrushed = new MeshPhysicalMaterial({ color: 0xc9a06a, metalness: 1, roughness: 0.38 });
  const lacquer = new MeshPhysicalMaterial({ color: 0x3a1232, metalness: 0.15, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
  const tint = h => new Color(h).multiplyScalar(0.68);   // lights brighten the bullet; this keeps it true to the swatch
  const pigment = new MeshPhysicalMaterial({ color: tint(opt.hex || '#a72e40'), metalness: 0, roughness: 0.42, clearcoat: 0.35, sheen: 0.15, sheenColor: new Color(0xffffff), envMapIntensity: 0.55 });

  /* the lipstick: base tube, gold collar, inner sleeve, bullet */
  const stick = new Group();
  const base = new Mesh(lathe([[0, 0], [0.5, 0], [0.6, 0.02], [0.64, 0.08], [0.645, 0.2], [0.645, 2.05], [0.64, 2.12], [0.62, 2.16], [0, 2.16]]), lacquer);
  const collar = new Mesh(lathe([[0, 2.14], [0.63, 2.14], [0.655, 2.17], [0.66, 2.22], [0.66, 2.4], [0.648, 2.45], [0.6, 2.47], [0, 2.47]]), gold);
  const sleeve = new Mesh(lathe([[0.44, 2.46], [0.5, 2.46], [0.515, 2.5], [0.515, 3.28], [0.505, 3.32], [0.45, 3.33], [0.445, 3.3], [0.445, 2.46]]), goldBrushed);
  const bulletH = 1.55, bullet = new Mesh(bulletGeometry(0.405, bulletH, 0.62), pigment);
  const bulletLow = 2.55, bulletHigh = 3.25;            // bullet base y, retracted / fully twisted up
  bullet.position.y = bulletLow;
  const band = new Mesh(new TorusGeometry(0.648, 0.012, 12, 96), gold); band.rotation.x = Math.PI / 2; band.position.y = 0.42;
  stick.add(base, collar, sleeve, bullet, band);

  const root = new Group(); root.add(stick);
  stick.rotation.z = -0.06;

  let cap = null;
  if (hasCap) {
    cap = new Group();
    const shell = new Mesh(lathe([[0, 0], [0.6, 0], [0.665, 0.04], [0.68, 0.12], [0.68, 2.05], [0.67, 2.12], [0.6, 2.16], [0, 2.16]]), lacquer);
    const capBand = new Mesh(new TorusGeometry(0.682, 0.016, 12, 96), gold); capBand.rotation.x = Math.PI / 2; capBand.position.y = 0.16;
    cap.add(shell, capBand);
    cap.rotation.z = -Math.PI / 2 + 0.02;     // lying on its side, open end away from the stick
    cap.rotation.y = 0.55;
    cap.position.set(0.95, 0.69, 0.75);
    root.add(cap);
  }

  const shadow = new Mesh(new PlaneGeometry(hasCap ? 5.2 : 3, hasCap ? 3.4 : 3), new MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.set(hasCap ? 1.0 : 0, 0.002, hasCap ? 0.5 : 0);
  root.add(shadow);
  scene.add(root);

  if (hasCap) root.position.x = -0.85;
  /* frame the lipstick so it always fits, whatever the box shape */
  function frame() {
    const needH = hasCap ? 6.4 : 5.9, needW = hasCap ? 5.6 : 2.8, look = hasCap ? 2.25 : 2.45;
    const t = Math.tan((camera.fov * Math.PI / 180) / 2);
    const dist = Math.max(needH / (2 * t), needW / (2 * t * camera.aspect));
    camera.position.set(0, look + dist * 0.085, dist); camera.lookAt(0, look, 0);
  }

  /* state */
  const target = { color: tint(opt.hex || '#a72e40'), finish: FINISH[opt.finish] || FINISH.satin, extend: opt.extend != null ? +opt.extend : 1 };
  let extend = opt.intro === '1' && !reduce ? 0 : target.extend;
  let spin = hasCap ? -0.35 : 0.5, vel = 0, dragging = false, lastX = 0, idleAt = 0;
  const auto = opt.auto !== '0' && !reduce;
  let visible = true, dirty = true;

  function applyFinish(f) {
    pigment.roughness += (f.roughness - pigment.roughness) * 0.15;
    pigment.clearcoat += (f.clearcoat - pigment.clearcoat) * 0.15;
    pigment.clearcoatRoughness += (f.clearcoatRoughness - pigment.clearcoatRoughness) * 0.15;
    pigment.sheen += (f.sheen - pigment.sheen) * 0.15;
  }

  function size() {
    const w = el.clientWidth || 300, h = el.clientHeight || 300;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 38 : 30;
    camera.updateProjectionMatrix(); frame(); dirty = true;
  }
  new ResizeObserver(size).observe(el); size();

  /* drag to turn */
  el.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; vel = 0; el.setPointerCapture && el.setPointerCapture(e.pointerId); el.classList.add('is-grabbing'); });
  el.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.012; spin += vel; dirty = true; });
  const end = () => { if (!dragging) return; dragging = false; idleAt = performance.now(); el.classList.remove('is-grabbing'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end); el.addEventListener('lostpointercapture', end);
  /* keyboard: arrow keys turn it when focused */
  el.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); spin += e.key === 'ArrowLeft' ? -0.35 : 0.35; idleAt = performance.now(); dirty = true; }
  });

  if ('IntersectionObserver' in window) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '80px' }).observe(el);

  const clock = { t: performance.now() };
  renderer.setAnimationLoop(now => {
    if (!visible || document.hidden) { clock.t = now; return; }
    const dt = Math.min(0.05, (now - clock.t) / 1000); clock.t = now;
    let moving = false;
    if (!dragging) {
      if (Math.abs(vel) > 0.0005) { spin += vel; vel *= 0.92; moving = true; }
      else if (auto && now - idleAt > 2500) { spin += dt * 0.45; moving = true; }
    }
    if (!pigment.color.equals(target.color)) {
      pigment.color.lerp(target.color, 0.12); moving = true;
      if (Math.abs(pigment.color.r - target.color.r) + Math.abs(pigment.color.g - target.color.g) + Math.abs(pigment.color.b - target.color.b) < 0.002) pigment.color.copy(target.color);
    }
    if (Math.abs(pigment.roughness - target.finish.roughness) > 0.002 || Math.abs(pigment.clearcoat - target.finish.clearcoat) > 0.002) { applyFinish(target.finish); moving = true; }
    if (Math.abs(extend - target.extend) > 0.001) { extend += (target.extend - extend) * Math.min(1, dt * 3.2); moving = true; } else extend = target.extend;
    bullet.position.y = bulletLow + (bulletHigh - bulletLow) * extend;
    bullet.rotation.y = extend * Math.PI * 1.5;       // twists up like a real lipstick
    stick.rotation.y = spin;
    
    if (moving || dirty) { renderer.render(scene, camera); dirty = false; }
  });

  const api = {
    set(d) {
      if (!d) return;
      if (d.hex) target.color = tint(d.hex);
      if (d.finish && FINISH[d.finish]) target.finish = FINISH[d.finish];
      if (typeof d.extend === 'number') target.extend = Math.max(0, Math.min(1, d.extend));
      dirty = true;
    }
  };
  if (opt.intro === '1') target.extend = 1;
  el.addEventListener('lip:set', e => api.set(e.detail));
  el.__lip = api;
  requestAnimationFrame(() => el.classList.add('is-ready'));
  return api;
}

function boot() {
  const els = document.querySelectorAll('[data-lip3d]');
  if (!els.length) return;
  if (!webglOK()) { els.forEach(el => el.classList.add('is-fallback')); return; }
  els.forEach(el => { try { mount(el); } catch (err) { el.classList.add('is-fallback'); console.warn('AuraBlend 3D viewer could not start', err); } });
}
window.AuraLip = { mount, boot };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
