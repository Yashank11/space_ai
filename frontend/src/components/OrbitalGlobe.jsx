import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

const EARTH_RADIUS_UNITS = 3.0;

export default function OrbitalGlobe({
  satellites = [],
  conjunctions = [],
  selectedSatellite = null,
  onSelectSatellite = () => {},
  selectedConjunction = null,
  dtHours = 0.0
}) {
  const containerRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const satGroupRef = useRef(null);
  const orbitLinesRef = useRef(null);
  const conjunctionLinesRef = useRef(null);
  const animFrameId = useRef(null);

  const [hoveredSat, setHoveredSat] = useState(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const scaleECIToWorld = (x, y, z) => {
    const scale = EARTH_RADIUS_UNITS / 6371.0;
    return new THREE.Vector3(x * scale, z * scale, -y * scale);
  };

  useEffect(() => {
    if (!containerRef.current) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      45,
      containerRef.current.clientWidth / containerRef.current.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 4, 10);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(containerRef.current.clientWidth, containerRef.current.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x00f0ff, 1.2);
    dirLight.position.set(10, 10, 10);
    scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0x7928ca, 0.8);
    backLight.position.set(-10, -5, -10);
    scene.add(backLight);

    // NASA / JPL Aerospace Earth Globe
    const earthGeo = new THREE.SphereGeometry(EARTH_RADIUS_UNITS, 64, 64);
    const earthMat = new THREE.MeshPhongMaterial({
      color: 0x050f26,
      emissive: 0x01081a,
      wireframe: false,
      shininess: 25,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    scene.add(earthMesh);

    // Lat/Lon Grid lines
    const gridMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.12
    });
    const gridMesh = new THREE.Mesh(earthGeo, gridMat);
    scene.add(gridMesh);

    // Atmosphere Outer Aura Glow
    const atmosGeo = new THREE.SphereGeometry(EARTH_RADIUS_UNITS * 1.05, 32, 32);
    const atmosMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.08,
      side: THREE.BackSide
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    scene.add(atmosMesh);

    // Equator Ring
    const equatorGeo = new THREE.RingGeometry(EARTH_RADIUS_UNITS * 1.01, EARTH_RADIUS_UNITS * 1.02, 64);
    const equatorMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, side: THREE.DoubleSide, transparent: true, opacity: 0.25 });
    const equatorMesh = new THREE.Mesh(equatorGeo, equatorMat);
    equatorMesh.rotation.x = Math.PI / 2;
    scene.add(equatorMesh);

    // Groups
    const satGroup = new THREE.Group();
    scene.add(satGroup);
    satGroupRef.current = satGroup;

    const orbitLinesGroup = new THREE.Group();
    scene.add(orbitLinesGroup);
    orbitLinesRef.current = orbitLinesGroup;

    const conjunctionLinesGroup = new THREE.Group();
    scene.add(conjunctionLinesGroup);
    conjunctionLinesRef.current = conjunctionLinesGroup;

    // Interaction setup
    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    const handleMouseDown = (e) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / containerRef.current.clientWidth) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / containerRef.current.clientHeight) * 2 + 1;

      if (isDragging) {
        const deltaX = e.clientX - previousMousePosition.x;
        earthMesh.rotation.y += deltaX * 0.005;
        gridMesh.rotation.y += deltaX * 0.005;
        satGroup.rotation.y += deltaX * 0.005;
        orbitLinesGroup.rotation.y += deltaX * 0.005;
        conjunctionLinesGroup.rotation.y += deltaX * 0.005;

        previousMousePosition = { x: e.clientX, y: e.clientY };
      }

      // Raycast satellite hover
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(satGroup.children);
      if (intersects.length > 0) {
        const sat = intersects[0].object.userData;
        setHoveredSat(sat);
        setTooltipPos({ x: e.clientX, y: e.clientY });
      } else {
        setHoveredSat(null);
      }
    };

    const handleClick = (e) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / containerRef.current.clientWidth) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / containerRef.current.clientHeight) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(satGroup.children);
      if (intersects.length > 0) {
        const sat = intersects[0].object.userData;
        onSelectSatellite(sat);
      }
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    const domEl = containerRef.current;
    domEl.addEventListener('mousedown', handleMouseDown);
    domEl.addEventListener('click', handleClick);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    const animate = () => {
      earthMesh.rotation.y += 0.0004;
      gridMesh.rotation.y += 0.0004;
      satGroup.rotation.y += 0.0004;
      orbitLinesGroup.rotation.y += 0.0004;
      conjunctionLinesGroup.rotation.y += 0.0004;

      renderer.render(scene, camera);
      animFrameId.current = requestAnimationFrame(animate);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animFrameId.current);
      domEl.removeEventListener('mousedown', handleMouseDown);
      domEl.removeEventListener('click', handleClick);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('resize', handleResize);
      if (rendererRef.current && rendererRef.current.domElement) {
        domEl.removeChild(rendererRef.current.domElement);
      }
    };
  }, []);

  // Smooth Camera Fly-To Zoom when satellite selected
  useEffect(() => {
    if (!selectedSatellite || !cameraRef.current) return;
    const pos = scaleECIToWorld(selectedSatellite.x || 0, selectedSatellite.y || 0, selectedSatellite.z || 0);

    // Target position slightly offset for cinematic camera framing
    const targetPos = new THREE.Vector3(pos.x * 1.8, pos.y * 1.8, pos.z * 1.8);
    
    // Smooth camera interpolation
    let frame = 0;
    const animateFlyTo = () => {
      if (frame < 30 && cameraRef.current) {
        cameraRef.current.position.lerp(targetPos, 0.1);
        cameraRef.current.lookAt(pos);
        frame++;
        requestAnimationFrame(animateFlyTo);
      }
    };
    animateFlyTo();
  }, [selectedSatellite]);

  // Render Satellite Markers
  useEffect(() => {
    if (!satGroupRef.current) return;

    while (satGroupRef.current.children.length > 0) {
      satGroupRef.current.remove(satGroupRef.current.children[0]);
    }

    const satGeo = new THREE.SphereGeometry(0.045, 8, 8);

    satellites.forEach((sat) => {
      let colorHex = 0x00f0ff;
      if (sat.is_anomaly) colorHex = 0xff9f1c;
      if (sat.OBJECT_TYPE === 'DEBRIS') colorHex = 0x8090a8;

      if (selectedConjunction) {
        if (
          sat.NORAD_CAT_ID === selectedConjunction.object_a.norad_id ||
          sat.NORAD_CAT_ID === selectedConjunction.object_b.norad_id
        ) {
          colorHex = 0xff2e63;
        }
      }

      if (selectedSatellite && sat.NORAD_CAT_ID === selectedSatellite.NORAD_CAT_ID) {
        colorHex = 0x00e676;
      }

      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const mesh = new THREE.Mesh(satGeo, mat);
      const pos = scaleECIToWorld(sat.x || 0, sat.y || 0, sat.z || 0);
      mesh.position.copy(pos);

      mesh.userData = sat;
      satGroupRef.current.add(mesh);
    });
  }, [satellites, selectedSatellite, selectedConjunction]);

  // Render Danger Conjunction Rays
  useEffect(() => {
    if (!conjunctionLinesRef.current) return;

    while (conjunctionLinesRef.current.children.length > 0) {
      conjunctionLinesRef.current.remove(conjunctionLinesRef.current.children[0]);
    }

    conjunctions.forEach((conj) => {
      const satA = satellites.find((s) => s.NORAD_CAT_ID === conj.object_a.norad_id);
      const satB = satellites.find((s) => s.NORAD_CAT_ID === conj.object_b.norad_id);

      if (satA && satB) {
        const posA = scaleECIToWorld(satA.x, satA.y, satA.z);
        const posB = scaleECIToWorld(satB.x, satB.y, satB.z);

        const lineGeo = new THREE.BufferGeometry().setFromPoints([posA, posB]);
        const isSelected = selectedConjunction && selectedConjunction.id === conj.id;
        const colorHex = isSelected || conj.risk_level === 'HIGH' ? 0xff2e63 : 0xff9f1c;

        const lineMat = new THREE.LineDashedMaterial({
          color: colorHex,
          linewidth: isSelected ? 3 : 1,
          scale: 1,
          dashSize: 0.1,
          gapSize: 0.05,
        });

        const line = new THREE.Line(lineGeo, lineMat);
        line.computeLineDistances();
        conjunctionLinesRef.current.add(line);
      }
    });
  }, [conjunctions, satellites, selectedConjunction]);

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Satellite Hover Tooltip Card */}
      {hoveredSat && (
        <div
          className="fixed z-40 glass-panel p-2.5 rounded-lg border border-space-cyan shadow-2xl font-mono text-xs pointer-events-none space-y-1"
          style={{ left: tooltipPos.x + 15, top: tooltipPos.y - 40 }}
        >
          <div className="font-bold text-white flex items-center gap-1.5">
            <span>🛰️ {hoveredSat.OBJECT_NAME}</span>
            <span className="text-[10px] text-space-cyan">#{hoveredSat.NORAD_CAT_ID}</span>
          </div>
          <div className="text-[10px] text-gray-300 grid grid-cols-2 gap-x-2">
            <div>Alt: <strong className="text-white">{hoveredSat.alt_km || hoveredSat.ALTITUDE} km</strong></div>
            <div>Vel: <strong className="text-white">{hoveredSat.speed_kms || hoveredSat.VELOCITY} km/s</strong></div>
            <div>Inc: <strong className="text-white">{hoveredSat.INCLINATION}°</strong></div>
            <div>Status: <strong className="text-space-success">NOMINAL</strong></div>
          </div>
        </div>
      )}

      {/* Legend & Camera Control Hint */}
      <div className="absolute bottom-4 left-4 glass-panel p-3 rounded-xl flex items-center gap-4 text-xs font-mono border border-space-border">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-space-cyan animate-pulse"></span>
          <span className="text-gray-300">Active Payload</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-space-warning"></span>
          <span className="text-gray-300">Orbital Anomaly</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-space-alert animate-pulse-fast"></span>
          <span className="text-gray-300">Conjunction Threat</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-gray-400"></span>
          <span className="text-gray-300">Debris Field</span>
        </div>
        <div className="text-gray-500 border-l border-gray-700 pl-3">
          Click satellite to zoom & open Digital Twin
        </div>
      </div>
    </div>
  );
}
