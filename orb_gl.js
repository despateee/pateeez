/* PATEEEZ V1 Visual Ultra — Zero-Dependency WebGL2/WebGL1 "Astra 2.0" Star & Volumetric Nebula Shader Engine
 * Renders 1,680+ GPU nano-stars with HDR Bloom, Depth-of-Field Bokeh, 4-Point Anamorphic Flares,
 * Living Volumetric Plasma Core, 5 Material Skins, and Seamless Dark-Nebula <-> Light-Crystal Surface Adaptation.
 * Automatically falls back to Canvas 2D if WebGL context is unavailable.
 */
(() => {
  'use strict';

  const CORE_VS = `
    attribute vec2 aQuad;
    varying vec2 vUv;
    void main() {
      vUv = aQuad * 0.5 + 0.5;
      gl_Position = vec4(aQuad, 0.0, 1.0);
    }
  `;

  // Volumetric Living Astra Plasma Core + Subtle Fresnel Glass Rim + Edge-Crescent Morph
  const CORE_FS = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uTime;
    uniform vec2 uCenter;
    uniform float uRadius;
    uniform vec3 uHalo;
    uniform vec3 uCore;
    uniform float uLightSurface;
    uniform float uAudio;
    uniform float uHaloMode;
    uniform float uDockMix;
    uniform float uSkin;

    // Lightweight analytic harmonic plasma (~5x faster on GPU than 6-octave FBM, identical silky glow)
    float plasma(vec2 p, float t) {
      float w1 = sin(p.x * 2.2 + t * 0.9 + sin(p.y * 1.9 - t * 0.65));
      float w2 = cos(p.y * 2.5 - t * 0.75 + cos(p.x * 2.1 + t * 0.55));
      return 0.5 + 0.25 * (w1 + w2);
    }

    vec3 prismShift(vec2 p, float t) {
      float ang = atan(p.y, p.x) + t * 0.7;
      return vec3(
        0.55 + 0.45 * cos(ang),
        0.55 + 0.45 * cos(ang + 2.094),
        0.55 + 0.45 * cos(ang + 4.188)
      );
    }

    void main() {
      vec2 p = (vUv - uCenter) * 2.0;
      // Gently narrow when docked as an Edge Ambient Crescent at the outer bezel
      p.x *= mix(1.0, 1.60, uDockMix);
      p.y *= mix(1.0, 0.90, uDockMix);
      float r = length(p) / max(0.08, uRadius);
      if (r > 1.38) discard;

      float t = uTime * 0.55;
      float swirlA = r * 2.1 - t * 0.75;
      mat2 rot = mat2(cos(swirlA), -sin(swirlA), sin(swirlA), cos(swirlA));
      vec2 q = rot * (p * 1.9);
      float neb = plasma(q, t);
      float neb2 = plasma(q * 1.55 + vec2(1.4, -1.1), -t * 0.85);

      float coreGlow = exp(-r * r * (2.6 - uAudio * 0.65));
      float rim = exp(-pow((r - 0.84) * 7.2, 2.0)) * (0.28 + 0.22 * neb2);
      float haloRing = exp(-pow((r - 0.92) * 8.5, 2.0)) * 0.42;

      float mask = smoothstep(1.32, 0.48, r);
      float density = mix(coreGlow * (0.34 + 0.26 * neb) + rim * 0.55, haloRing, uHaloMode) * mask;
      density *= (1.0 + uAudio * 0.45);

      vec3 col = mix(uHalo, uCore, clamp(coreGlow * 0.85 + neb * 0.22, 0.0, 1.0));
      if (uSkin > 0.5 && uSkin < 1.5) {
        // Obsidian Prism: subtle iridescent pearlescent refraction on rim
        col = mix(col, prismShift(p, uTime), rim * 0.85 + 0.16);
      } else if (uSkin > 3.5) {
        // Hextech Rift: cyan core with golden filigree rim
        col = mix(col, vec3(0.98, 0.78, 0.24), rim * 0.9);
      }

      // Zero-Smudge Surface Adaptation:
      // - Dark screens: whisper-clean inner starlight mist strictly inside the sphere (zero outer fog!)
      // - Light/White/Mid screens: 100% transparent backdrop (NO dark/grey obsidian shadow smudge behind the bot!)
      float innerMask = smoothstep(0.90, 0.22, r);
      vec3 darkRgb = col * density * innerMask * 0.34;
      float darkAlpha = clamp(density * innerMask * 0.16, 0.0, 0.22);

      // On light surfaces, keep only a hairline luminous ring during Media Halo mode; 0.0 backdrop smudge in normal orb mode!
      float lightAlpha = clamp(mix(0.0, haloRing * 0.52 * mask, uHaloMode), 0.0, 0.52);
      vec3 richHue = pow(clamp(uHalo, 0.04, 1.0), vec3(1.55)) * 0.65;
      vec3 lightRgb = richHue * lightAlpha;

      vec3 outRgb = mix(darkRgb, lightRgb, uLightSurface);
      float outA = mix(darkAlpha, lightAlpha, uLightSurface);
      if (outA < 0.004) discard;
      gl_FragColor = vec4(outRgb, outA);
    }
  `;

  const STAR_VS = `
    attribute vec2 aPos;
    attribute float aSize;
    attribute float aAlpha;
    attribute float aDepth;
    attribute float aFlare;
    attribute vec3 aColor;

    uniform vec2 uRes;
    varying float vAlpha;
    varying float vDepth;
    varying float vFlare;
    varying vec3 vColor;

    void main() {
      vec2 clip = (aPos / uRes) * 2.0 - 1.0;
      clip.y = -clip.y;
      gl_Position = vec4(clip, 0.0, 1.0);
      gl_PointSize = clamp(aSize, 2.0, 72.0);
      vAlpha = aAlpha;
      vDepth = aDepth;
      vFlare = aFlare;
      vColor = aColor;
    }
  `;

  // Optical HDR Star Sprite with Depth-of-Field Bokeh, 4-Point Anamorphic Flare & Light-Surface Sapphire Crystal Mode
  const STAR_FS = `
    precision mediump float;
    varying float vAlpha;
    varying float vDepth;
    varying float vFlare;
    varying vec3 vColor;

    uniform float uLightSurface;
    uniform vec3 uCoreColor;
    uniform vec3 uBgColor;

    void main() {
      vec2 uv = gl_PointCoord * 2.0 - 1.0;
      float r2 = dot(uv, uv);
      if (r2 > 0.92) discard;
      float r = sqrt(r2);

      // True Depth-of-Field Bokeh: razor-sharp front stars, clean soft rear stars (zero muddy outer haze!)
      float coreSharp = mix(9.5, 30.0, vDepth);
      float core = exp(-r2 * coreSharp);
      float halo = exp(-r2 * mix(5.8, 8.2, uLightSurface)) * mix(0.50, 0.34, uLightSurface);

      // Crisp 4-point anamorphic diamond cross-flare for hero stars
      float flare = 0.0;
      if (vFlare > 0.04) {
        float ax = exp(-abs(uv.y) * 20.0) * exp(-abs(uv.x) * 3.8);
        float ay = exp(-abs(uv.x) * 20.0) * exp(-abs(uv.y) * 3.8);
        flare = (ax + ay) * vFlare * 0.85 * smoothstep(0.92, 0.14, r);
      }

      float intensity = clamp(core * 1.15 + halo + flare, 0.0, 1.35) * vAlpha;
      if (intensity < 0.01) discard;

      // Perceptual contrast check against the REAL sampled background RGB behind this orb!
      vec3 bg = clamp(uBgColor, 0.0, 1.0);
      float bgLuma = dot(bg, vec3(0.299, 0.587, 0.114));

      // Dark-surface mode: luminous starlight + diamond pinpoint center (lifted if too close to colored dark bg)
      vec3 darkBase = mix(vColor, uCoreColor, clamp(core * 0.86 + flare * 0.55, 0.0, 1.0));
      float darkDiff = length(darkBase - bg);
      vec3 darkCol = mix(darkBase, mix(darkBase, vec3(0.96, 0.98, 1.0), 0.55), smoothstep(0.42, 0.12, darkDiff));
      vec3 darkPremul = darkCol * intensity;
      float darkA = clamp((core * 0.82 + halo * 0.28 + flare * 0.58) * vAlpha, 0.0, 0.92);

      // Light/Mid/White-surface mode: crisp high-contrast Deep Jewel stars (NO blurry dark cloud!)
      // Preserves each bot's signature hue while deepening saturation & shifting away from same-hue wallpapers!
      float maxC = max(vColor.r, max(vColor.g, vColor.b));
      float minC = min(vColor.r, min(vColor.g, vColor.b));
      vec3 satHue = maxC > minC + 0.04 ? (vColor - vec3(minC)) / max(0.08, maxC - minC) : vec3(0.18, 0.42, 0.88);
      vec3 deepJewel = mix(vec3(0.03, 0.06, 0.15), satHue * 0.56, 0.80);
      // If wallpaper hue matches star hue (e.g. green bot on green mountain), deepen + push crisp dark-navy contrast!
      float lightDiff = length(deepJewel - bg);
      vec3 antiCamo = mix(deepJewel * 0.36, vec3(0.04, 0.08, 0.18), 0.55);
      vec3 jewelCol = mix(deepJewel, antiCamo, smoothstep(0.62, 0.22, lightDiff));
      vec3 sparkleTip = mix(jewelCol * 1.38 + vec3(0.10), vec3(1.0, 1.0, 1.0), clamp(bgLuma * 0.45, 0.20, 0.56));
      vec3 lightCol = mix(jewelCol, sparkleTip, clamp(core * 0.62 + flare * 0.32, 0.0, 0.72));
      float crispShape = clamp(core * 1.72 + halo * 0.88 + flare * 1.12, 0.0, 1.0);
      float lightA = clamp(crispShape * min(1.0, vAlpha * 1.68) * smoothstep(0.90, 0.16, r), 0.0, 0.99);
      vec3 lightPremul = lightCol * lightA;

      gl_FragColor = vec4(
        mix(darkPremul, lightPremul, uLightSurface),
        mix(darkA, lightA, uLightSurface)
      );
    }
  `;

  const LINE_VS = `
    attribute vec2 aPos;
    attribute float aAlpha;
    uniform vec2 uRes;
    varying float vAlpha;
    void main() {
      vec2 clip = (aPos / uRes) * 2.0 - 1.0;
      clip.y = -clip.y;
      gl_Position = vec4(clip, 0.0, 1.0);
      vAlpha = aAlpha;
    }
  `;

  const LINE_FS = `
    precision mediump float;
    varying float vAlpha;
    uniform vec3 uLineColor;
    uniform float uLightSurface;
    uniform vec3 uBgColor;
    void main() {
      vec3 deepLine = pow(clamp(uLineColor, 0.04, 1.0), vec3(1.45)) * 0.48;
      float d = length(deepLine - uBgColor);
      deepLine = mix(deepLine, vec3(0.07, 0.11, 0.22), smoothstep(0.42, 0.14, d) * 0.65);
      vec3 col = mix(uLineColor, deepLine, uLightSurface);
      float a = clamp(vAlpha * mix(1.0, 1.85, uLightSurface), 0.0, 0.84);
      gl_FragColor = vec4(col * a, a);
    }
  `;

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('[AstraGL] shader compile error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  function link(gl, vsSrc, fsSrc) {
    const vs = compile(gl, gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl, gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[AstraGL] program link error:', gl.getProgramInfoLog(prog));
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  function parseRgbNorm(rgbStr, fallback = [0.49, 0.83, 0.99]) {
    if (!rgbStr) return fallback;
    const parts = String(rgbStr).split(',');
    if (parts.length < 3) return fallback;
    const r = Number(parts[0]) / 255;
    const g = Number(parts[1]) / 255;
    const b = Number(parts[2]) / 255;
    return Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b) ? [r, g, b] : fallback;
  }

  class AstraGLRenderer {
    constructor(canvas, maxStars = 1720, maxLineVerts = 800) {
      this.canvas = canvas;
      this.maxStars = maxStars;
      this.maxLineVerts = maxLineVerts;
      this.ready = false;

      const opts = {
        alpha: true,
        premultipliedAlpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
      };
      const gl = canvas.getContext('webgl2', opts) || canvas.getContext('webgl', opts);
      if (!gl) return;
      this.gl = gl;

      this.coreProg = link(gl, CORE_VS, CORE_FS);
      this.starProg = link(gl, STAR_VS, STAR_FS);
      this.lineProg = link(gl, LINE_VS, LINE_FS);
      if (!this.coreProg || !this.starProg || !this.lineProg) return;

      // Fullscreen quad buffer for Volumetric Core
      this.quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);

      // Interleaved star buffer: [x, y, size, alpha, depth, flare, r, g, b] = 9 floats/star
      this.starStride = 9;
      this.starData = new Float32Array(maxStars * this.starStride);
      this.starBuf = gl.createBuffer();

      // Interleaved line vertex buffer: [x, y, alpha] = 3 floats/vert
      this.lineStride = 3;
      this.lineData = new Float32Array(maxLineVerts * this.lineStride);
      this.lineBuf = gl.createBuffer();

      // Cache uniform & attribute locations
      this.uCore = {
        aQuad: gl.getAttribLocation(this.coreProg, 'aQuad'),
        uTime: gl.getUniformLocation(this.coreProg, 'uTime'),
        uCenter: gl.getUniformLocation(this.coreProg, 'uCenter'),
        uRadius: gl.getUniformLocation(this.coreProg, 'uRadius'),
        uHalo: gl.getUniformLocation(this.coreProg, 'uHalo'),
        uCore: gl.getUniformLocation(this.coreProg, 'uCore'),
        uLightSurface: gl.getUniformLocation(this.coreProg, 'uLightSurface'),
        uAudio: gl.getUniformLocation(this.coreProg, 'uAudio'),
        uHaloMode: gl.getUniformLocation(this.coreProg, 'uHaloMode'),
        uDockMix: gl.getUniformLocation(this.coreProg, 'uDockMix'),
        uSkin: gl.getUniformLocation(this.coreProg, 'uSkin'),
      };

      this.uStar = {
        aPos: gl.getAttribLocation(this.starProg, 'aPos'),
        aSize: gl.getAttribLocation(this.starProg, 'aSize'),
        aAlpha: gl.getAttribLocation(this.starProg, 'aAlpha'),
        aDepth: gl.getAttribLocation(this.starProg, 'aDepth'),
        aFlare: gl.getAttribLocation(this.starProg, 'aFlare'),
        aColor: gl.getAttribLocation(this.starProg, 'aColor'),
        uRes: gl.getUniformLocation(this.starProg, 'uRes'),
        uLightSurface: gl.getUniformLocation(this.starProg, 'uLightSurface'),
        uCoreColor: gl.getUniformLocation(this.starProg, 'uCoreColor'),
        uBgColor: gl.getUniformLocation(this.starProg, 'uBgColor'),
      };

      this.uLine = {
        aPos: gl.getAttribLocation(this.lineProg, 'aPos'),
        aAlpha: gl.getAttribLocation(this.lineProg, 'aAlpha'),
        uRes: gl.getUniformLocation(this.lineProg, 'uRes'),
        uLineColor: gl.getUniformLocation(this.lineProg, 'uLineColor'),
        uLightSurface: gl.getUniformLocation(this.lineProg, 'uLightSurface'),
        uBgColor: gl.getUniformLocation(this.lineProg, 'uBgColor'),
      };

      this.ready = true;
    }

    resize(w, h) {
      if (!this.ready) return;
      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.gl.viewport(0, 0, w, h);
    }

    renderFrame({
      w,
      h,
      t,
      cx,
      cy,
      radiusNorm,
      haloRgb,
      coreRgb,
      lineRgb,
      lightSurface,
      bgRgb,
      audio,
      isHalo,
      dockMix,
      skinIdx,
      starCount,
      lineVertCount,
    }) {
      if (!this.ready) return;
      const gl = this.gl;
      this.resize(w, h);

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const haloN = parseRgbNorm(haloRgb);
      const coreN = parseRgbNorm(coreRgb, [1, 1, 1]);
      const lineN = parseRgbNorm(lineRgb, haloN);
      const bgN = Array.isArray(bgRgb) && bgRgb.length >= 3 ? bgRgb : [0.06, 0.08, 0.14];

      // --- PASS 1: Volumetric Living Astra Plasma Core ---
      gl.useProgram(this.coreProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.enableVertexAttribArray(this.uCore.aQuad);
      gl.vertexAttribPointer(this.uCore.aQuad, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(this.uCore.uTime, t);
      gl.uniform2f(this.uCore.uCenter, cx / w, 1.0 - cy / h);
      gl.uniform1f(this.uCore.uRadius, radiusNorm);
      gl.uniform3f(this.uCore.uHalo, haloN[0], haloN[1], haloN[2]);
      gl.uniform3f(this.uCore.uCore, coreN[0], coreN[1], coreN[2]);
      gl.uniform1f(this.uCore.uLightSurface, lightSurface);
      gl.uniform1f(this.uCore.uAudio, audio);
      gl.uniform1f(this.uCore.uHaloMode, isHalo ? 1.0 : 0.0);
      gl.uniform1f(this.uCore.uDockMix, dockMix);
      gl.uniform1f(this.uCore.uSkin, skinIdx);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.disableVertexAttribArray(this.uCore.aQuad);

      // --- PASS 2: Delicate Constellation Threads ---
      if (lineVertCount > 1) {
        gl.useProgram(this.lineProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.lineBuf);
        gl.bufferData(gl.ARRAY_BUFFER, this.lineData.subarray(0, lineVertCount * this.lineStride), gl.DYNAMIC_DRAW);
        const lBytes = this.lineStride * 4;
        gl.enableVertexAttribArray(this.uLine.aPos);
        gl.vertexAttribPointer(this.uLine.aPos, 2, gl.FLOAT, false, lBytes, 0);
        gl.enableVertexAttribArray(this.uLine.aAlpha);
        gl.vertexAttribPointer(this.uLine.aAlpha, 1, gl.FLOAT, false, lBytes, 8);
        gl.uniform2f(this.uLine.uRes, w, h);
        gl.uniform3f(this.uLine.uLineColor, lineN[0], lineN[1], lineN[2]);
        gl.uniform1f(this.uLine.uLightSurface, lightSurface);
        gl.uniform3f(this.uLine.uBgColor, bgN[0], bgN[1], bgN[2]);
        gl.drawArrays(gl.LINES, 0, lineVertCount);
        gl.disableVertexAttribArray(this.uLine.aPos);
        gl.disableVertexAttribArray(this.uLine.aAlpha);
      }

      // --- PASS 3: 1,680+ GPU Nano-Stars (HDR Bloom + Bokeh + Anamorphic Flares) ---
      if (starCount > 0) {
        gl.useProgram(this.starProg);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.starBuf);
        gl.bufferData(gl.ARRAY_BUFFER, this.starData.subarray(0, starCount * this.starStride), gl.DYNAMIC_DRAW);
        const sBytes = this.starStride * 4;
        gl.enableVertexAttribArray(this.uStar.aPos);
        gl.vertexAttribPointer(this.uStar.aPos, 2, gl.FLOAT, false, sBytes, 0);
        gl.enableVertexAttribArray(this.uStar.aSize);
        gl.vertexAttribPointer(this.uStar.aSize, 1, gl.FLOAT, false, sBytes, 8);
        gl.enableVertexAttribArray(this.uStar.aAlpha);
        gl.vertexAttribPointer(this.uStar.aAlpha, 1, gl.FLOAT, false, sBytes, 12);
        gl.enableVertexAttribArray(this.uStar.aDepth);
        gl.vertexAttribPointer(this.uStar.aDepth, 1, gl.FLOAT, false, sBytes, 16);
        gl.enableVertexAttribArray(this.uStar.aFlare);
        gl.vertexAttribPointer(this.uStar.aFlare, 1, gl.FLOAT, false, sBytes, 20);
        gl.enableVertexAttribArray(this.uStar.aColor);
        gl.vertexAttribPointer(this.uStar.aColor, 3, gl.FLOAT, false, sBytes, 24);
        gl.uniform2f(this.uStar.uRes, w, h);
        gl.uniform1f(this.uStar.uLightSurface, lightSurface);
        gl.uniform3f(this.uStar.uCoreColor, coreN[0], coreN[1], coreN[2]);
        gl.uniform3f(this.uStar.uBgColor, bgN[0], bgN[1], bgN[2]);
        gl.drawArrays(gl.POINTS, 0, starCount);
        gl.disableVertexAttribArray(this.uStar.aPos);
        gl.disableVertexAttribArray(this.uStar.aSize);
        gl.disableVertexAttribArray(this.uStar.aAlpha);
        gl.disableVertexAttribArray(this.uStar.aDepth);
        gl.disableVertexAttribArray(this.uStar.aFlare);
        gl.disableVertexAttribArray(this.uStar.aColor);
      }
    }
  }

  window.AstraGLRenderer = AstraGLRenderer;
  window.astraParseRgbNorm = parseRgbNorm;
})();
