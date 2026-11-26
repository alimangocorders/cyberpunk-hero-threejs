import * as THREE from "three";

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";

import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

import { RGBShiftShader } from "three/addons/shaders/RGBShiftShader.js";

import "./style.css";

// =====================================
// SCENE
// =====================================

const scene = new THREE.Scene();

scene.background = new THREE.Color("#03040a");

// =====================================
// CAMERA
// =====================================

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  1000,
);

camera.position.z = 4.5;

// =====================================
// RENDERER
// =====================================

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector("#canvas"),
  antialias: true,
});

renderer.setSize(window.innerWidth, window.innerHeight);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure = 0.8;

// =====================================
// HDR ENVIRONMENT
// =====================================

const rgbeLoader = new RGBELoader();

rgbeLoader.load("/pond_bridge_night_1k.hdr", (texture) => {
  texture.mapping = THREE.EquirectangularReflectionMapping;

  scene.environment = texture;

  scene.environmentIntensity = 0.7;
});

// =====================================
// HELMET MODEL
// =====================================

let model;

let originalModelScale = 1;

const loader = new GLTFLoader();

loader.load(
  "/DamagedHelmet.gltf",

  (gltf) => {
    model = gltf.scene;

    // Calculate model dimensions
    const box = new THREE.Box3().setFromObject(model);

    const center = box.getCenter(new THREE.Vector3());

    const size = box.getSize(new THREE.Vector3());

    // Model scaling
    originalModelScale = 2.3 / Math.max(size.x, size.y, size.z);

    model.scale.setScalar(originalModelScale);

    // Center model
    model.position.copy(center).multiplyScalar(-originalModelScale);

    scene.add(model);

    updateResponsiveLayout();
  },

  undefined,

  (error) => {
    console.error("Model loading error:", error);
  },
);

// =====================================
// CYBERPUNK LOGO
// =====================================

let logo;

const textureLoader = new THREE.TextureLoader();

textureLoader.load(
  "/Cyberpunk-2077-Logo-Transparent.png",

  (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;

    const geometry = new THREE.PlaneGeometry(3.5, 1.75);

    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });

    logo = new THREE.Mesh(geometry, material);

    logo.position.set(0, -0.1, 1.2);

    scene.add(logo);

    updateResponsiveLayout();
  },

  undefined,

  (error) => {
    console.error("Logo loading error:", error);
  },
);

// =====================================
// MOUSE MOVEMENT
// =====================================

let targetRotationX = 0;
let targetRotationY = 0;

window.addEventListener("pointermove", (event) => {
  targetRotationY = (event.clientX / window.innerWidth - 0.5) * 0.5;

  targetRotationX = (event.clientY / window.innerHeight - 0.5) * 0.3;
});

// =====================================
// POSTPROCESSING
// =====================================

// Effect Composer
const composer = new EffectComposer(renderer);

// Render Pass
const renderPass = new RenderPass(scene, camera);

composer.addPass(renderPass);

// Bloom Effect
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),

  0.15, // Strength
  0.35, // Radius
  0.35, // Threshold
);

composer.addPass(bloomPass);

// RGB Shift Effect
const rgbShiftPass = new ShaderPass(RGBShiftShader);

rgbShiftPass.uniforms["amount"].value = 0.0005;

composer.addPass(rgbShiftPass);

// Output Pass
const outputPass = new OutputPass();

composer.addPass(outputPass);

// =====================================
// RESPONSIVE LAYOUT
// =====================================

function updateResponsiveLayout() {
  const width = window.innerWidth;

  // Desktop
  let cameraZ = 4.5;
  let logoScale = 1;
  let modelScale = 1;

  // Tablet
  if (width <= 768) {
    cameraZ = 5.2;
    logoScale = 0.9;
    modelScale = 0.9;
  }

  // Mobile
  if (width <= 480) {
    cameraZ = 5.8;
    logoScale = 0.75;
    modelScale = 0.85;
  }

  // Extra Small Mobile
  if (width <= 360) {
    cameraZ = 6.5;
    logoScale = 0.65;
    modelScale = 0.8;
  }

  camera.position.z = cameraZ;

  // Logo responsive scale
  if (logo) {
    logo.scale.setScalar(logoScale);
  }

  // Model responsive scale
  if (model) {
    model.scale.setScalar(originalModelScale * modelScale);
  }
}

// =====================================
// MOBILE NAVBAR
// =====================================

const menuToggle = document.querySelector(".menu-toggle");

const navLinks = document.querySelector(".nav-links");

menuToggle.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("active");

  menuToggle.setAttribute("aria-expanded", String(isOpen));

  menuToggle.textContent = isOpen ? "✕" : "☰";
});

// Close menu when a link is clicked
navLinks.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("active");

    menuToggle.textContent = "☰";

    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// =====================================
// RESIZE
// =====================================

window.addEventListener("resize", () => {
  const width = window.innerWidth;
  const height = window.innerHeight;

  // Camera
  camera.aspect = width / height;

  camera.updateProjectionMatrix();

  // Renderer
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  renderer.setSize(width, height);

  // Composer
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  composer.setSize(width, height);

  // Bloom resolution
  bloomPass.resolution.set(width, height);

  // Update responsive objects
  updateResponsiveLayout();
});

// =====================================
// ANIMATION
// =====================================

function animate() {
  requestAnimationFrame(animate);

  // Smooth mouse-following rotation
  if (model) {
    model.rotation.y = THREE.MathUtils.lerp(
      model.rotation.y,
      targetRotationY,
      0.05,
    );

    model.rotation.x = THREE.MathUtils.lerp(
      model.rotation.x,
      targetRotationX,
      0.05,
    );
  }

  // Render final postprocessed scene
  composer.render();
}

animate();
