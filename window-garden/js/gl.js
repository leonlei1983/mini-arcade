// 窗邊一盆：WebGL2 小工具（程式、網格、畫布、矩陣）。不懂遊戲，只管跟顯示卡講話
(function (root) {
  'use strict';
  const G = root.Garden = root.Garden || {};
  G.mat = {
    persp(fy, asp, n, f) { const t = 1 / Math.tan(fy / 2), r = 1 / (n - f); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) * r, -1, 0, 0, 2 * f * n * r, 0]; },
    ortho(s, n, f) { return [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]; },
    look(e, c, u) { const V = G.V, z = V.norm(V.add(e, c, -1)), x = V.norm(V.cross(u, z)), y = V.cross(z, x); return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1]; },
    mul(a, b) { const o = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; },
    app(m, p) { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, (m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]) / w, w]; },
  };
  G.createGL = function (canvas) {
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false }); if (!gl) return null;
    let hdr = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_float_linear');
    const sh = (type, src, name) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(name + '：' + gl.getShaderInfoLog(s)); return s; };
    function prog(name, vs, fs) {
      const p = gl.createProgram(), head = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n'; gl.attachShader(p, sh(gl.VERTEX_SHADER, head + vs, name + '.vs')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, head + fs, name + '.fs')); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(name + '：' + gl.getProgramInfoLog(p));
      const U = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; let unit = 0; gl.useProgram(p);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''), u = U[k] = { l: gl.getUniformLocation(p, a.name), t: a.type }; if (a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_2D_SHADOW) { u.unit = unit++; gl.uniform1i(u.l, u.unit); } }
      function set(k, v) { const u = U[k]; if (!u || v == null) return; switch (u.t) { case gl.FLOAT: v.length ? gl.uniform1fv(u.l, v) : gl.uniform1f(u.l, v); break; case gl.INT: case gl.BOOL: gl.uniform1i(u.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break; default: gl.activeTexture(gl.TEXTURE0 + u.unit); gl.bindTexture(gl.TEXTURE_2D, v.tex || v); gl.bindSampler(u.unit, v.sampler || null); } }
      return { use(o, o2) { gl.useProgram(p); for (const k in o) set(k, o[k]); if (o2) for (const k in o2) set(k, o2[k]); }, set };
    }
    // attrs：[[位置, 每點幾個數, Float32Array], …]；inst：同格式但每個實例一筆（動態）
    function mesh(attrs, index, inst) {
      const vao = gl.createVertexArray(), bufs = {}; gl.bindVertexArray(vao);
      const at = (list, div) => list.forEach(([loc, size, data, stride, off, share]) => { let b = share != null && bufs[share]; if (!b) { b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, div || stride === 'dyn' ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); if (share != null) bufs[share] = b; else bufs['a' + loc] = b; } gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, typeof stride === 'number' ? stride * 4 : 0, (off || 0) * 4); if (div) gl.vertexAttribDivisor(loc, 1); });
      at(attrs, 0); if (inst) at(inst, 1); let n = attrs[0][2].length / attrs[0][1];
      if (index) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW); n = index.length; } gl.bindVertexArray(null);
      return { update(key, data, len) { gl.bindBuffer(gl.ARRAY_BUFFER, bufs[key]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, len || data.length); }, draw(count) { if (count === 0) return; gl.bindVertexArray(vao); if (count != null) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, count); else if (index) gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0); else gl.drawArrays(gl.TRIANGLES, 0, n); } };
    }
    const tri = mesh([[0, 2, new Float32Array([-1, -1, 3, -1, -1, 3])]]);
    // 畫布：kind 'hdr' | 'ldr'；mip＝要不要縮圖層；msaa＝先畫到多重取樣再合併
    function target(w, h, kind, o = {}) {
      const f = kind === 'hdr' && hdr, tex = gl.createTexture(), lv = o.mip ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, lv, f ? gl.RGBA16F : gl.RGBA8, w, h);
      const wrap = o.repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); let ms = null, rbs = [];
      const max = fmt => Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES) || [])), col = f ? gl.RGBA16F : gl.RGBA8, n = o.msaa ? Math.min(o.msaa, max(col), max(gl.DEPTH_COMPONENT24)) : 0;
      if (o.depth) {
        const mk = (fmt, at) => { const r = gl.createRenderbuffer(); rbs.push(r); gl.bindRenderbuffer(gl.RENDERBUFFER, r); if (n) gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, w, h); else gl.renderbufferStorage(gl.RENDERBUFFER, fmt, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r); };
        if (n) { ms = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, ms); mk(col, gl.COLOR_ATTACHMENT0); } mk(gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT);
      }
      // 這台裝置畫不進這種畫布：先拿掉多重取樣，再改用一般色深，都不行才放棄（main.js 會顯示一句話）
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) { if (n) return target(w, h, kind, { ...o, msaa: 0 }); if (f) { hdr = false; return target(w, h, kind, o); } throw new Error('no-webgl'); }
      return { tex, w, h, bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, ms || fb); gl.viewport(0, 0, w, h); }, resolve() { if (ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); } }, mips() { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D); }, free() { gl.deleteTexture(tex); gl.deleteFramebuffer(fb); if (ms) gl.deleteFramebuffer(ms); rbs.forEach(r => gl.deleteRenderbuffer(r)); } };
    }
    function shadowMap(s) {
      const tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, s, s); const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tex, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      const samp = cmp => { const p = gl.createSampler(), m = cmp ? gl.LINEAR : gl.NEAREST; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, m], [gl.TEXTURE_MAG_FILTER, m], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, cmp ? gl.COMPARE_REF_TO_TEXTURE : gl.NONE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.samplerParameteri(p, k, v); return p; };
      return { bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, s, s); }, cmp: { tex, sampler: samp(true) }, raw: { tex, sampler: samp(false) } };
    }
    return { gl, get hdr() { return hdr; }, prog, mesh, tri, target, shadowMap };
  };
})(window);
