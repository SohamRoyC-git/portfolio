import * as THREE from "three";

// Test the radial vector projection math
const x = 1.5, y = 2.0;
const r = Math.hypot(x, y);
const ux = x / r;
const uy = y / r;
const vx = -uy;
const vy = ux;

// Check dot product u . v == 0
console.log("Dot product u.v:", ux * vx + uy * vy); // should be 0
console.log("Radial vector u:", ux.toFixed(3), uy.toFixed(3));
console.log("Perpendicular vector v:", vx.toFixed(3), vy.toFixed(3));

