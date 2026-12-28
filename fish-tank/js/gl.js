// 小小水族箱：WebGL2 小工具（編譯、網格、貼圖、畫布外緩衝），不管畫什麼
(function (root) {
  'use strict';
  const T = root.Tank = root.Tank || {};
  // 所有網格共用固定的屬性位置：aP 位置、aN 法線、aA/aB 附加資料；iA～iD 每個實例一份
  const LOC = { aP: 0, aN: 1, aA: 2, aB: 3, iA: 4, iB: 5, iC: 6, iD: 7 };
  T.createGL = function (canvas) {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    const G = { gl, hdr };
    G.program = function (vs, fs, name) {
      const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n' + src); gl.compileShader(s); return s; };
      const p = gl.createProgram(), v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs); gl.attachShader(p, v); gl.attachShader(p, f);
      for (const k in LOC) gl.bindAttribLocation(p, LOC[k], k); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader ' + name + '：' + (gl.getShaderInfoLog(v) || '') + (gl.getShaderInfoLog(f) || '') + (gl.getProgramInfoLog(p) || ''));
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), key = a.name.replace('[0]', ''), l = gl.getUniformLocation(p, a.name); if (l) u[key] = { l, t: a.type }; }
      const ub = gl.getUniformBlockIndex(p, 'Frame'); if (ub !== gl.INVALID_INDEX) gl.uniformBlockBinding(p, ub, 0);
      const units = { uCaus: 0, uFlow: 1, uTexA: 2, uTexB: 3, uTexC: 4, uTexD: 5 }; gl.useProgram(p); for (const k in units) if (u[k]) gl.uniform1i(u[k].l, units[k]);
      return { p, u, use() { gl.useProgram(p); return this; }, set(k, v) { const e = u[k]; if (!e) return this; switch (e.t) { case gl.FLOAT: typeof v === 'number' ? gl.uniform1f(e.l, v) : gl.uniform1fv(e.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(e.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(e.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(e.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(e.l, false, v); break; default: gl.uniform1i(e.l, v); } return this; } };
    };
    // attrs / inst：{ aP: [每點幾個數, Float32Array] }
    G.mesh = function (attrs, index, inst, count) {
      const vao = gl.createVertexArray(), bufs = []; gl.bindVertexArray(vao);
      const put = (o, div) => { for (const k in o) { const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, o[k][1] instanceof Float32Array ? o[k][1] : new Float32Array(o[k][1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(LOC[k]); gl.vertexAttribPointer(LOC[k], o[k][0], gl.FLOAT, false, 0, 0); if (div) gl.vertexAttribDivisor(LOC[k], 1); } };
      put(attrs, 0); if (inst) put(inst, 1);
      const ib = gl.createBuffer(); bufs.push(ib); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); const big = index.length && Math.max.apply(null, index.length < 60000 ? index : [70000]) > 65535, ix = big ? new Uint32Array(index) : new Uint16Array(index); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null);
      return { tris: index.length / 3 * (count || 1), draw(n) { gl.bindVertexArray(vao); if (inst || n) gl.drawElementsInstanced(gl.TRIANGLES, index.length, big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0, n || count); else gl.drawElements(gl.TRIANGLES, index.length, big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0); }, free() { bufs.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(vao); } };
    };
    // 每格更新的點（氣泡、飼料、浮粒）
    G.points = function (size, max) {
      const vao = gl.createVertexArray(), b = gl.createBuffer(), data = new Float32Array(size * max); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, size * 4, 0); if (size > 4) { gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, size * 4, 16); } gl.bindVertexArray(null);
      return { data, draw(n, upload) { if (!n) return; gl.bindVertexArray(vao); if (upload !== false) { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * size); } gl.drawArrays(gl.POINTS, 0, n); } };
    };
    G.tex = function (w, h, fmt, filter, wrap) {
      const F = { rgba16f: hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], rgba8: [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE], r16f: [gl.R16F, gl.RED, gl.FLOAT], rg16f: [gl.RG16F, gl.RG, gl.FLOAT] }[fmt], t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, F[0], w, h, 0, F[1], F[2], null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter === 'mip' ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      return { t, w, h, F, free() { gl.deleteTexture(t); }, bind(unit) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); }, upload(d) { gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, F[1], F[2], d); } };
    };
    G.target = function (w, h, fmt, filter, wrap) {
      const tex = G.tex(w, h, fmt, filter, wrap), fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex.t, 0);
      return { tex, w, h, fb, bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); }, free() { tex.free(); gl.deleteFramebuffer(fb); } };
    };
    // 主畫面：多重取樣＋深度，畫完 resolve 到貼圖
    G.scene = function (w, h, samples) {
      const out = G.target(w, h, 'rgba16f'), fb = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), n = Math.min(samples, gl.getInternalformatParameter(gl.RENDERBUFFER, out.tex.F[0], gl.SAMPLES)[0] || 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, out.tex.F[0], w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c);
      gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
      // 有的手機不支援這種格式的多重取樣：退成不反鋸齒，再不行就讓外面顯示說明
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { out.free(); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); if (samples > 0) return G.scene(w, h, 0); throw new Error('畫布緩衝建立失敗'); }
      return { tex: out.tex, w, h, samples: n, bind() { gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(0, 0, w, h); }, resolve() { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out.fb); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }, free() { out.free(); gl.deleteFramebuffer(fb); gl.deleteRenderbuffer(c); gl.deleteRenderbuffer(d); } };
    };
    const tri = gl.createVertexArray(); G.full = () => { gl.bindVertexArray(tri); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const ubo = gl.createBuffer(); G.frame = d => { gl.bindBuffer(gl.UNIFORM_BUFFER, ubo); gl.bufferData(gl.UNIFORM_BUFFER, d, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo); };
    return G;
  };
})(window);
