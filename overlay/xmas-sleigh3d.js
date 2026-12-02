// Santa's sleigh in 3D for the snow globe at Christmas (xmas.js flies it across): Santa waving in his sleigh
// full of presents, pulled by five reindeer at a gallop, Rudolph in front with a glowing red nose, on golden
// reins. Drawn with three.js on its own see-through canvas, only while it is out.
// Models (CC BY 4.0): "Santa Claus" by MATB (alcides.tamaca) and "Day 6 - Reindeer" by Lilly! (LillyanneTr),
// from Sketchfab; see models/CREDITS.md. The reindeer come with only a standing loop, so the gallop is made
// here by turning their leg, neck, ear and tail bones; Santa's arms are separate pieces, turned to wave.
import * as THREE from "three";
import { GLTFLoader } from "/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "/addons/RoomEnvironment.js";

// The canvas shows the team side on, slightly from the front and above, heading right. Its picture is 1000 x 435
// "picture units" (as the flat picture before it was), so xmas.js can place sparkles on it the same way.
export const PICTURE = { width: 1000, height: 435 };
const STRIDE_SECONDS = 0.42; // one full gallop stride

export async function createSleigh3D(canvas) {
  const loader = new GLTFLoader();
  const [santaGltf, deerGltf] = await Promise.all([loader.loadAsync("/models/santa_sleigh.glb"), loader.loadAsync("/models/reindeer.glb")]);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const studio = new THREE.PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  studio.dispose();
  scene.add(new THREE.HemisphereLight(0xfff6ec, 0x6a7a9a, 1.1));
  const key = new THREE.DirectionalLight(0xfff1e0, 2.1);
  key.position.set(3, 6, 8);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe6ff, 1.2);
  rim.position.set(-4, 3, -6);
  scene.add(rim);

  const team = new THREE.Group();
  scene.add(team);

  // ---------- Santa in his sleigh ----------
  // The model's sleigh points along -x with Santa facing +z (the viewer): mirrored, it points right, where
  // the team flies, and he still faces us.
  const santa = santaGltf.scene;
  team.add(santa);
  santa.updateMatrixWorld(true);
  // His arms (upper arm, cuff, mitten), each turned about its shoulder to wave, side to side as we see it
  // (about his forward axis). Shoulders and axis in the model's own units, worked out before mirroring.
  const ARMS = [
    { parts: ["Cylinder001_26", "Torus002_27", "Cube007_30"], shoulder: new THREE.Vector3(-0.32, 0.98, 0.22) },
    { parts: ["Cylinder002_28", "Torus003_29", "Cube008_31"], shoulder: new THREE.Vector3(0.29, 0.95, 0.39) }
  ];
  const arms = ARMS.map(({ parts, shoulder }) => {
    const nodes = parts.map(name => santa.getObjectByName(name)).filter(Boolean);
    const holder = nodes[0]?.parent ?? santa;
    const pivot = new THREE.Group();
    holder.add(pivot);
    pivot.position.copy(holder.worldToLocal(shoulder.clone()));
    const origin = holder.worldToLocal(new THREE.Vector3(0, 0, 0));
    const axis = holder.worldToLocal(new THREE.Vector3(0, 0, 1)).sub(origin).normalize();
    pivot.updateMatrixWorld(true);
    for (const node of nodes) pivot.attach(node);
    return { pivot, axis };
  });
  // How far the sleigh reaches, in its own units, for where its runners touch the ground (back and bottom).
  const bounds = new THREE.Box3().setFromObject(santa);
  const lowest = santa.worldToLocal(bounds.min.clone()), highest = santa.worldToLocal(bounds.max.clone());
  santa.scale.set(-1, 1, 1);
  // Points on the sleigh, in its own (unmirrored) units: the back, the presents, the front where the reins
  // are tied, the top of Santa's hat.
  const SLEIGH_POINTS = { back: new THREE.Vector3(0.95, 0.35, 0), sack: new THREE.Vector3(0.66, 1.4, -0.2), front: new THREE.Vector3(-1.3, 0.75, 0.1), head: new THREE.Vector3(0.02, 1.75, 0.26) };
  // The back ends of the two runners (near and far side), where the trail they leave in the sky starts.
  const RUNNERS = [0.75, -0.75].map(side => new THREE.Vector3(
    highest.x - (highest.x - lowest.x) * 0.04, lowest.y + 0.03, (highest.z + lowest.z) / 2 + side * (highest.z - lowest.z) / 2));

  // ---------- The reindeer ----------
  // (three.js drops the dots from the bone names: "wrist.l" is "wristl".)
  // The model faces +z, about 13.6 tall with its antlers; scaled and turned to run right beside the sleigh.
  const DEER_SCALE = 0.105;
  // In single file, so seen from the side no reindeer hides behind another; Rudolph in front.
  const PLACES = [2.45, 3.8, 5.15, 6.5];
  const modelInverse = new THREE.Quaternion(), boneTurn = new THREE.Quaternion();
  const deer = PLACES.map((x, i) => {
    const model = i === 0 ? deerGltf.scene : cloneSkinned(deerGltf.scene);
    model.scale.setScalar(DEER_SCALE);
    model.rotation.y = Math.PI / 2;
    model.position.set(x, 0.1, 0);
    model.traverse(node => { if (node.isMesh) node.frustumCulled = false; });
    team.add(model);
    // The model's own standing loop, held still a moment in, is the pose the gallop starts from: its bind
    // pose has the head turned.
    if (deerGltf.animations[0]) {
      const mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(deerGltf.animations[0]).play();
      mixer.setTime(0.2);
    }
    model.updateMatrixWorld(true);
    model.getWorldQuaternion(modelInverse).invert();
    // Each bone with its rest turn and, in its own frame, the model's side-to-side axis (to swing legs, nod
    // the head, wag the tail) and front-to-back axis (to flap the ears).
    const bones = {};
    model.traverse(node => {
      if (!node.isBone) return;
      const inModel = modelInverse.clone().multiply(node.getWorldQuaternion(boneTurn)).invert();
      bones[node.name.replace(/_Armature.*$/, "").replace(/\./g, "")] = {
        bone: node, rest: node.quaternion.clone(),
        side: new THREE.Vector3(1, 0, 0).applyQuaternion(inModel), front: new THREE.Vector3(0, 0, 1).applyQuaternion(inModel)
      };
    });
    return { model, bones, phase: i * 0.13, baseY: 0.1 };
  });
  // Rudolph's red nose, glowing: a small bright ball on the front reindeer's muzzle, with a soft halo.
  const rudolph = deer[deer.length - 1];
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.5, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff2030, emissive: 0xff1020, emissiveIntensity: 2.2, roughness: 0.3 }));
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xff4050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(3.6);
  const head = rudolph.bones.head?.bone;
  if (head) {
    head.updateMatrixWorld(true);
    // Find the muzzle: the point of the head mesh furthest forward (+z in the model).
    const tip = muzzleOf(rudolph.model, head);
    nose.position.copy(tip);
    halo.position.copy(tip);
    head.add(nose, halo);
  }

  // ---------- Reins: golden lines from the sleigh's front to each reindeer's harness ----------
  const reinMaterial = new THREE.LineBasicMaterial({ color: 0xf2c94c, transparent: true, opacity: 0.9 });
  const reins = deer.map(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    const line = new THREE.Line(geometry, reinMaterial);
    line.frustumCulled = false;
    team.add(line);
    return line;
  });

  // ---------- The camera: from in front and a little above, the whole team in view ----------
  const camera = new THREE.PerspectiveCamera(22, PICTURE.width / PICTURE.height, 0.1, 200);
  const LOOK = new THREE.Vector3(3.3, 0.9, 0);
  camera.position.set(LOOK.x, LOOK.y + 2, 13.8);
  camera.lookAt(LOOK);

  // ---------- Each frame ----------
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  // Turns a bone from its rest: `swing` about the model's side-to-side axis (positive brings a leg's foot
  // forward), `flap` about its front-to-back axis.
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  const turn = (entry, swing = 0, flap = 0) => {
    if (!entry) return;
    q1.setFromAxisAngle(entry.side, -swing);
    q2.setFromAxisAngle(entry.front, flap);
    entry.bone.quaternion.copy(entry.rest).multiply(q1).multiply(q2);
  };
  function pose(seconds) {
    for (const d of deer) {
      const a = ((seconds / STRIDE_SECONDS + d.phase) % 1) * Math.PI * 2;
      const s = Math.sin(a), c = Math.cos(a);
      const b = d.bones;
      // A gallop: the front legs reach forward together (one just after the other) and sweep back, the
      // knees folding as they come forward; the hind legs half a stride later, pushing off.
      const front = k => Math.sin(a + k), hind = k => Math.sin(a + Math.PI + k);
      turn(b.shoulderl, 0.7 * front(0)); turn(b.shoulderr, 0.7 * front(0.4));
      turn(b.wristl, -0.9 * Math.max(0, Math.cos(a))); turn(b.wristr, -0.9 * Math.max(0, Math.cos(a + 0.4)));
      turn(b.thighl, 0.6 * hind(0)); turn(b.thighr, 0.6 * hind(0.4));
      turn(b.calfl, 0.7 * Math.max(0, Math.cos(a + Math.PI))); turn(b.calfr, 0.7 * Math.max(0, Math.cos(a + Math.PI + 0.4)));
      // The back rocks with the stride, the head nods against it, ears and tail stream and bob.
      turn(b.chest, 0.06 * s); turn(b.hip, -0.05 * s);
      turn(b.neck, -0.08 * c); turn(b.head, 0.06 * c);
      turn(b.earl, -0.35, 0.15 * s); turn(b.earr, -0.35, -0.15 * s);
      turn(b.tail, 0.3 + 0.25 * s);
      // The body bounds up with each stride.
      d.model.position.y = d.baseY + Math.max(0, Math.sin(a)) * 0.14;
    }
    // Santa waves, his two arms out of step.
    arms[0].pivot.quaternion.setFromAxisAngle(arms[0].axis, 0.35 * Math.sin(seconds * 7));
    arms[1].pivot.quaternion.setFromAxisAngle(arms[1].axis, -0.35 * Math.sin(seconds * 7 + 1.3));
    // The sleigh rocks gently behind the team.
    santa.rotation.z = 0.035 * Math.sin(seconds * 4.5);
    santa.position.y = 0.05 * Math.sin(seconds * 4.5 + 1);
    // Reins: from the sleigh's front, sagging a little, to each reindeer's chest.
    team.updateMatrixWorld(true);
    const front = santa.localToWorld(tmp.copy(SLEIGH_POINTS.front));
    deer.forEach((d, i) => {
      const chest = d.bones.chest?.bone ?? d.model;
      chest.getWorldPosition(tmp2);
      const positions = reins[i].geometry.attributes.position;
      positions.setXYZ(0, front.x, front.y, front.z);
      positions.setXYZ(1, (front.x + tmp2.x) / 2, (front.y + tmp2.y) / 2 - 0.12, (front.z + tmp2.z) / 2);
      positions.setXYZ(2, tmp2.x, tmp2.y, tmp2.z);
      positions.needsUpdate = true;
    });
    // Rudolph's nose pulses.
    nose.material.emissiveIntensity = 1.6 + 1.2 * (0.5 + 0.5 * Math.sin(seconds * 6));
    halo.material.opacity = 0.55 + 0.35 * Math.sin(seconds * 6);
  }

  // Where a point of the team is on the canvas, in picture units.
  function toPicture(world) {
    tmp.copy(world).project(camera);
    return { x: (tmp.x + 1) / 2 * PICTURE.width, y: (1 - tmp.y) / 2 * PICTURE.height };
  }
  return {
    // Sizes the drawing to the canvas's size on screen (call when that changes).
    resize(cssWidth, cssHeight, scale = 1) {
      renderer.setPixelRatio(Math.min(3, Math.max(1, scale * devicePixelRatio)));
      renderer.setSize(cssWidth, cssHeight, false);
    },
    render(seconds) {
      pose(seconds);
      renderer.render(scene, camera);
    },
    // Points on the picture, for the sparkles and the trail: the back of the sleigh, the presents, Santa's
    // head, the reindeers' hooves, the back ends of the runners.
    points() {
      const at = name => toPicture(santa.localToWorld(tmp2.copy(SLEIGH_POINTS[name])));
      const hooves = [];
      for (const d of deer) {
        for (const name of ["wristl", "wristr", "footl", "footr"]) {
          const bone = d.bones[name]?.bone;
          if (bone) hooves.push(toPicture(bone.getWorldPosition(new THREE.Vector3())));
        }
      }
      const runners = RUNNERS.map(point => toPicture(santa.localToWorld(tmp2.copy(point))));
      return { back: at("back"), sack: at("sack"), head: at("head"), hooves, runners };
    }
  };
}

// A copy of a skinned model with its own skeleton (Object3D.clone would share the bones).
function cloneSkinned(source) {
  const clone = source.clone(true);
  const sourceBones = new Map(), cloneBones = new Map();
  source.traverse(node => { if (node.isBone) sourceBones.set(node.name, node); });
  clone.traverse(node => { if (node.isBone) cloneBones.set(node.name, node); });
  clone.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const skeleton = node.skeleton;
    const bones = skeleton.bones.map(bone => cloneBones.get(bone.name));
    node.bind(new THREE.Skeleton(bones, skeleton.boneInverses), node.bindMatrix);
  });
  return clone;
}

// The front of the head mesh around a head bone, in the bone's own space: the vertex furthest along +z.
function muzzleOf(model, head) {
  model.updateMatrixWorld(true);
  const toHead = new THREE.Matrix4().copy(head.matrixWorld).invert();
  let best = null, bestZ = -Infinity;
  const v = new THREE.Vector3();
  model.traverse(node => {
    if (!node.isSkinnedMesh) return;
    const position = node.geometry.attributes.position;
    const headIndex = node.skeleton.bones.indexOf(head);
    const skinIndex = node.geometry.attributes.skinIndex, skinWeight = node.geometry.attributes.skinWeight;
    for (let i = 0; i < position.count; i++) {
      // Only vertices that move mostly with the head.
      let weight = 0;
      for (let k = 0; k < 4; k++) if (skinIndex.getComponent(i, k) === headIndex) weight += skinWeight.getComponent(i, k);
      if (weight < 0.6) continue;
      node.getVertexPosition(i, v);
      v.applyMatrix4(node.matrixWorld);
      // Forward for the model is +z in its own space; in the world it is turned with the model.
      const forward = v.clone().applyMatrix4(new THREE.Matrix4().copy(model.matrixWorld).invert()).z;
      if (forward > bestZ) { bestZ = forward; best = v.clone(); }
    }
  });
  return best ? best.applyMatrix4(toHead) : new THREE.Vector3(0, 0, 0);
}

// A soft round glow, drawn once.
function glowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const g = canvas.getContext("2d");
  const gradient = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,1)");
  gradient.addColorStop(0.4, "rgba(255,255,255,.35)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gradient;
  g.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
