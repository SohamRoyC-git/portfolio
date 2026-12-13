import * as THREE from "three";

const clipX = 0.5, clipY = 0.5, clipW = 2.0;
const len = Math.hypot(clipX, clipY);
const ux = clipX / len;
const uy = clipY / len;
const vx = -uy;
const vy = ux;

console.log("Clip space radial vector:", ux.toFixed(3), uy.toFixed(3));
console.log("Clip space perp vector:", vx.toFixed(3), vy.toFixed(3));

