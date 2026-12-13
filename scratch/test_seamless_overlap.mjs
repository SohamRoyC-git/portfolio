console.log("Checking seamless overlap calculation...");
const heroHeight = 600 * 8.44; // 600vh on 844px = 5064px
const viewportHeight = 844;
const heroScrollDistance = heroHeight - viewportHeight; // 4220px

console.log("Hero scroll distance:", heroScrollDistance);
// If GrandSpatialDiscs has -mt-[100vh] (-844px), its offsetTop is 5064 - 844 = 4220px!
// That means its offsetTop is EXACTLY heroScrollDistance!
console.log("Projects offsetTop with -mt-[100vh]:", heroHeight - viewportHeight);
console.log("Does Projects arrive at top: 0 at the EXACT pixel hero unpins?", (heroHeight - viewportHeight) === heroScrollDistance);
