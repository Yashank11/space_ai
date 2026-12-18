import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { gstime } from 'satellite.js';
import { landDots } from '../lib/earthDots';
import { writeScenePos, orbitPath, sunDirScene, latLonToScene } from '../lib/orbit';

const css = (name) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim().split(/\s+/).map(Number);
  return new THREE.Color(v[0] / 255, v[1] / 255, v[2] / 255);
};

const KIND_INDEX = { payload: 0, debris: 1, rocket: 2 };

const pointVS = `
  attribute float aKind; attribute float aOn;
  uniform float uSize; uniform float uPixel;
  varying float vKind; varying float vOn;
  void main(){
    vKind = aKind; vOn = aOn;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aOn < 0.5 ? 0.0 : uSize * uPixel * (3.2 / -mv.z);
  }`;
const pointFS = `
  uniform vec3 uPay; uniform vec3 uDeb; uniform vec3 uRoc; uniform float uAlpha;
  varying float vKind; varying float vOn;
  void main(){
    vec2 c = gl_PointCoord - 0.5; float d = length(c);
    if (d > 0.5) discard;
    vec3 col = vKind < 0.5 ? uPay : (vKind < 1.5 ? uDeb : uRoc);
    gl_FragColor = vec4(col, uAlpha * smoothstep(0.5, 0.35, d));
  }`;

export default function Globe({ apiRef, sats, visible, clockRef, selectedId, focusIds, observer, theme, onSelect, onHover, followSelected, ghostPath }) {
  const mountRef = useRef(null);
  const api = useRef({ clockRef }); // the render loop starts before the prop-sync effect runs
  const [ready, setReady] = useState(false);

  // --- scene setup (once) ---
  useEffect(() => {
    const el = mountRef.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 200);
    camera.position.set(2.2, 1.6, 3.4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.minDistance = 1.25; controls.maxDistance = 16; controls.rotateSpeed = 0.5;
    controls.enablePan = false;

    const sunU = { value: new THREE.Vector3(1, 0, 0) };
    // Ocean sphere with terminator + ink rim
    const ocean = new THREE.Mesh(
      new THREE.SphereGeometry(1, 96, 64),
      new THREE.ShaderMaterial({
        uniforms: { uSun: sunU, uDay: { value: css('globe-ocean') }, uInk: { value: css('ink') }, uShade: { value: css('ink') }, uNight: { value: 0.18 } },
        vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vW;
          void main(){ vN = normalize(normalMatrix*normal); vW = normalize((modelMatrix*vec4(position,1.)).xyz);
          vec4 mv = modelViewMatrix*vec4(position,1.); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 uSun; uniform vec3 uDay; uniform vec3 uInk; uniform vec3 uShade; uniform float uNight;
          varying vec3 vN; varying vec3 vV; varying vec3 vW;
          void main(){ float l = smoothstep(-0.08, 0.12, dot(vW, uSun));
            vec3 c = mix(mix(uDay, uShade, uNight), uDay, l);
            float rim = pow(1.0 - max(dot(vN, vV), 0.0), 4.0);
            gl_FragColor = vec4(mix(c, uInk, rim*0.85), 1.0); }`,
      }),
    );
    scene.add(ocean);

    // Land dots
    const lp = landDots(42000);
    const landGeo = new THREE.BufferGeometry();
    landGeo.setAttribute('position', new THREE.BufferAttribute(lp, 3));
    const landMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uSun: sunU, uInk: { value: css('globe-land') }, uDay: { value: css('globe-ocean') }, uPixel: { value: renderer.getPixelRatio() } },
      vertexShader: `uniform float uPixel; varying float vL; uniform vec3 uSun;
        void main(){ vL = smoothstep(-0.1, 0.15, dot(normalize(position), uSun));
        vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_PointSize = uPixel*(8.0/-mv.z); }`,
      fragmentShader: `uniform vec3 uInk; uniform vec3 uDay; varying float vL;
        void main(){ vec2 c = gl_PointCoord-.5; if(length(c)>.5) discard; gl_FragColor = vec4(uInk, mix(0.55, 0.95, vL)); }`,
    });
    const land = new THREE.Points(landGeo, landMat);
    scene.add(land);

    // Graticule
    const gratMat = new THREE.LineBasicMaterial({ color: css('mute'), transparent: true, opacity: 0.25 });
    const grat = new THREE.Group();
    for (let lat = -60; lat <= 60; lat += 30) {
      const pts = []; for (let lon = 0; lon <= 360; lon += 4) pts.push(new THREE.Vector3(...latLonToScene(lat, lon, 1.002)));
      grat.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gratMat));
    }
    for (let lon = 0; lon < 360; lon += 30) {
      const pts = []; for (let lat = -90; lat <= 90; lat += 4) pts.push(new THREE.Vector3(...latLonToScene(lat, lon, 1.002)));
      grat.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), gratMat));
    }
    scene.add(grat);

    // Satellites
    const satGeo = new THREE.BufferGeometry();
    const satMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uSize: { value: 1.6 }, uPixel: { value: renderer.getPixelRatio() }, uAlpha: { value: 0.9 }, uPay: { value: css('cobalt') }, uDeb: { value: css('risk') }, uRoc: { value: css('caution') } },
      vertexShader: pointVS, fragmentShader: pointFS,
    });
    const satPts = new THREE.Points(satGeo, satMat);
    satPts.frustumCulled = false;
    scene.add(satPts);

    // Selection + focus markers
    const ringTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(32, 32, 24, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 10); g.moveTo(32, 54); g.lineTo(32, 64); g.moveTo(0, 32); g.lineTo(10, 32); g.moveTo(54, 32); g.lineTo(64, 32); g.stroke();
      return new THREE.CanvasTexture(c);
    })();
    const selSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: css('cobalt'), depthTest: false, sizeAttenuation: false }));
    selSprite.scale.set(0.05, 0.05, 1); selSprite.visible = false; scene.add(selSprite);
    const focusSprites = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex, color: css('risk'), depthTest: false, sizeAttenuation: false })); s.scale.set(0.045, 0.045, 1); s.visible = false; scene.add(s); return s; });

    const orbitMat = new THREE.LineBasicMaterial({ color: css('cobalt'), transparent: true, opacity: 0.95 });
    const orbitLine = new THREE.Line(new THREE.BufferGeometry(), orbitMat); orbitLine.frustumCulled = false; scene.add(orbitLine);
    const ghostMat = new THREE.LineDashedMaterial({ color: css('nominal'), dashSize: 0.03, gapSize: 0.02 });
    const ghostLine = new THREE.Line(new THREE.BufferGeometry(), ghostMat); ghostLine.frustumCulled = false; scene.add(ghostLine);
    const focusLines = [0, 1].map(() => { const l = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: css('risk'), transparent: true, opacity: 0.8 })); l.frustumCulled = false; scene.add(l); return l; });

    // Observer pin
    const obsMarker = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 12), new THREE.MeshBasicMaterial({ color: css('nominal') }));
    obsMarker.visible = false; scene.add(obsMarker);

    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
      camera.aspect = w / h; camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize); ro.observe(el); resize();

    // Picking
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let downAt = null;
    const pick = (ev) => {
      const r = renderer.domElement.getBoundingClientRect();
      mouse.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      raycaster.setFromCamera(mouse, camera);
      raycaster.params.Points.threshold = 0.012 * camera.position.length();
      const hits = raycaster.intersectObject(satPts).filter((h) => (api.current.visible?.[h.index] ?? 1) && h.point.length() > 0.5);
      // ignore points hidden behind the Earth
      const front = hits.find((h) => {
        const ray = new THREE.Ray(camera.position, h.point.clone().sub(camera.position).normalize());
        const hitEarth = ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3());
        return !hitEarth || hitEarth.distanceTo(camera.position) > h.point.distanceTo(camera.position);
      });
      return front ? { index: front.index, x: ev.clientX - r.left, y: ev.clientY - r.top } : null;
    };
    const onMove = (ev) => { const h = pick(ev); api.current.onHover?.(h ? { sat: api.current.sats?.[h.index], x: h.x, y: h.y } : null); renderer.domElement.style.cursor = h ? 'pointer' : 'grab'; };
    const onDown = (ev) => { downAt = [ev.clientX, ev.clientY]; };
    const onUp = (ev) => {
      if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 4) return;
      const h = pick(ev); if (h) api.current.onSelect?.(api.current.sats?.[h.index].id);
    };
    renderer.domElement.addEventListener('pointermove', onMove);
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);
    renderer.domElement.addEventListener('pointerleave', () => api.current.onHover?.(null));

    // Render loop with sliced propagation
    let raf; let cursor = 0; let lastSun = 0; let lastOrbit = 0;
    const tmp = new Float32Array(3);
    const occRay = new THREE.Ray(); const occDir = new THREE.Vector3(); const occHit = new THREE.Vector3();
    const earthSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const a = api.current;
      const now = a.clockRef.current.now();
      const date = new Date(now);
      const gmst = gstime(date);
      const n = a.sats?.length ?? 0;
      const posAttr = satGeo.getAttribute('position');
      if (n && posAttr) {
        const arr = posAttr.array;
        const budget = a.clockRef.current.speed > 30 ? n : Math.min(n, 5000);
        for (let k = 0; k < budget; k++) { writeScenePos(a.sats[cursor], date, gmst, arr, cursor); cursor = (cursor + 1) % n; }
        posAttr.needsUpdate = true;
      }
      if (now - lastSun > 20000 || Math.abs(now - lastSun) > 600000) { sunU.value.set(...sunDirScene(date)); lastSun = now; }

      const setSprite = (sprite, id) => {
        const idx = a.indexOf?.get(id);
        if (idx === undefined) { sprite.visible = false; return null; }
        if (!writeScenePos(a.sats[idx], date, gmst, tmp, 0)) { sprite.visible = false; return null; }
        sprite.position.set(tmp[0], tmp[1], tmp[2]); sprite.visible = true;
        // markers draw through the Earth so they are never lost, but dim when the Earth hides them
        occRay.origin.copy(camera.position); occDir.copy(sprite.position).sub(camera.position);
        const dist = occDir.length(); occRay.direction.copy(occDir.normalize());
        const hit = occRay.intersectSphere(earthSphere, occHit);
        sprite.material.opacity = hit && hit.distanceTo(camera.position) < dist - 1e-3 ? 0.3 : 1;
        return sprite.position;
      };
      const selPos = a.selectedId != null ? setSprite(selSprite, a.selectedId) : (selSprite.visible = false, null);
      (a.focusIds ?? []).forEach((id, k) => setSprite(focusSprites[k], id));
      if (!a.focusIds?.length) focusSprites.forEach((s) => { s.visible = false; });

      // refresh orbit paths every ~0.5 s of real time
      const t = performance.now();
      if (t - lastOrbit > 500) {
        lastOrbit = t;
        const sel = a.selectedId != null ? a.sats?.[a.indexOf?.get(a.selectedId)] : null;
        orbitLine.visible = !!sel;
        if (sel) orbitLine.geometry.setFromPoints(orbitPath(sel, date).map((p) => new THREE.Vector3(...p)));
        (a.focusIds ?? []).forEach((id, k) => {
          const s = a.sats?.[a.indexOf?.get(id)];
          focusLines[k].visible = !!s;
          if (s) focusLines[k].geometry.setFromPoints(orbitPath(s, date, 160).map((p) => new THREE.Vector3(...p)));
        });
        if (!a.focusIds?.length) focusLines.forEach((l) => { l.visible = false; });
        ghostLine.visible = !!a.ghostPath?.length;
        if (a.ghostPath?.length) { ghostLine.geometry.setFromPoints(a.ghostPath.map((p) => new THREE.Vector3(...p))); ghostLine.computeLineDistances(); }
      }
      if (a.followSelected && selPos) {
        const dist = camera.position.length();
        const target = selPos.clone().normalize().multiplyScalar(Math.max(dist, 2.2));
        camera.position.lerp(target, 0.04);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    api.current = {
      ...api.current, renderer, scene, camera, controls, satGeo, satMat, ocean, landMat, gratMat, orbitMat, ghostMat, selSprite, focusSprites, focusLines, obsMarker,
      flyTo: (vec) => {
        const target = new THREE.Vector3(...vec).normalize().multiplyScalar(Math.max(camera.position.length(), 2.6));
        const from = camera.position.clone(); let k = 0;
        const step = () => { k += 0.05; camera.position.lerpVectors(from, target, 1 - (1 - k) ** 3); if (k < 1) requestAnimationFrame(step); };
        step();
      },
      zoom: (f) => { camera.position.multiplyScalar(f); },
      snapshot: () => renderer.domElement.toDataURL('image/png'),
    };
    setReady(true);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); el.removeChild(renderer.domElement); };
  }, []);

  // --- keep live props in the ref the loop reads ---
  useEffect(() => {
    Object.assign(api.current, { clockRef, selectedId, focusIds, onSelect, onHover, followSelected, ghostPath });
  }, [clockRef, selectedId, focusIds, onSelect, onHover, followSelected, ghostPath]);

  // --- rebuild satellite buffers when the catalog changes ---
  useEffect(() => {
    if (!ready) return;
    const a = api.current;
    const n = sats.length;
    a.sats = sats;
    a.indexOf = new Map(sats.map((s, i) => [s.id, i]));
    const pos = new Float32Array(n * 3);
    const kind = new Float32Array(n);
    sats.forEach((s, i) => { kind[i] = KIND_INDEX[s.kind] ?? 0; });
    const date = new Date(clockRef.current.now()); const g = gstime(date);
    sats.forEach((s, i) => writeScenePos(s, date, g, pos, i));
    a.satGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    a.satGeo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
    a.satGeo.setAttribute('aOn', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    a.satMat.uniforms.uSize.value = n > 8000 ? 1.25 : n > 2000 ? 1.6 : 2.4;
  }, [sats, ready, clockRef]);

  // --- visibility mask (filters) ---
  useEffect(() => {
    if (!ready) return;
    const a = api.current;
    const attr = a.satGeo.getAttribute('aOn');
    if (!attr || !visible || attr.count !== visible.length) return;
    attr.array.set(visible); attr.needsUpdate = true;
    a.visible = visible;
  }, [visible, ready]);

  // --- observer marker ---
  useEffect(() => {
    if (!ready) return;
    const m = api.current.obsMarker;
    if (!observer) { m.visible = false; return; }
    const p = new THREE.Vector3(...latLonToScene(observer.lat, observer.lon, 1.025));
    m.position.copy(p); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), p.clone().normalize().negate()); m.visible = true;
  }, [observer, ready]);

  // --- theme colours ---
  useEffect(() => {
    if (!ready) return;
    const a = api.current;
    a.ocean.material.uniforms.uDay.value = css('globe-ocean');
    a.ocean.material.uniforms.uInk.value = css('ink');
    // night side darkens toward ink on paper, toward the background in Night Ops (where ink is light)
    a.ocean.material.uniforms.uShade.value = theme === 'night' ? css('paper') : css('ink');
    a.ocean.material.uniforms.uNight.value = theme === 'night' ? 0.7 : 0.18;
    a.landMat.uniforms.uInk.value = css('globe-land');
    a.gratMat.color = css('mute');
    a.satMat.uniforms.uPay.value = css('cobalt'); a.satMat.uniforms.uDeb.value = css('risk'); a.satMat.uniforms.uRoc.value = css('caution');
    a.orbitMat.color = css('cobalt'); a.selSprite.material.color = css('cobalt');
    a.ghostMat.color = css('nominal'); a.obsMarker.material.color = css('nominal');
    a.focusSprites.forEach((s) => { s.material.color = css('risk'); });
    a.focusLines.forEach((l) => { l.material.color = css('risk'); });
  }, [theme, ready]);

  useEffect(() => { if (ready && apiRef) apiRef.current = api.current; }, [ready, apiRef]);

  return <div ref={mountRef} className="absolute inset-0" />;
}
