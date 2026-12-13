import * as THREE from "three";

console.log("Three.js version:", THREE.REVISION);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(45, 16 / 9, 0.1, 100);
console.log("Camera created at:", camera.position);

const laptopBase = new THREE.BoxGeometry(2.2, 0.06, 1.5);
console.log("Laptop geometry vertices count:", laptopBase.attributes.position.count);

