(function () {
  const vertex = `
    attribute vec2 corner;
    uniform vec2 size;
    uniform vec4 cube;
    varying vec2 point;

    void main() {
      point = corner * 1.74;
      vec2 pixel = cube.xy + point * cube.z;
      gl_Position = vec4((pixel / size * 2.0 - 1.0) * vec2(1.0, -1.0), 0.0, 1.0);
    }
  `;

  const fragment = `
    precision highp float;
    varying vec2 point;
    uniform vec4 cube;
    uniform mat3 rotation;
    uniform sampler2D title;
    uniform vec4 bounds;
    uniform float ink;
    uniform float dark;
    const vec3 blue = vec3(0.012, 0.188, 0.937);

    float square(float x) { return x * x; }

    vec3 surface(vec3 origin, vec3 ray, out float distanceAlongRay) {
      distanceAlongRay = 0.0;
      for (int i = 0; i < 12; i++) {
        vec3 pos = origin + ray * distanceAlongRay;
        vec3 offset = pos - clamp(pos, -0.868, 0.868);
        float len = length(offset);
        if (len < 0.13225) return offset / max(len, 0.0001);
        float approach = -dot(offset, ray);
        if (approach <= 0.0) break;
        distanceAlongRay += (len - 0.132) * len / approach;
        if (distanceAlongRay > 4.0) break;
      }
      discard;
      return vec3(0.0);
    }

    float bevel(vec3 normal, float scale) {
      vec3 n = abs(normal);
      return smoothstep(0.0, 1.0, (1.0 - max(n.x, max(n.y, n.z))) * scale);
    }

    void main() {
      vec3 p = rotation * vec3(point, 0.0);
      vec3 ray = rotation[2];
      float entry, exitDepth;
      vec3 front = surface(p - ray * 2.0, ray, entry);
      vec3 back = surface(p + ray * 2.0, -ray, exitDepth);
      float thickness = max(0.0, 4.0 - entry - exitDepth);
      vec3 u = front * rotation;
      vec3 v = back * rotation;
      float e = bevel(front, 18.0);
      float g = bevel(back, 15.0);
      vec2 bend = 0.033 * thickness * (u.xy - v.xy) - point * 0.048 + u.xy * 0.081 * e;
      vec2 uv = (cube.xy + (point + bend) * cube.z - bounds.xy) / bounds.zw;
      vec3 bg = mix(mix(vec3(1.0), vec3(0.059), dark), texture2D(title, uv).rgb, ink);
      float light = clamp(0.49 - u.y * 0.4 - u.x * 0.28 - v.y * 0.12, 0.0, 1.0);
      float density = 0.45 + 0.15 * thickness + 0.064 * point.y + 0.21 * (0.5 - light);
      vec3 color = bg * (1.0 - vec3(0.97, 0.81, 0.055) * density) + blue * 0.055;
      float sheen = 0.085 * light + 0.065 * exp(-square((point.y + 0.4 * point.x + 0.8) * 3.0))
                  + 0.09 * exp(-square((point.y - 0.45 * point.x - 1.0) * 5.0));
      color = mix(color, blue * (0.34 + 0.55 * density) + bg * 0.14, dark);
      color = mix(color, vec3(1.0), sheen * (1.0 - 0.45 * dark));
      float grazing = max(0.0, 1.0 + u.z);
      float rim = 0.82 * g + 0.66 * e + 0.65 * pow(grazing, 3.0);
      color = mix(color, blue, min(rim, 1.0));
      float streak = exp(-square((dot(u, vec3(0.6, 0.55, 0.58)) + 0.8) * 18.0));
      float shine = e * (0.18 + 0.75 * streak + 0.67 * exp(-square((u.z + 0.48) * 14.0)))
                  + 0.45 * g * exp(-square((v.z - 0.67) * 18.0)) + 0.93 * pow(grazing, 5.0);
      gl_FragColor = vec4(mix(color, vec3(1.0), min(shine, 1.0)), cube.w);
    }
  `;

  function glass(canvas, title) {
    const gl = canvas.getContext("webgl", { antialias: false, depth: false, premultipliedAlpha: false });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    const uniform = name => gl.getUniformLocation(program, name);
    const size = uniform("size");
    const cube = uniform("cube");
    const rotation = uniform("rotation");
    const ink = uniform("ink");
    const dark = uniform("dark");
    const bounds = uniform("bounds");
    const corner = gl.getAttribLocation(program, "corner");
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const label = document.createElement("canvas");
    const ctx = label.getContext("2d");
    if (!ctx) return null;

    let w, h, top;

    return {
      resize(width, height) {
        const lite = document.documentElement.classList.contains("lite");
        const scale = Math.min(Math.max(lite ? 1 : 1.35, devicePixelRatio), lite ? 1.4 : 2, Math.sqrt((lite ? 1200000 : 2100000) / (width * height)));
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(size, width, height);
        const css = getComputedStyle(title);
        const line = parseFloat(css.lineHeight);
        w = title.offsetWidth + 32;
        h = title.offsetHeight + 32;
        top = title.offsetTop - 16;
        label.width = Math.ceil(w * scale);
        label.height = Math.ceil(h * scale);
        ctx.scale(scale, scale);
        const escuro = document.documentElement.dataset.tema === "escuro";
        gl.uniform1f(dark, escuro ? 1 : 0);
        ctx.fillStyle = escuro ? "#0f0f0f" : "#fff";
        ctx.fillRect(0, 0, w + 1, h + 1);
        ctx.fillStyle = css.getPropertyValue("--ink").trim() || css.color;
        ctx.font = css.fontWeight + " " + css.fontSize + " " + css.fontFamily;
        ctx.letterSpacing = css.letterSpacing;
        ctx.textAlign = "center";
        const metrics = ctx.measureText("H");
        const baseline = (metrics.fontBoundingBoxAscent - metrics.fontBoundingBoxDescent) / 2;
        const lines = title.textContent.trim().split(/\s+/);
        lines.forEach((word, i) => {
          ctx.fillText(word, w / 2, 16 + line * (i + 0.5) + (baseline || metrics.actualBoundingBoxAscent / 2));
        });
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, label);
      },
      start(width, height, fade, visibility) {
        gl.clear(gl.COLOR_BUFFER_BIT);
        const zoom = 1 + fade * 0.42;
        gl.uniform4f(bounds, (width - w * zoom) / 2, height / 2 + (top - height / 2) * zoom, w * zoom, h * zoom);
        gl.uniform1f(ink, visibility * (1 - fade));
      },
      draw(i, x, y, r, matrix, opacity) {
        if (!opacity) return;
        gl.uniformMatrix3fv(rotation, false, matrix);
        gl.uniform4f(cube, x, y, r, opacity);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    };
  }

  const cubes = [
    [0, 455, 107, 43, 0.45, -0.54, 0.24, 0.69],
    [2, 1073, 242, 73, 0.69, -0.59, -0.29, 0.88],
    [3, 203, 305, 89, -0.64, 0.57, 0.24, 0.89],
    [4, 366, 542, 50, 0.38, -0.64, -0.13, 0.82],
    [1, 904, 477, 86, -0.56, 0.53, 0.32, 0.97]
  ];
  const portrait = [[0.32, 0.2, 29], [0.72, 0.79, 44], [0.82, 0.31, 32], [0.15, 0.51, 26], [0.21, 0.73, 23]];

  function fallback(layer) {
    const boxes = [];
    for (const [i] of cubes) {
      const box = document.createElement("div");
      for (let face = 0; face < 6; face++) box.append(document.createElement("div"));
      layer.append(box);
      boxes[i] = box;
    }
    return {
      draw(i, x, y, r, matrix, opacity) {
        const box = boxes[i];
        box.style.opacity = opacity;
        if (!opacity) return;
        box.style.transform = `translate(${x - 50}px,${y - 50}px) scale(${r / 50})`;
        for (let axis = 0; axis < 3; axis++) {
          const u = (axis + 1) % 3, v = (axis + 2) % 3;
          const dx = matrix[axis] * 50, dy = matrix[axis + 3] * 50;
          const plane = `matrix(${matrix[u]},${matrix[u + 3]},${matrix[v]},${matrix[v + 3]},`;
          box.children[axis * 2].style.transform = plane + `${dx},${dy})`;
          box.children[axis * 2 + 1].style.transform = plane + `${-dx},${-dy})`;
        }
      }
    };
  }

  window.initCubes = function (layer, title, smooth) {
    const canvas = document.createElement("canvas");
    const matrix = new Float32Array(9);
    const intervalo = 1000 / (document.documentElement.classList.contains("lite") ? 30 : 60);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let renderer;
    try { renderer = glass(canvas, title); } catch {}
    if (renderer) layer.append(canvas);
    else renderer = fallback(layer);
    let width, height, progress = 0, fade = 0, frame = 0, last = 0, time = 0;
    let visibility = motion.matches ? 1 : 0;

    function request() {
      if (!frame && progress < 0.85 && !document.hidden) frame = requestAnimationFrame(paint);
    }

    function resize() {
      width = layer.clientWidth;
      height = layer.clientHeight;
      if (width && height) renderer.resize?.(width, height);
      request();
    }

    function paint(now) {
      frame = 0;
      if (progress >= 0.85 || document.hidden || !width || !height) return;
      if (!motion.matches) {
        request();
        if (now - last < intervalo - 1) return;
        time += Math.min(50, now - last) / 1000;
        last = now;
      }
      const narrow = width <= 800 && height > width;
      const unit = narrow ? Math.min(width / 390, height / 760) : Math.min(width / 1280, height / 680, 1.45);
      const move = smooth(progress, 0.005, 0.25);
      const shift = smooth(progress, 0.50, 0.66);
      const mobile = width <= 800;
      if (visibility < 1) visibility = Number(getComputedStyle(title).opacity);
      renderer.start?.(width, height, fade, visibility);

      for (const [i, px, py, radius, a, b, c, alpha] of cubes) {
        const phase = time * Math.PI / 6 + i * 1.9;
        const d = Math.sin(phase), h = Math.cos(phase);
        const [rx, ry, small] = portrait[i];
        let x = narrow ? rx * width : width / 2 + (px - 640) * Math.min(width / 1280, 1.45);
        let y = narrow ? ry * height : height / 2 + (py - 340) * Math.min(height / 680, 1.45);
        let r = (narrow ? small : radius) * unit;
        const drift = unit * (narrow ? 0.45 : 1);
        x += (19 * d + 9 * Math.sin(2 * phase)) * drift;
        y += (22 * h + 6 * Math.cos(3 * phase)) * drift;
        let opacity = alpha;
        if (i === 1) {
          x += (width / 2 + 11 * d * drift - x) * move;
          y += (height / 2 + (18 * h - 6) * drift - y) * move;
          r += ((narrow ? 72 : 119) * unit - r) * move;
          const target = mobile ? Math.min(width * 0.16, height * 0.105) : Math.min(width * 0.083, height * 0.143, 146);
          x += (mobile ? 0 : width * 0.225) * shift;
          y -= height * (mobile ? (height <= 640 ? 0.27 : 0.225) : 0.10) * shift;
          r += (target - r) * shift;
        } else {
          x += move * (x - width / 2) * 1.35;
          y += move * (y - height * 0.46) * 2.5;
          opacity *= 1 - smooth(move, 0.58, 1);
          r *= 1 + 0.28 * move;
        }
        const tilt = a + 0.24 * h - 0.08 * move;
        const turn = b + 0.25 * d + 0.28 * move + shift * 1.1;
        const roll = c + 0.15 * Math.sin(2 * phase) - 0.26 * move;
        const ca = Math.cos(tilt), cb = Math.cos(turn), cc = Math.cos(roll);
        const sa = Math.sin(tilt), sb = Math.sin(turn), sc = Math.sin(roll);
        matrix.set([
          cc * cb, -sc * ca + cc * sb * sa, cc * sb * ca + sc * sa,
          sc * cb, cc * ca + sc * sb * sa, sc * sb * ca - cc * sa,
          -sb, cb * sa, cb * ca
        ]);
        renderer.draw(i, x, y, r * (1 + 0.05 * d), matrix, opacity);
      }
    }

    if (renderer.start) canvas.addEventListener("webglcontextlost", () => {
      canvas.remove();
      renderer = fallback(layer);
      request();
    }, { once: true });
    document.fonts.ready.then(resize);
    document.addEventListener("i18n:change", resize);
    document.addEventListener("tema:change", resize);
    document.addEventListener("visibilitychange", request);
    motion.addEventListener("change", request);
    addEventListener("resize", resize);
    resize();

    return (p, out) => {
      progress = p;
      fade = out;
      layer.style.opacity = 1 - smooth(p, 0.79, 0.85);
      request();
    };
  };
})();
