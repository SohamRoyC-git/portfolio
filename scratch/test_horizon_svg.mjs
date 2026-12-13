import { spawn } from "child_process";
import fs from "fs";
import http from "http";

const edgePath = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const artifactDir = "C:/Users/roych/.gemini/antigravity/brain/9902c63b-eecd-4106-b61b-3af04bb3cb9e";
const HTTP_PORT = 3126;
const CDP_PORT = 9320;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=390, height=844, initial-scale=1">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      width: 390px;
      height: 844px;
      background: #060709;
      overflow: hidden;
      font-family: system-ui, -apple-system, sans-serif;
      position: relative;
    }
    
    /* 1. Deep Atmospheric Sky Canvas */
    .sky {
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, 
        #06040A 0%, 
        #0E0814 30%, 
        #1A0C16 55%, 
        #2E1410 72%, 
        #4A1D0B 85%, 
        #6B2B0A 100%
      );
    }

    /* Ambient Dawn Horizon Diffusion */
    .sky-glow {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 80px;
      height: 440px;
      background: radial-gradient(ellipse 140% 75% at 50% 95%, 
        rgba(255, 140, 56, 0.45) 0%, 
        rgba(245, 158, 11, 0.22) 40%, 
        rgba(180, 83, 9, 0.10) 65%, 
        transparent 85%
      );
      pointer-events: none;
    }

    /* Starlit Celestial Dust Texture (Fading with Dawn) */
    .stars {
      position: absolute;
      inset: 0;
      opacity: 0.25;
      background-image: 
        radial-gradient(circle at 18% 15%, rgba(255,255,255,0.8) 1px, transparent 1px),
        radial-gradient(circle at 72% 22%, rgba(255,215,160,0.7) 1.5px, transparent 1.5px),
        radial-gradient(circle at 45% 32%, rgba(255,255,255,0.5) 1px, transparent 1px),
        radial-gradient(circle at 85% 12%, rgba(255,255,255,0.7) 1px, transparent 1px),
        radial-gradient(circle at 30% 45%, rgba(255,180,120,0.6) 1px, transparent 1px);
      background-size: 160px 160px;
      pointer-events: none;
    }

    /* 2. Volumetric God Rays (Soft Feathered SVG) */
    .god-rays {
      position: absolute;
      left: -20px;
      right: -20px;
      bottom: 80px;
      height: 520px;
      mix-blend-mode: screen;
      pointer-events: none;
      filter: blur(4px);
    }

    /* 3. Celestial Sun (Atmospheric Organic Orb) */
    .sun-orb {
      position: absolute;
      left: 50%;
      bottom: 155px;
      transform: translateX(-50%);
      width: 150px;
      height: 150px;
      border-radius: 50%;
      background: radial-gradient(circle, 
        #FFFDF8 0%, 
        #FEF3C7 22%, 
        #FBBF24 50%, 
        #EA580C 75%, 
        transparent 95%
      );
      box-shadow: 
        0 0 35px rgba(255, 235, 180, 0.9), 
        0 0 80px rgba(255, 140, 56, 0.7),
        0 0 150px rgba(245, 158, 11, 0.45);
      pointer-events: none;
    }

    /* Anamorphic Horizontal Flare Streaks */
    .lens-flare {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 228px;
      height: 2px;
      background: linear-gradient(90deg, 
        transparent 0%, 
        rgba(255, 140, 56, 0.3) 25%, 
        rgba(255, 245, 220, 0.95) 50%, 
        rgba(255, 140, 56, 0.3) 75%, 
        transparent 100%
      );
      box-shadow: 0 0 16px rgba(255, 180, 80, 0.85);
      pointer-events: none;
    }

    /* 4. Multi-Layer Organic Alpine Silhouettes (SVG) */
    .mountain-layer {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 380px;
      pointer-events: none;
    }

    /* 5. Ghibli Terrace Deck & Railing Silhouette */
    .terrace-railing {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 120px;
      pointer-events: none;
    }

    /* 6. Quote Overlay */
    .quote-box {
      position: absolute;
      top: 130px;
      left: 24px;
      right: 24px;
      color: #EAD7C0;
      z-index: 20;
    }
    .quote-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.22em;
      text-transform: uppercase;
      color: #CBB59D;
      margin-bottom: 12px;
      padding-bottom: 6px;
      border-bottom: 1px solid rgba(234, 215, 192, 0.2);
    }
    .quote-tag-left { color: #EAD7C0; }
    .quote-tag-right { color: #FF8C38; }
    
    .quote-text {
      font-size: 21px;
      font-weight: 900;
      line-height: 1.25;
      text-transform: uppercase;
      letter-spacing: -0.01em;
      color: #FFFDF8;
      text-shadow: 0 0 25px rgba(255, 140, 56, 0.5), 0 2px 10px rgba(0,0,0,0.9);
      margin-bottom: 14px;
    }

    .quote-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 9px;
      font-family: monospace;
      letter-spacing: 0.16em;
      color: #CBB59D;
      padding-top: 6px;
      border-top: 1px solid rgba(234, 215, 192, 0.2);
    }
  </style>
</head>
<body>
  <!-- 1. Deep Atmospheric Sky Canvas -->
  <div class="sky"></div>
  <div class="sky-glow"></div>
  <div class="stars"></div>

  <!-- 2. Volumetric God Rays (Soft SVG Beams) -->
  <svg class="god-rays" viewBox="0 0 500 500" preserveAspectRatio="none">
    <defs>
      <linearGradient id="softRay" x1="0.5" y1="1" x2="0.5" y2="0">
        <stop offset="0%" stop-color="#FFE0B2" stop-opacity="0.55" />
        <stop offset="40%" stop-color="#FFB74D" stop-opacity="0.30" />
        <stop offset="75%" stop-color="#FF7043" stop-opacity="0.10" />
        <stop offset="100%" stop-color="#FF5722" stop-opacity="0" />
      </linearGradient>
    </defs>
    <!-- Soft radiant volumetric light cones emanating from sun center (250, 420) -->
    <polygon points="250,420 50,0 110,0" fill="url(#softRay)" opacity="0.65" />
    <polygon points="250,420 140,0 195,0" fill="url(#softRay)" opacity="0.85" />
    <polygon points="250,420 220,0 270,0" fill="url(#softRay)" opacity="0.95" />
    <polygon points="250,420 295,0 350,0" fill="url(#softRay)" opacity="0.85" />
    <polygon points="250,420 380,0 440,0" fill="url(#softRay)" opacity="0.65" />
    <polygon points="250,420 0,60 40,20" fill="url(#softRay)" opacity="0.45" />
    <polygon points="250,420 460,20 500,60" fill="url(#softRay)" opacity="0.45" />
  </svg>

  <!-- 3. Celestial Sun Orb & Anamorphic Flare -->
  <div class="sun-orb"></div>
  <div class="lens-flare"></div>

  <!-- 4. Multi-Layer Organic Alpine Silhouettes (SVG) -->
  <svg class="mountain-layer" viewBox="0 0 1000 600" preserveAspectRatio="none">
    <defs>
      <linearGradient id="distantMtnGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2D1426" stop-opacity="0.75" />
        <stop offset="100%" stop-color="#140713" stop-opacity="0.95" />
      </linearGradient>
      <linearGradient id="midMtnGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#190A15" />
        <stop offset="100%" stop-color="#090308" />
      </linearGradient>
      <linearGradient id="foreMtnGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0A0407" />
        <stop offset="100%" stop-color="#030103" />
      </linearGradient>
    </defs>

    <!-- Layer 4A: Distant Grand Alpine Range (Smooth sweeping glacial crests) -->
    <path d="M0,320 
             C80,300 140,250 200,240 
             C260,230 310,270 370,230 
             C430,190 480,210 540,190 
             C600,170 660,230 730,190 
             C800,150 860,220 920,200 
             C960,190 980,210 1000,200 
             L1000,600 L0,600 Z" fill="url(#distantMtnGrad)" />

    <!-- Layer 4B: Midground Rolling Ridges & Organic Pine Forests (Behind & In Front of Sun) -->
    <path d="M0,360 
             C40,350 70,330 110,335 
             C150,340 180,300 230,290 
             C280,280 320,310 360,285 
             C400,260 440,275 480,250 
             C520,225 560,240 600,220 
             C650,240 690,210 740,225 
             C790,240 840,270 890,260 
             C940,250 970,270 1000,265 
             L1000,600 L0,600 Z" fill="url(#midMtnGrad)" />

    <!-- Layer 4C: Foreground Dark Woodland Ridge with Pine Tree Silhouette Accents -->
    <path d="M0,430 
             C50,420 90,400 140,410 
             C190,420 230,380 290,375 
             C350,370 410,395 470,360 
             C530,330 580,360 640,340 
             C700,320 760,350 820,330 
             C880,310 940,340 1000,320 
             L1000,600 L0,600 Z" fill="url(#foreMtnGrad)" />
  </svg>

  <!-- 5. Ghibli Terrace Deck & Railing Silhouette -->
  <svg class="terrace-railing" viewBox="0 0 1000 200" preserveAspectRatio="none">
    <!-- Balustrade Top Handrail with Warm Sun Reflection Rim -->
    <rect x="0" y="80" width="1000" height="14" fill="#080306" rx="2" />
    <line x1="0" y1="80" x2="1000" y2="80" stroke="#FF8C38" stroke-width="1.5" stroke-opacity="0.45" />

    <!-- Subtle Baluster Vertical Spindles -->
    <g fill="#070205">
      <rect x="40" y="94" width="6" height="106" />
      <rect x="90" y="94" width="6" height="106" />
      <rect x="140" y="94" width="6" height="106" />
      <rect x="190" y="94" width="6" height="106" />
      <rect x="240" y="94" width="6" height="106" />
      <rect x="290" y="94" width="6" height="106" />
      <rect x="340" y="94" width="6" height="106" />
      <rect x="390" y="94" width="6" height="106" />
      <rect x="440" y="94" width="6" height="106" />
      <rect x="490" y="94" width="6" height="106" />
      <rect x="540" y="94" width="6" height="106" />
      <rect x="590" y="94" width="6" height="106" />
      <rect x="640" y="94" width="6" height="106" />
      <rect x="690" y="94" width="6" height="106" />
      <rect x="740" y="94" width="6" height="106" />
      <rect x="790" y="94" width="6" height="106" />
      <rect x="840" y="94" width="6" height="106" />
      <rect x="890" y="94" width="6" height="106" />
      <rect x="940" y="94" width="6" height="106" />
    </g>

    <!-- Bottom Deck Floor -->
    <rect x="0" y="170" width="1000" height="30" fill="#030102" />

    <!-- Organic Bonsai & Terrace Vines in Silhouette (Corners) -->
    <path d="M0,90 C25,75 40,65 55,75 C70,85 85,60 100,75 C115,90 120,70 135,85 L135,120 L0,120 Z" fill="#060205" opacity="0.95" />
    <path d="M865,85 C880,70 895,90 910,75 C925,60 940,85 955,75 C970,65 985,75 1000,90 L1000,120 L865,120 Z" fill="#060205" opacity="0.95" />
  </svg>

  <!-- 6. Quote Overlay -->
  <div class="quote-box">
    <div class="quote-meta">
      <span class="quote-tag-left">ARCHITECTURAL STATEMENT</span>
      <span class="quote-tag-right">TERRACE PERSPECTIVE</span>
    </div>
    <div class="quote-text">
      TRUE POWER LIES NOT IN MOVING AT THE SPEED OF THE MACHINE,<br/>
      <span style="color: #FF8C38;">BUT IN COMMANDING THE SILENCE</span><br/>
      BETWEEN ITS THOUGHTS.
    </div>
    <div class="quote-footer">
      <span>SOHAM ROYCHOUDHURY · CREED</span>
      <span style="color: #FF8C38;">2026</span>
    </div>
  </div>
</body>
</html>
`;

async function main() {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(htmlContent);
  });

  server.listen(HTTP_PORT, "127.0.0.1");
  console.log(`Test server running at http://127.0.0.1:${HTTP_PORT}`);

  const edge = spawn(
    edgePath,
    [
      "--headless",
      "--disable-gpu",
      `--remote-debugging-port=${CDP_PORT}`,
      `--window-size=390,844`,
      `http://127.0.0.1:${HTTP_PORT}`,
    ],
    { stdio: "ignore" }
  );

  await sleep(1500);

  try {
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const tabs = await listRes.json();
    const p = tabs.find((t) => t.type === "page");

    if (!p) {
      console.error("Could not find CDP page");
      return;
    }

    const ws = new WebSocket(p.webSocketDebuggerUrl);
    await new Promise((res) => ws.addEventListener("open", res, { once: true }));

    let msgId = 1;
    function send(method, params = {}) {
      return new Promise((resolve) => {
        const id = msgId++;
        const handler = (e) => {
          const resp = JSON.parse(e.data);
          if (resp.id === id) {
            ws.removeEventListener("message", handler);
            resolve(resp.result);
          }
        };
        ws.addEventListener("message", handler);
        ws.send(JSON.stringify({ id, method, params }));
      });
    }

    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });

    await sleep(600);

    const shot = await send("Page.captureScreenshot", { format: "png" });
    fs.writeFileSync(`${artifactDir}/horizon_dawn_concept_v2.png`, Buffer.from(shot.data, "base64"));
    console.log("Screenshot written to horizon_dawn_concept_v2.png");

    ws.close();
  } finally {
    edge.kill();
    server.close();
  }
}

main().catch(console.error);
