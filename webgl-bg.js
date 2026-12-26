/**
 * 93grados.com-inspired WebGL 3D background — CRISP DOT SPHERE WITH
 * SCROLL-DRIVEN ONE-BY-ONE SINGLE-COLOR TRANSITIONS:
 * - Deep warm black (#050505) cosmic backdrop + faint nebula wisp
 * - Sparse crisp 1-2px twinkling starfield
 * - ~5,600 CRISP CIRCULAR DOTS (GL_POINTS) in a turbulent filamentous hollow shell
 * - Renders ONE unified color at a time (rich depth from shadow -> primary -> bright crest!)
 *   and smoothly shifts ONE BY ONE as you scroll down (red -> pink -> green -> cyan -> violet -> amber)
 * - Exact 93grados.com ~500-700ms damped cursor sway (roll + parallax opposite cursor)
 * - Scroll opens shell upward & disperses dots outward across space
 * - Curved sweeping vortex during 4-card zoom-forward portal transitions
 */
export function initWebGLBackground() {
  const canvas = document.getElementById("webgl-bg");
  if (!canvas) {
    return { setState: () => {}, triggerVortex: () => {}, setColor: () => {}, setRoutePalette: () => {} };
  }

  const gl = canvas.getContext("webgl", {
    antialias: true,
    alpha: false,
    powerPreference: "high-performance"
  });

  if (!gl) return initFallback2D(canvas);

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("WebGL shader error:", gl.getShaderInfoLog(s));
      gl.deleteShader(s);
      return null;
    }
    return s;
  }

  function makeProgram(vsSrc, fsSrc) {
    const vs = compile(gl.VERTEX_SHADER, vsSrc);
    const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn("WebGL link error:", gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  const bgVS = `
    attribute vec2 aQuad;
    varying vec2 vUv;
    void main() {
      vUv = aQuad * 0.5 + 0.5;
      gl_Position = vec4(aQuad, 0.99, 1.0);
    }
  `;
  const bgFS = `
    precision mediump float;
    varying vec2 vUv;
    uniform float uAspect;
    uniform float uContactGlow;
    uniform vec2 uMouse;
    void main() {
      // Pure black (#000000) matching 93grados.com!
      vec3 col = vec3(0.0, 0.0, 0.0);
      float vert = smoothstep(0.75, 0.0, vUv.y);
      col += vec3(0.45, 0.04, 0.08) * vert * uContactGlow * 0.48;
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  const starVS = `
    attribute vec3 aPos;
    attribute float aSeed;
    attribute float aSize;
    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uMouse;
    uniform float uWarp;
    uniform float uDpr;
    varying float vAlpha;
    void main() {
      vec3 p = aPos;
      p.x -= uMouse.x * (0.14 + aSeed * 0.1);
      p.y -= uMouse.y * (0.1 + aSeed * 0.08);
      float roll = -uMouse.y * 0.14;
      float rc = cos(roll), rs = sin(roll);
      p.xy = mat2(rc, -rs, rs, rc) * p.xy;

      float z = mod(p.z + uWarp * 2.2 + 2.5, 5.0) - 2.5;
      float zDist = max(0.7, 3.1 - z);
      vec2 screen = vec2(p.x / uAspect, p.y) * (1.45 / zDist);
      gl_Position = vec4(screen, 0.85, 1.0);
      float tw = 0.55 + 0.45 * sin(uTime * (0.9 + aSeed * 1.9) + aSeed * 43.0);
      gl_PointSize = clamp(aSize * uDpr * (1.6 / zDist), 1.0, 3.6);
      vAlpha = tw * (0.24 + 0.56 * aSeed);
    }
  `;
  const starFS = `
    precision mediump float;
    varying float vAlpha;
    void main() {
      vec2 uv = gl_PointCoord - 0.5;
      float d = length(uv);
      if (d > 0.5) discard;
      float c = smoothstep(0.5, 0.18, d);
      gl_FragColor = vec4(vec3(0.94, 0.89, 0.82), c * vAlpha);
    }
  `;

  // Unified SINGLE-HUE dot sphere shader (smoothly transitions color one-by-one!)
  const dotVS = `
    attribute vec3 aBasePos;
    attribute float aSeed;
    attribute float aSize;

    uniform float uTime;
    uniform float uAspect;
    uniform vec2 uMouse;
    uniform float uDisperse;
    uniform float uVortex;
    uniform vec2 uVortexFrom;
    uniform float uZoom;
    uniform float uScale;
    uniform float uDim;
    uniform float uDpr;

    varying float vCrest;
    varying float vAlpha;

    vec3 curlOffset(vec3 p, float t) {
      float f = 2.45;
      float wx = sin(p.y * f + t * 0.72) * cos(p.z * f - t * 0.58)
               + 0.45 * sin(p.z * 5.2 - t * 1.05 + p.x * 2.1);
      float wy = sin(p.z * f + t * 0.64) * cos(p.x * f + t * 0.52)
               + 0.45 * sin(p.x * 5.0 + t * 0.92 - p.y * 2.3);
      float wz = sin(p.x * f - t * 0.68) * cos(p.y * f - t * 0.48)
               + 0.45 * sin(p.y * 4.8 + t * 0.85 + p.z * 2.0);
      return vec3(wx, wy, wz);
    }

    vec3 rotY(vec3 v, float a) {
      float c = cos(a), s = sin(a);
      return vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
    }
    vec3 rotX(vec3 v, float a) {
      float c = cos(a), s = sin(a);
      return vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
    }

    void main() {
      float t = uTime * 0.52;

      vec3 c1 = curlOffset(aBasePos, t);
      float ridge = sin(aBasePos.x * 4.5 + c1.x * 1.9 + t * 0.35)
                  * cos(aBasePos.y * 4.2 + c1.y * 1.8 - t * 0.28);
      float shellR = 0.96 + ridge * 0.26 + (aSeed - 0.5) * 0.12;
      vec3 p = aBasePos * shellR + c1 * 0.18;

      float angY = t * 0.3 + uMouse.x * 0.85;
      float angX = sin(t * 0.18) * 0.22 - uMouse.y * 0.62;
      p = rotY(p, angY);
      p = rotX(p, angX);

      // Strong 93grados camera roll & lateral sway
      float roll = -uMouse.y * 0.24;
      float rc = cos(roll), rs = sin(roll);
      p.xy = mat2(rc, -rs, rs, rc) * p.xy;
      p.x -= uMouse.x * 0.28;
      p.y -= uMouse.y * 0.14;

      float disp = smoothstep(0.0, 1.0, uDisperse);
      vec3 radialOut = normalize(vec3(p.x * 1.25, max(-0.28, p.y + 0.32), p.z));
      vec3 swarmPos = p + radialOut * (1.42 + aSeed * 1.85);
      swarmPos.x += sin(t * 0.72 + aSeed * 18.0) * 0.42 * disp;
      swarmPos.y += cos(t * 0.62 + aSeed * 15.0) * 0.3 * disp;
      p = mix(p, swarmPos, disp);

      float vx = sin(uVortex * 3.14159);
      if (vx > 0.001) {
        float delay = aSeed * 0.52;
        float local = clamp((uVortex - delay * 0.32) / 0.72, 0.0, 1.0);
        float arc = sin(local * 3.14159);
        vec2 origin = uVortexFrom * 2.25;
        float spiral = local * 5.6 + aSeed * 6.2831;
        vec3 funnel = vec3(
          origin.x * (1.0 - local) + cos(spiral) * (0.28 + 0.78 * arc),
          origin.y * (1.0 - local) + sin(spiral) * (0.28 + 0.78 * arc),
          (local - 0.5) * 1.95
        );
        p = mix(p, funnel, arc * 0.9);
      }

      p *= uScale;

      float camZ = 3.05 - uZoom * 1.55 - disp * 0.3;
      float zDist = max(0.3, camZ - p.z);
      vec2 screen = vec2(p.x / uAspect, p.y) * (1.62 / zDist);

      // Direct cursor-touch repulsion & swirl right where cursor touches the sphere!
      vec2 toDot = vec2((screen.x - uMouse.x) * uAspect, screen.y - uMouse.y);
      float mDist = length(toDot);
      float push = smoothstep(0.68, 0.0, mDist);
      vec2 pushDir = mDist > 0.0001 ? normalize(toDot) : vec2(0.0);
      vec2 swirlDir = vec2(-pushDir.y, pushDir.x);
      screen += vec2((pushDir.x * 0.24 + swirlDir.x * 0.14) / uAspect, pushDir.y * 0.24 + swirlDir.y * 0.14) * push * push;

      gl_Position = vec4(screen, clamp(p.z * 0.18, -0.95, 0.95), 1.0);

      float depthSide = smoothstep(-1.15, 1.0, p.z);
      float basePt = aSize * (1.0 + depthSide * 0.85 + disp * 0.25 + uZoom * 0.72);
      gl_PointSize = clamp(basePt * uDpr * (2.5 / zDist), 1.3, 8.6 * uDpr);

      float centerHole = smoothstep(0.18, 0.86, length(p.xy));
      float crest = clamp(0.35 + ridge * 1.65 + (1.0 - centerHole) * -0.15, 0.0, 1.0);

      vCrest = crest;
      float baseOp = mix(0.28 + 0.72 * depthSide, 0.32 + 0.52 * depthSide, disp);
      float hollowMask = mix(mix(0.42, 1.0, centerHole), 1.0, max(disp, depthSide));
      vAlpha = baseOp * hollowMask * (0.58 + 0.48 * crest) * uDim;
    }
  `;

  const dotFS = `
    precision mediump float;
    uniform vec3 uColor;
    varying float vCrest;
    varying float vAlpha;

    void main() {
      vec2 uv = gl_PointCoord - vec2(0.5);
      float d = length(uv);
      if (d > 0.5) discard;
      float disc = 1.0 - smoothstep(0.32, 0.5, d);
      // Single cohesive hue with deep shadow valleys & warm bright ridge crests
      vec3 shadowCol = uColor * 0.36;
      vec3 brightCol = min(vec3(1.0), uColor * 1.28 + vec3(0.16, 0.12, 0.08));
      vec3 finalCol = mix(shadowCol, uColor, smoothstep(0.08, 0.58, vCrest));
      finalCol = mix(finalCol, brightCol, smoothstep(0.62, 1.0, vCrest));
      gl_FragColor = vec4(finalCol, vAlpha * disc);
    }
  `;

  const bgProg = makeProgram(bgVS, bgFS);
  const starProg = makeProgram(starVS, starFS);
  const dotProg = makeProgram(dotVS, dotFS);
  if (!bgProg || !starProg || !dotProg) return initFallback2D(canvas);

  const quadBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const STAR_COUNT = 380;
  const stPos = new Float32Array(STAR_COUNT * 3);
  const stSeed = new Float32Array(STAR_COUNT);
  const stSize = new Float32Array(STAR_COUNT);
  for (let i = 0; i < STAR_COUNT; i++) {
    stPos[i * 3] = (Math.random() - 0.5) * 7.2;
    stPos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
    stPos[i * 3 + 2] = (Math.random() - 0.5) * 4.8;
    stSeed[i] = Math.random();
    stSize[i] = 1.1 + Math.pow(Math.random(), 3) * 2.5;
  }
  const stPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, stPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, stPos, gl.STATIC_DRAW);
  const stSeedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, stSeedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, stSeed, gl.STATIC_DRAW);
  const stSizeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, stSizeBuf);
  gl.bufferData(gl.ARRAY_BUFFER, stSize, gl.STATIC_DRAW);

  const DOT_COUNT = 5600;
  const dPos = new Float32Array(DOT_COUNT * 3);
  const dSeed = new Float32Array(DOT_COUNT);
  const dSize = new Float32Array(DOT_COUNT);

  for (let i = 0; i < DOT_COUNT; i++) {
    const u = (i + 0.5) / DOT_COUNT;
    const phi = Math.acos(1 - 2 * u) + (Math.random() - 0.5) * 0.08;
    const theta = Math.PI * (1 + Math.sqrt(5)) * i + Math.sin(phi * 3.0) * 0.52;
    dPos[i * 3] = Math.sin(phi) * Math.cos(theta);
    dPos[i * 3 + 1] = Math.cos(phi);
    dPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta);
    dSeed[i] = Math.random();
    dSize[i] = 1.65 + Math.pow(Math.random(), 2.2) * 3.1;
  }

  const dPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dPos, gl.STATIC_DRAW);
  const dSeedBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dSeedBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dSeed, gl.STATIC_DRAW);
  const dSizeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, dSizeBuf);
  gl.bufferData(gl.ARRAY_BUFFER, dSize, gl.STATIC_DRAW);

  const bgLoc = {
    aQuad: gl.getAttribLocation(bgProg, "aQuad"),
    uAspect: gl.getUniformLocation(bgProg, "uAspect"),
    uContactGlow: gl.getUniformLocation(bgProg, "uContactGlow"),
    uMouse: gl.getUniformLocation(bgProg, "uMouse")
  };
  const stLoc = {
    aPos: gl.getAttribLocation(starProg, "aPos"),
    aSeed: gl.getAttribLocation(starProg, "aSeed"),
    aSize: gl.getAttribLocation(starProg, "aSize"),
    uTime: gl.getUniformLocation(starProg, "uTime"),
    uAspect: gl.getUniformLocation(starProg, "uAspect"),
    uMouse: gl.getUniformLocation(starProg, "uMouse"),
    uWarp: gl.getUniformLocation(starProg, "uWarp"),
    uDpr: gl.getUniformLocation(starProg, "uDpr")
  };
  const dLoc = {
    aBasePos: gl.getAttribLocation(dotProg, "aBasePos"),
    aSeed: gl.getAttribLocation(dotProg, "aSeed"),
    aSize: gl.getAttribLocation(dotProg, "aSize"),
    uTime: gl.getUniformLocation(dotProg, "uTime"),
    uAspect: gl.getUniformLocation(dotProg, "uAspect"),
    uMouse: gl.getUniformLocation(dotProg, "uMouse"),
    uDisperse: gl.getUniformLocation(dotProg, "uDisperse"),
    uVortex: gl.getUniformLocation(dotProg, "uVortex"),
    uVortexFrom: gl.getUniformLocation(dotProg, "uVortexFrom"),
    uZoom: gl.getUniformLocation(dotProg, "uZoom"),
    uScale: gl.getUniformLocation(dotProg, "uScale"),
    uDim: gl.getUniformLocation(dotProg, "uDim"),
    uDpr: gl.getUniformLocation(dotProg, "uDpr"),
    uColor: gl.getUniformLocation(dotProg, "uColor")
  };

  let width = 1, height = 1, dpr = 1;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  resize();
  window.addEventListener("resize", resize);

  const VORTEX_DIRS = {
    home: [0, 0],
    about: [1.0, 1.0],
    work: [0.0, -1.0],
    skills: [-1.0, 1.0],
    contact: [-1.0, -1.0]
  };

  const ROUTE_COLORS = {
    home: [224, 0, 27],     // crimson red
    about: [232, 38, 122],  // hot pink / magenta
    work: [34, 197, 94],    // emerald green
    skills: [139, 92, 246], // royal violet
    contact: [211, 41, 65]  // deep crimson
  };

  function normRgb(arr) {
    return [arr[0] / 255, arr[1] / 255, arr[2] / 255];
  }

  const st = {
    disperse: 0, targetDisperse: 0,
    scale: 1.14, targetScale: 1.14,
    dim: 1.0, targetDim: 1.0,
    zoom: 0, targetZoom: 0,
    contactGlow: 0, targetContactGlow: 0,
    warp: 0,
    vortex: 0, vortexActive: false, vortexStart: 0,
    vortexFrom: [0, 0],
    mx: 0, my: 0, tmx: 0, tmy: 0,
    col: normRgb(ROUTE_COLORS.home),
    tCol: normRgb(ROUTE_COLORS.home)
  };

  window.addEventListener("pointermove", (e) => {
    st.tmx = (e.clientX / window.innerWidth - 0.5) * 2;
    st.tmy = -(e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => {
    st.tmx = 0;
    st.tmy = 0;
  });

  let last = performance.now();
  function render(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = reducedMotion ? 0 : now * 0.001;
    const e = 1 - Math.exp(-4.5 * dt);
    const colEase = 1 - Math.exp(-3.8 * dt);
    const swayEase = 1 - Math.exp(-3.4 * dt);

    st.disperse += (st.targetDisperse - st.disperse) * (1 - Math.exp(-5.0 * dt));
    st.scale += (st.targetScale - st.scale) * e;
    st.dim += (st.targetDim - st.dim) * e;
    st.zoom += (st.targetZoom - st.zoom) * (1 - Math.exp(-6.5 * dt));
    st.contactGlow += (st.targetContactGlow - st.contactGlow) * e;
    st.mx += (st.tmx - st.mx) * swayEase;
    st.my += (st.tmy - st.my) * swayEase;
    st.warp += (st.zoom * 0.48 + st.disperse * 0.06) * dt;
    for (let i = 0; i < 3; i++) {
      st.col[i] += (st.tCol[i] - st.col[i]) * colEase;
    }

    if (st.vortexActive) {
      const elapsed = (now - st.vortexStart) / 760;
      if (elapsed >= 1) {
        st.vortexActive = false;
        st.vortex = 0;
      } else {
        st.vortex = elapsed;
      }
    }

    const aspect = width / Math.max(1, height);

    gl.disable(gl.BLEND);
    gl.useProgram(bgProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.enableVertexAttribArray(bgLoc.aQuad);
    gl.vertexAttribPointer(bgLoc.aQuad, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(bgLoc.uAspect, aspect);
    gl.uniform1f(bgLoc.uContactGlow, st.contactGlow);
    gl.uniform2f(bgLoc.uMouse, st.mx, st.my);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    gl.useProgram(starProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, stPosBuf);
    gl.enableVertexAttribArray(stLoc.aPos);
    gl.vertexAttribPointer(stLoc.aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, stSeedBuf);
    gl.enableVertexAttribArray(stLoc.aSeed);
    gl.vertexAttribPointer(stLoc.aSeed, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, stSizeBuf);
    gl.enableVertexAttribArray(stLoc.aSize);
    gl.vertexAttribPointer(stLoc.aSize, 1, gl.FLOAT, false, 0, 0);
    gl.uniform1f(stLoc.uTime, t);
    gl.uniform1f(stLoc.uAspect, aspect);
    gl.uniform2f(stLoc.uMouse, st.mx, st.my);
    gl.uniform1f(stLoc.uWarp, st.warp);
    gl.uniform1f(stLoc.uDpr, dpr);
    gl.drawArrays(gl.POINTS, 0, STAR_COUNT);

    gl.useProgram(dotProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, dPosBuf);
    gl.enableVertexAttribArray(dLoc.aBasePos);
    gl.vertexAttribPointer(dLoc.aBasePos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, dSeedBuf);
    gl.enableVertexAttribArray(dLoc.aSeed);
    gl.vertexAttribPointer(dLoc.aSeed, 1, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, dSizeBuf);
    gl.enableVertexAttribArray(dLoc.aSize);
    gl.vertexAttribPointer(dLoc.aSize, 1, gl.FLOAT, false, 0, 0);

    gl.uniform1f(dLoc.uTime, t);
    gl.uniform1f(dLoc.uAspect, aspect);
    gl.uniform2f(dLoc.uMouse, st.mx, st.my);
    gl.uniform1f(dLoc.uDisperse, st.disperse);
    gl.uniform1f(dLoc.uVortex, st.vortex);
    gl.uniform2f(dLoc.uVortexFrom, st.vortexFrom[0], st.vortexFrom[1]);
    gl.uniform1f(dLoc.uZoom, st.zoom);
    gl.uniform1f(dLoc.uScale, st.scale);
    gl.uniform1f(dLoc.uDim, st.dim);
    gl.uniform1f(dLoc.uDpr, dpr);
    gl.uniform3f(dLoc.uColor, st.col[0], st.col[1], st.col[2]);
    gl.drawArrays(gl.POINTS, 0, DOT_COUNT);

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);

  return {
    setState({ disperse, scale, dim, zoom }) {
      if (typeof disperse === "number") st.targetDisperse = disperse;
      if (typeof scale === "number") st.targetScale = scale;
      if (typeof dim === "number") st.targetDim = dim;
      if (typeof zoom === "number") st.targetZoom = zoom;
    },
    setColor(rgb) {
      if (Array.isArray(rgb) && rgb.length === 3) {
        st.tCol = normRgb(rgb);
      }
    },
    setRoutePalette(route) {
      st.targetContactGlow = route === "contact" ? 1.0 : 0.0;
      const c = ROUTE_COLORS[route] || ROUTE_COLORS.home;
      st.tCol = normRgb(c);
    },
    triggerVortex(route) {
      st.vortexFrom = [...(VORTEX_DIRS[route] || [0, 0])];
      st.vortexStart = performance.now();
      st.vortexActive = true;
      st.vortex = 0;
    }
  };
}

function initFallback2D(canvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { setState: () => {}, triggerVortex: () => {}, setColor: () => {}, setRoutePalette: () => {} };
  let w = 0, h = 0;
  function resize() { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; }
  resize();
  window.addEventListener("resize", resize);
  let col = "#e0001b";
  const pts = Array.from({ length: 850 }, (_, i) => ({
    a: (i / 850) * Math.PI * 2 * 13,
    b: Math.acos(1 - 2 * (i + 0.5) / 850)
  }));
  function tick(now) {
    const t = now * 0.0005;
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = col;
    for (const p of pts) {
      const r = 185 + Math.sin(p.b * 4 + t) * 28;
      ctx.beginPath();
      ctx.arc(w * 0.5 + Math.sin(p.b) * Math.cos(p.a + t) * r, h * 0.5 + Math.cos(p.b) * r, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
  return {
    setState: () => {},
    triggerVortex: () => {},
    setColor: (rgb) => { if (rgb) col = `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`; },
    setRoutePalette: () => {}
  };
}
