import { Rotate3d } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type * as THREE from "three";

interface Court3DThreeProps {
  courtName: string;
  courtSubtitle: string;
  availableCount: number;
  isEvening: boolean;
}

interface LightRig {
  scene: THREE.Scene;
  ambient: THREE.AmbientLight;
  sun: THREE.DirectionalLight;
  ledLights: THREE.PointLight[];
  lampMaterials: THREE.MeshStandardMaterial[];
}

export function Court3DThree({
  courtName,
  courtSubtitle,
  availableCount,
  isEvening,
}: Court3DThreeProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<LightRig | null>(null);
  const isEveningRef = useRef(isEvening);
  isEveningRef.current = isEvening;

  const [ready, setReady] = useState(false);

  // Αλλαγή φωτισμού Ημέρας / Βραδιού χωρίς επαναδημιουργία της σκηνής
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;

    if (rig.scene.background && "setHex" in rig.scene.background) {
      (rig.scene.background as THREE.Color).setHex(
        isEvening ? 0x0f172a : 0xeff6ff,
      );
    }
    rig.ambient.intensity = isEvening ? 0.35 : 0.9;
    rig.sun.intensity = isEvening ? 0.25 : 1.15;

    for (const light of rig.ledLights) {
      light.intensity = isEvening ? 18 : 0;
    }
    for (const mat of rig.lampMaterials) {
      mat.emissiveIntensity = isEvening ? 2.2 : 0;
    }
  }, [isEvening]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let animationId = 0;
    let resizeObserver: ResizeObserver | null = null;
    let cleanupFn: (() => void) | null = null;

    void (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import(
        "three/examples/jsm/controls/OrbitControls.js"
      );

      if (cancelled || !container) return;

      const width = container.clientWidth || 500;
      const height = container.clientHeight || 300;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(
        isEveningRef.current ? 0x0f172a : 0xeff6ff,
      );

      // Η κάμερα ξεκινάει από πάνω (κάτοψη) και κάνει ομαλό swoop σε 3D
      const startPos = new THREE.Vector3(0, 21, 0.8);
      const targetPos = new THREE.Vector3(12.2, 8.6, 12.2);

      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
      camera.position.copy(startPos);
      camera.lookAt(0, 0, 0);

      const renderer = new THREE.WebGLRenderer({ antialias: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.08;
      controls.enablePan = false;
      controls.minDistance = 10;
      controls.maxDistance = 26;
      controls.maxPolarAngle = Math.PI / 2.2;
      controls.autoRotate = false;
      controls.autoRotateSpeed = 0.65;

      // Φωτισμός
      const ambient = new THREE.AmbientLight(
        0xffffff,
        isEveningRef.current ? 0.35 : 0.9,
      );
      scene.add(ambient);

      const sun = new THREE.DirectionalLight(
        0xffffff,
        isEveningRef.current ? 0.25 : 1.15,
      );
      sun.position.set(12, 18, 10);
      sun.castShadow = true;
      scene.add(sun);

      // Πράσινος περιμετρικός τάπητας
      const turf = new THREE.Mesh(
        new THREE.BoxGeometry(15.5, 0.2, 9.5),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.9 }),
      );
      turf.position.y = -0.15;
      turf.receiveShadow = true;
      scene.add(turf);

      // Μπλε επιφάνεια γηπέδου padel
      const courtFloor = new THREE.Mesh(
        new THREE.BoxGeometry(12, 0.12, 6),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.75 }),
      );
      courtFloor.receiveShadow = true;
      scene.add(courtFloor);

      // Λευκές γραμμές γηπέδου
      const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const addLine = (w: number, d: number, x: number, z: number) => {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(x, 0.07, z);
        scene.add(line);
      };
      addLine(11.6, 0.08, 0, -2.85);
      addLine(11.6, 0.08, 0, 2.85);
      addLine(0.08, 5.7, -5.8, 0);
      addLine(0.08, 5.7, 5.8, 0);
      addLine(0.08, 5.7, -3.4, 0);
      addLine(0.08, 5.7, 3.4, 0);
      addLine(6.8, 0.08, 0, 0);

      // Γυάλινοι τοίχοι
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.28,
        roughness: 0.1,
        metalness: 0.05,
      });

      const backWallGeo = new THREE.BoxGeometry(0.08, 2.2, 6);
      const leftWall = new THREE.Mesh(backWallGeo, glassMat);
      leftWall.position.set(-6, 1.1, 0);
      scene.add(leftWall);

      const rightWall = new THREE.Mesh(backWallGeo, glassMat);
      rightWall.position.set(6, 1.1, 0);
      scene.add(rightWall);

      const sideWallGeo = new THREE.BoxGeometry(12, 1.8, 0.08);
      const farWall = new THREE.Mesh(sideWallGeo, glassMat);
      farWall.position.set(0, 0.9, -3);
      scene.add(farWall);

      const nearWall = new THREE.Mesh(sideWallGeo, glassMat);
      nearWall.position.set(0, 0.9, 3);
      scene.add(nearWall);

      // Μαύρο μεταλλικό πλαίσιο κλωβού
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x111827,
        metalness: 0.6,
        roughness: 0.4,
      });
      const cornerPostGeo = new THREE.BoxGeometry(0.14, 2.25, 0.14);
      for (const x of [-6, 0, 6]) {
        for (const z of [-3, 3]) {
          const post = new THREE.Mesh(cornerPostGeo, frameMat);
          post.position.set(x, 1.12, z);
          scene.add(post);
        }
      }

      // Φιλέ στο κέντρο
      const net = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 0.72),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        }),
      );
      net.rotation.y = Math.PI / 2;
      net.position.set(0, 0.42, 0);
      scene.add(net);

      const netTape = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.08, 6),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      netTape.position.set(0, 0.8, 0);
      scene.add(netTape);

      // 4 Κολώνες με LED Προβολείς
      const ledLights: THREE.PointLight[] = [];
      const lampMaterials: THREE.MeshStandardMaterial[] = [];
      const poleGeo = new THREE.CylinderGeometry(0.07, 0.07, 4.2, 8);
      const lampGeo = new THREE.BoxGeometry(0.7, 0.16, 0.25);

      for (const [x, z] of [
        [-3.2, -3.1],
        [3.2, -3.1],
        [-3.2, 3.1],
        [3.2, 3.1],
      ] as const) {
        const pole = new THREE.Mesh(poleGeo, frameMat);
        pole.position.set(x, 2.1, z);
        scene.add(pole);

        const lampMat = new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfacc15,
          emissiveIntensity: isEveningRef.current ? 2.2 : 0,
        });
        lampMaterials.push(lampMat);

        const lamp = new THREE.Mesh(lampGeo, lampMat);
        lamp.position.set(x, 4.2, z);
        scene.add(lamp);

        const pointLight = new THREE.PointLight(
          0xfef9c3,
          isEveningRef.current ? 18 : 0,
          16,
        );
        pointLight.position.set(x, 3.9, z > 0 ? z - 0.5 : z + 0.5);
        scene.add(pointLight);
        ledLights.push(pointLight);
      }

      rigRef.current = { scene, ambient, sun, ledLights, lampMaterials };
      setReady(true);

      // Swoop animation state (αν το αγγίξει ο χρήστης, σταματάει αμέσως το intro)
      let introActive = true;
      const introStart = performance.now();
      const introDuration = 850;

      const cancelIntro = () => {
        introActive = false;
        controls.autoRotate = false;
      };
      renderer.domElement.addEventListener("pointerdown", cancelIntro);

      const animate = (now: number) => {
        animationId = window.requestAnimationFrame(animate);

        if (introActive) {
          const t = Math.min(1, (now - introStart) / introDuration);
          const eased = 1 - Math.pow(1 - t, 3); // cubic ease-out
          camera.position.lerpVectors(startPos, targetPos, eased);
          camera.lookAt(0, 0, 0);

          if (t >= 1) {
            introActive = false;
            controls.autoRotate = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);
      };
      animationId = window.requestAnimationFrame(animate);

      resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      });
      resizeObserver.observe(container);

      cleanupFn = () => {
        renderer.domElement.removeEventListener("pointerdown", cancelIntro);
        controls.dispose();
        renderer.dispose();
        rigRef.current = null;
      };
    })();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animationId);
      resizeObserver?.disconnect();
      cleanupFn?.();
    };
  }, []);

  return (
    <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-border bg-slate-100 sm:h-72">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {!ready && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-medium text-muted-foreground">
          Φόρτωση 3D γηπέδου...
        </div>
      )}

      <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-full bg-white/92 px-3 py-1 text-[11px] font-bold text-brand-navy shadow-sm backdrop-blur-sm">
        <span
          className={`size-2 rounded-full ${
            isEvening
              ? "bg-padel-yellow shadow-[0_0_8px_#facc15]"
              : "bg-primary"
          }`}
        />
        <span>
          {courtName} — {courtSubtitle}
        </span>
        <span className="text-muted-foreground">•</span>
        <span className="text-primary">{availableCount} ελεύθερες ώρες</span>
      </div>

      <div className="pointer-events-none absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[10px] font-semibold text-brand-navy shadow-sm backdrop-blur-sm">
        <Rotate3d className="size-3 text-primary" />
        Σύρε για περιστροφή 360°
      </div>
    </div>
  );
}