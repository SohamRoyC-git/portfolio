import fs from "fs";

let code = fs.readFileSync("src/components/master/MonumentalHero.tsx", "utf8");

// Normalize line endings to LF, do replacements, then restore CRLF if needed
const isCRLF = code.includes("\r\n");
if (isCRLF) {
  code = code.replace(/\r\n/g, "\n");
}

const target = `              {/* Stargate Telemetry Tag */}
              <div className="absolute -top-7 inset-x-0 text-center font-mono text-[8px] tracking-[0.28em] text-[#FF8C38] uppercase">
                PORTAL // TRANSIT ACTIVE
              </div>
            </div>
          </div>`;

const replacement = `              {/* Stargate Telemetry Tag */}
              <div className="absolute -top-7 inset-x-0 text-center font-mono text-[8px] tracking-[0.28em] text-[#FF8C38] uppercase">
                PORTAL // TRANSIT ACTIVE
              </div>
            </div>
          </div>

          {/* 8. MECHANICAL MONOCOQUE SHUTTER (Alternative 4: Automotive Airlock Clamp) */}
          <div
            ref={mobileShutterTopRef}
            className="absolute top-0 inset-x-0 h-1/2 bg-[#060709] z-40 will-change-transform border-b border-[#FF8C38]/40 shadow-[0_4px_25px_rgba(0,0,0,0.9)] flex flex-col justify-end pb-3 px-6 pointer-events-none"
          >
            <div className="absolute inset-0 bg-[radial-gradient(#1a1d24_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />
            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono text-[#FF8C38]/70 uppercase tracking-[0.2em]">
              <span>MONOCOQUE CHAMBER // SEALING</span>
              <span>SYS.AIRLOCK.01</span>
            </div>
          </div>

          <div
            ref={mobileShutterBottomRef}
            className="absolute bottom-0 inset-x-0 h-1/2 bg-[#060709] z-40 will-change-transform border-t border-[#FF8C38]/40 shadow-[0_-4px_25px_rgba(0,0,0,0.9)] flex flex-col justify-start pt-3 px-6 pointer-events-none"
          >
            <div className="absolute inset-0 bg-[radial-gradient(#1a1d24_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />
            <div className="relative z-10 flex items-center justify-between text-[8px] font-mono text-[#FF8C38]/70 uppercase tracking-[0.2em]">
              <span>PRESSURIZED ENGINEERING CORE</span>
              <span>PHASE 02 READY</span>
            </div>
          </div>

          {/* Center Glowing Amber Laser Hairline at the Shutter Meeting Seam */}
          <div
            ref={mobileShutterLaserRef}
            className="absolute top-1/2 -translate-y-1/2 inset-x-0 h-[2px] bg-[#FF8C38] z-50 pointer-events-none will-change-transform origin-center shadow-[0_0_20px_#FF8C38,0_0_45px_rgba(255,140,56,0.85)]"
          />`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  if (isCRLF) code = code.replace(/\n/g, "\r\n");
  fs.writeFileSync("src/components/master/MonumentalHero.tsx", code, "utf8");
  console.log("Successfully patched MonumentalHero.tsx!");
} else {
  console.error("Target NOT found in MonumentalHero.tsx!");
}

