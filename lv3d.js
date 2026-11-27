/* LV3D: small calm 3D scenes for lecture slides (Three.js r128, global THREE). */
(function () {
  'use strict';
  var PAL = ['#00664a', '#2f9e6e', '#c9a227', '#4f86a8', '#8e6cc6', '#d07a5a'];
  var EC = { C: '#4a5753', H: '#e6ebe8', O: '#d65a4f', N: '#3d6fd1', S: '#e2b33c', P: '#e58a2f', F: '#57b36a', Cl: '#57b36a',
    Br: '#a0522d', I: '#7d3c98', Na: '#8e6cc6', K: '#8e6cc6', Mg: '#3fa66a', Ca: '#3fa66a', Fe: '#c46a32', Se: '#d9a441' };
  var ER = { H: 0.2, F: 0.28, S: 0.42, P: 0.42, Cl: 0.42, Br: 0.48, I: 0.5, Se: 0.44 };
  function ecol(e) { return EC[e] || '#9aa5a1'; }
  function erad(e) { return ER[e] || (EC[e] || e === 'C' ? 0.3 : 0.4); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function sstep(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  function Ctx(THREE) {
    var C = { T: THREE, geos: [], mats: [] };
    var V = THREE.Vector3, Q = THREE.Quaternion, M4 = THREE.Matrix4, O = new THREE.Object3D();
    var up = new V(0, 1, 0), vd = new V(), qq = new Q(), col = new THREE.Color(), one = new V(1, 1, 1);
    C.g = function (g) { C.geos.push(g); return g; };
    C.m = function (m) { C.mats.push(m); return m; };
    C.phong = function (o) { o = o || {}; o.shininess = o.shininess || 45; o.specular = new THREE.Color(o.spec || 0x3a3f3d); delete o.spec; return C.m(new THREE.MeshPhongMaterial(o)); };
    C.basic = function (o) { return C.m(new THREE.MeshBasicMaterial(o)); };
    // instanced spheres: set(i,x,y,z,radius,hex)
    C.spheres = function (n, mat, seg) {
      var mesh = new THREE.InstancedMesh(C.g(new THREE.SphereGeometry(1, seg ? seg[0] : 16, seg ? seg[1] : 12)), mat || C.phong({ color: 0xffffff }), Math.max(n, 1));
      mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = n;
      mesh.set = function (i, x, y, z, r, hex) { O.position.set(x, y, z); O.quaternion.set(0, 0, 0, 1); O.scale.set(r, r, r); O.updateMatrix(); mesh.setMatrixAt(i, O.matrix); if (hex !== undefined) mesh.setColorAt(i, col.set(hex)); };
      mesh.done = function () { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
      return mesh;
    };
    // instanced cylinders between two points: set(i,ax,ay,az,bx,by,bz,radius,hex)
    C.cyls = function (n, mat, rad) {
      var mesh = new THREE.InstancedMesh(C.g(new THREE.CylinderGeometry(1, 1, 1, rad || 8, 1, false)), mat || C.phong({ color: 0xffffff }), Math.max(n, 1));
      mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.count = n;
      mesh.set = function (i, ax, ay, az, bx, by, bz, r, hex) {
        vd.set(bx - ax, by - ay, bz - az); var L = vd.length() || 1e-6; vd.multiplyScalar(1 / L);
        qq.setFromUnitVectors(up, vd); O.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); O.quaternion.copy(qq); O.scale.set(r, L, r); O.updateMatrix();
        mesh.setMatrixAt(i, O.matrix); if (hex !== undefined) mesh.setColorAt(i, col.set(hex));
      };
      mesh.done = mesh.done || function () { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
      return mesh;
    };
    C.lobeGeo = function (L, w, p) { // teardrop lobe along +y, pinched at the origin
      var pts = [], i, k = 28, mx = 0, f = function (u) { return Math.pow(u, 1.15) * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.6))); };
      for (i = 0; i <= k; i++) mx = Math.max(mx, f(i / k + 0.0001));
      for (i = 0; i <= k; i++) { var u = i / k; pts.push(new THREE.Vector2(w * f(u) / mx + 0.0001, L * u)); }
      return C.g(new THREE.LatheGeometry(pts, 28));
    };
    C.line = function (arr, hex, op) {
      var g = C.g(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)));
      return new THREE.LineSegments(g, C.m(new THREE.LineBasicMaterial({ color: hex, transparent: true, opacity: op })));
    };
    C.boxEdges = function (sx, sy, sz, hex, op) {
      var x = sx / 2, y = sy / 2, z = sz / 2, a = [], c = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]],
        e = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7];
      for (var i = 0; i < e.length; i++) a.push(c[e[i]][0], c[e[i]][1], c[e[i]][2]);
      return C.line(a, hex, op);
    };
    return C;
  }

  /* ---------- 1. molecule ---------- */
  function buildMol(C, m) {
    var THREE = C.T, el = m.el, xyz = m.xyz, b = m.b || [], n = el.length, i, j, k, g = new THREE.Group(), nb = [], nc = 0, R = 0;
    for (i = 0; i < n; i++) nb.push([]);
    for (i = 0; i < b.length; i += 3) { nb[b[i]].push([b[i + 1], b[i + 2]]); nb[b[i + 1]].push([b[i], b[i + 2]]); nc += (b[i + 2] === 2 ? 2 : b[i + 2] === 3 ? 3 : b[i + 2] === 4 ? 3 : 1) * 2; }
    var at = C.spheres(n, null, [20, 14]);
    for (i = 0; i < n; i++) { at.set(i, xyz[3 * i], xyz[3 * i + 1], xyz[3 * i + 2], erad(el[i]), ecol(el[i])); R = Math.max(R, Math.hypot(xyz[3 * i], xyz[3 * i + 1], xyz[3 * i + 2]) + erad(el[i])); }
    at.done(); g.add(at);
    var cy = C.cyls(nc), ci = 0, P = function (a) { return [xyz[3 * a], xyz[3 * a + 1], xyz[3 * a + 2]]; };
    function half(a, c, o, r, f0, f1) { // bond a-c split in two colour halves, offset o (vec), span f0..f1
      var A = P(a), B = P(c), s = [], t = [], q;
      for (q = 0; q < 3; q++) { s.push(A[q] + (B[q] - A[q]) * f0 + o[q]); t.push(A[q] + (B[q] - A[q]) * f1 + o[q]); }
      var mid = [(s[0] + t[0]) / 2, (s[1] + t[1]) / 2, (s[2] + t[2]) / 2];
      cy.set(ci++, s[0], s[1], s[2], mid[0], mid[1], mid[2], r, ecol(el[a])); cy.set(ci++, mid[0], mid[1], mid[2], t[0], t[1], t[2], r, ecol(el[c]));
    }
    for (k = 0; k < b.length; k += 3) {
      i = b[k]; j = b[k + 1]; var ord = b[k + 2], A = P(i), B = P(j), d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], L = Math.hypot(d[0], d[1], d[2]) || 1, q;
      d = [d[0] / L, d[1] / L, d[2] / L];
      var ref = null, cands = nb[i].filter(function (e) { return e[0] !== j; }).map(function (e) { return [i, e]; }).concat(nb[j].filter(function (e) { return e[0] !== i; }).map(function (e) { return [j, e]; }));
      if (ord === 4) { var ar = cands.filter(function (e) { return e[1][1] === 4; }); if (ar.length) cands = ar; }
      if (cands.length) { var cc = cands[0], base = P(cc[0]), nn = P(cc[1][0]); ref = [nn[0] - base[0], nn[1] - base[1], nn[2] - base[2]]; }
      if (!ref || Math.abs(ref[0] * d[0] + ref[1] * d[1] + ref[2] * d[2]) > 0.98 * Math.hypot(ref[0], ref[1], ref[2])) ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      var dot = ref[0] * d[0] + ref[1] * d[1] + ref[2] * d[2], pp = [ref[0] - d[0] * dot, ref[1] - d[1] * dot, ref[2] - d[2] * dot], pl = Math.hypot(pp[0], pp[1], pp[2]) || 1;
      pp = [pp[0] / pl, pp[1] / pl, pp[2] / pl];
      var off = function (s) { return [pp[0] * s, pp[1] * s, pp[2] * s]; };
      if (ord === 2) { half(i, j, off(0.1), 0.055, 0, 1); half(i, j, off(-0.1), 0.055, 0, 1); }
      else if (ord === 3) { half(i, j, off(0), 0.055, 0, 1); half(i, j, off(0.15), 0.05, 0, 1); half(i, j, off(-0.15), 0.05, 0, 1); }
      else if (ord === 4) { half(i, j, off(-0.04), 0.075, 0, 1); half(i, j, off(0.2), 0.04, 0.2, 0.8); half(i, j, off(0.2), 0.0, 0, 0); }
      else half(i, j, off(0), 0.09, 0, 1);
    }
    cy.count = ci; cy.done(); g.add(cy);
    return { obj: g, r: R + 0.3 };
  }

  /* ---------- 2. protein / nucleic ---------- */
  function tubeGeo(C, pts, rad, cols, radial) {
    var THREE = C.T, n = pts.length, N = (n - 1) * 3, curve = new THREE.CatmullRomCurve3(pts), fr = curve.computeFrenetFrames(N, false), pos = [], nor = [], colr = [], idx = [], i, j, p = new THREE.Vector3(), nm = new THREE.Vector3(), c1 = new THREE.Color();
    function at(u, arr) { var f = u * (n - 1), a = Math.min(n - 2, Math.floor(f)), t = f - a; t = t * t * (3 - 2 * t); return arr[a] * (1 - t) + arr[a + 1] * t; }
    for (i = 0; i <= N; i++) {
      var u = i / N, f = u * (n - 1), a = Math.min(n - 2, Math.floor(f)), t = f - a, r = at(u, rad); curve.getPoint(u, p); c1.copy(cols[a]).lerp(cols[a + 1], t);
      for (j = 0; j < radial; j++) { var an = j / radial * Math.PI * 2, cs = Math.cos(an), sn = Math.sin(an); nm.copy(fr.normals[i]).multiplyScalar(cs).addScaledVector(fr.binormals[i], sn);
        pos.push(p.x + nm.x * r, p.y + nm.y * r, p.z + nm.z * r); nor.push(nm.x, nm.y, nm.z); colr.push(c1.r, c1.g, c1.b); }
    }
    for (i = 0; i < N; i++) for (j = 0; j < radial; j++) { var a0 = i * radial + j, a1 = i * radial + (j + 1) % radial, b0 = a0 + radial, b1 = a1 + radial; idx.push(a0, b0, a1, a1, b0, b1); }
    [0, N].forEach(function (e) { // end caps
      var base = pos.length / 3, tg = fr.tangents[e], s = e ? 1 : -1; curve.getPoint(e / N, p); c1.copy(cols[e ? n - 1 : 0]);
      pos.push(p.x, p.y, p.z); nor.push(tg.x * s, tg.y * s, tg.z * s); colr.push(c1.r, c1.g, c1.b);
      for (j = 0; j < radial; j++) { var o = (e * radial + j) * 3; pos.push(pos[e * radial * 3 + j * 3], pos[e * radial * 3 + j * 3 + 1], pos[e * radial * 3 + j * 3 + 2]); nor.push(tg.x * s, tg.y * s, tg.z * s); colr.push(c1.r, c1.g, c1.b); }
      for (j = 0; j < radial; j++) { var q0 = base + 1 + j, q1 = base + 1 + (j + 1) % radial; if (e) idx.push(base, q0, q1); else idx.push(base, q1, q0); }
    });
    var g = C.g(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx);
    return g;
  }
  function buildProtein(C, m) {
    var THREE = C.T, g = new THREE.Group(), segs = m.segs || [], mat = C.phong({ vertexColors: true, shininess: 55 }), all = [], i, s, k;
    var hel = new THREE.Color('#00664a'), str = new THREE.Color('#c9a227'), coil = new THREE.Color('#a9b9b3'), white = new THREE.Color('#ffffff');
    segs.forEach(function (sg, si) {
      var n = sg.xyz.length / 3; if (n < 2) return;
      var P = [], ss = sg.ss && sg.ss.length >= n ? sg.ss : null, rad = [], cols = [], nuc = sg.k === 'n';
      for (k = 0; k < n; k++) P.push([sg.xyz[3 * k], sg.xyz[3 * k + 1], sg.xyz[3 * k + 2]]);
      if (false) { // pull helix points onto a smooth axis so helices read as clean rods
        var Q2 = P.map(function (p) { return p.slice(); });
        for (k = 0; k < n; k++) if (ss[k] === 'h') {
          var lo = k, hi = k; while (lo > k - 1 && lo > 0 && ss[lo - 1] === 'h') lo--; while (hi < k + 2 && hi < n - 1 && ss[hi + 1] === 'h') hi++;
          var cnt = hi - lo + 1, f = Math.max(0, (cnt - 1) / 3), av = [0, 0, 0], q;
          for (q = lo; q <= hi; q++) { av[0] += P[q][0] / cnt; av[1] += P[q][1] / cnt; av[2] += P[q][2] / cnt; }
          for (q = 0; q < 3; q++) Q2[k][q] = P[k][q] * (1 - f) + av[q] * f;
        }
        P = Q2;
      }
      var tint = Math.min(0.5, 0.2 * (sg.c || 0));
      for (k = 0; k < n; k++) {
        var c = new THREE.Color();
        if (nuc) { c.set(si % 2 ? '#d65a4f' : '#e58a2f'); rad.push(0.9); }
        else if (ss) { var t = ss[k]; if (m.nch > 1) { c.set(PAL[(sg.c || 0) % PAL.length]); if (t === 'c') c.lerp(white, 0.35); } else c.copy(t === 'h' ? hel : t === 'e' ? str : coil); rad.push(t === 'h' ? 0.78 : t === 'e' ? 0.66 : 0.42); }
        else {
          if (m.nch > 1 || segs.length > 1) c.set(PAL[(sg.c || 0) % PAL.length]);
          else { var u = k / (n - 1); c.set(u < 0.5 ? '#00664a' : '#2f9e6e').lerp(new THREE.Color(u < 0.5 ? '#2f9e6e' : '#c9a227'), (u < 0.5 ? u : u - 0.5) * 2); }
          rad.push(0.55);
        }
        cols.push(c);
      }
      for (k = 0; k < 2; k++) for (i = 0; i < 2; i++) { var sm = rad.slice(); for (var z = 1; z < n - 1; z++) sm[z] = (rad[z - 1] + 2 * rad[z] + rad[z + 1]) / 4; rad = sm; }
      var tp = P.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
      g.add(new THREE.Mesh(tubeGeo(C, tp, rad, cols, 8), mat));
      tp.forEach(function (p) { all.push(p.x, p.y, p.z); });
    });
    var het = m.het || [], nh = het.length / 4;
    if (nh) { var hs = C.spheres(nh); for (i = 0; i < nh; i++) { var e = het[4 * i]; hs.set(i, het[4 * i + 1], het[4 * i + 2], het[4 * i + 3], e === 'H' ? 0.25 : (e === 'C' || e === 'N' || e === 'O') ? 0.36 : 0.55, ecol(e)); all.push(het[4 * i + 1], het[4 * i + 2], het[4 * i + 3]); } hs.done(); g.add(hs); }
    // centre on bounding-box middle
    var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (i = 0; i < all.length; i += 3) for (k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], all[i + k]); mx[k] = Math.max(mx[k], all[i + k]); }
    var c0 = [(mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2], R = 1;
    for (i = 0; i < all.length; i += 3) R = Math.max(R, Math.hypot(all[i] - c0[0], all[i + 1] - c0[1], all[i + 2] - c0[2]));
    var w = new THREE.Group(); g.position.set(-c0[0], -c0[1], -c0[2]); w.add(g);
    return { obj: w, r: R + 1.2 };
  }

  /* ---------- 3. atom (Bohr) ---------- */
  function buildAtom(C, m) {
    var THREE = C.T, g = new THREE.Group(), sh = m.shells || [2], i, k, ne = 0;
    sh.forEach(function (x) { ne += x; });
    var nuc, fib = Math.PI * (3 - Math.sqrt(5)), np = m.p | 0, nn = m.n | 0;
    if (np > 0 && np + nn <= 40) { // exact nucleus: np protons (red) and nn neutrons (gray), packed as a ball
      var tot = np + nn, ord = [], q;
      for (q = 0; q < tot; q++) ord.push([(Math.sin(q * 12.9898 + 4.1) * 43758.5453) % 1, q]);
      ord.sort(function (u, w) { return u[0] - w[0]; }); var isPr = {}; for (q = 0; q < np; q++) isPr[ord[q][1]] = 1;
      nuc = C.spheres(tot); var X = [], it, j, D = 0.5;
      for (i = 0; i < tot; i++) { var yy = 1 - 2 * ((i + 0.5) / tot), r2 = Math.sqrt(1 - yy * yy), th2 = i * fib, rad = 0.6; X.push([rad * r2 * Math.cos(th2), rad * yy, rad * r2 * Math.sin(th2)]); }
      for (it = 0; it < 160; it++) { // pack: pull to the centre, push overlapping nucleons apart
        for (i = 0; i < tot; i++) { X[i][0] *= 0.97; X[i][1] *= 0.97; X[i][2] *= 0.97; }
        for (i = 0; i < tot; i++) for (j = i + 1; j < tot; j++) { var dx = X[j][0] - X[i][0], dy = X[j][1] - X[i][1], dz = X[j][2] - X[i][2], dd = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-3;
          if (dd < D) { var f = (D - dd) / dd * 0.5; X[i][0] -= dx * f; X[i][1] -= dy * f; X[i][2] -= dz * f; X[j][0] += dx * f; X[j][1] += dy * f; X[j][2] += dz * f; } } }
      for (i = 0; i < tot; i++) nuc.set(i, X[i][0], X[i][1], X[i][2], 0.26, isPr[i] ? '#d65a4f' : '#b9c2bf');
    } else {
      nuc = C.spheres(17); nuc.set(0, 0, 0, 0, 0.27, '#d65a4f');
      for (i = 1; i < 17; i++) { var y = 1 - 2 * (i - 0.5) / 16, rr = Math.sqrt(1 - y * y), th = i * fib; nuc.set(i, 0.55 * rr * Math.cos(th), 0.55 * y, 0.55 * rr * Math.sin(th), 0.27, i % 2 ? '#d65a4f' : '#b9c2bf'); }
    }
    nuc.done(); g.add(nuc);
    var ringMat = C.basic({ color: 0x8a9a94, transparent: true, opacity: 0.4 }), el = C.spheres(ne, C.phong({ color: 0xffffff, emissive: new THREE.Color('#2f9e6e'), emissiveIntensity: 0.55, shininess: 80 })),
      halo = C.spheres(ne, C.basic({ color: 0x2f9e6e, transparent: true, opacity: 0.16, depthWrite: false }), [12, 8]), rings = [], R = 0;
    for (k = 0; k < sh.length; k++) {
      var r = 1.9 + 1.55 * k, rot = new THREE.Euler(Math.PI / 2 + 0.3 * Math.sin(1.9 * k + 0.6), 0.25 * Math.cos(1.3 * k), 0.3 * Math.sin(2.3 * k + 1), 'XYZ');
      var tor = new THREE.Mesh(C.g(new THREE.TorusGeometry(r, 0.02, 6, 120)), ringMat); tor.rotation.copy(rot); g.add(tor);
      rings.push({ r: r, q: new THREE.Quaternion().setFromEuler(rot), n: sh[k], w: 1.5 / (1 + 0.45 * k), ph: k * 0.9 }); R = r;
    }
    g.add(halo); g.add(el);
    var v = new THREE.Vector3(), es = ne > 40 ? 0.15 : 0.19;
    function tick(t) {
      var idx = 0;
      rings.forEach(function (rg) { for (var e = 0; e < rg.n; e++) { var a = rg.ph + e / rg.n * Math.PI * 2 + t * rg.w; v.set(rg.r * Math.cos(a), rg.r * Math.sin(a), 0).applyQuaternion(rg.q); el.set(idx, v.x, v.y, v.z, es, '#2f9e6e'); halo.set(idx, v.x, v.y, v.z, es * 2.3, '#2f9e6e'); idx++; } });
      el.done(); halo.done();
    }
    tick(0);
    var w = new THREE.Group(); g.rotation.x = 0.5; w.add(g);
    return { obj: w, r: R + 0.9, tick: tick };
  }

  /* ---------- 4. crystal ---------- */
  function buildCrystal(C, m) {
    var THREE = C.T, g = new THREE.Group(), d = 2.9, ions = [], i, j, k, ed = [];
    var cat = m.a === 'Na' || !m.a ? '#8e6cc6' : ecol(m.a), an = m.b === 'Cl' || !m.b ? '#57b36a' : ecol(m.b);
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) ions.push({ p: [(i - 1) * d, (j - 1) * d, (k - 1) * d], an: (i + j + k) % 2 === 0, ph: (i * 7 + j * 3 + k) * 1.3, i: [i, j, k] });
    function id(a, b, c) { return a * 9 + b * 3 + c; }
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++) { if (i < 2) ed.push([id(i, j, k), id(i + 1, j, k)]); if (j < 2) ed.push([id(i, j, k), id(i, j + 1, k)]); if (k < 2) ed.push([id(i, j, k), id(i, j, k + 1)]); }
    var sp = C.spheres(27), cy = C.cyls(ed.length, C.phong({ color: 0xcfd9d5, shininess: 20, transparent: true, opacity: 0.8 })), cur = ions.map(function () { return [0, 0, 0]; });
    function tick(t) {
      var s = 1 + 0.03 * Math.sin(1.5 * t);
      ions.forEach(function (o, n) { var q = cur[n], a = 0.05 * Math.sin(2.7 * t + o.ph); for (var z = 0; z < 3; z++) q[z] = o.p[z] * s + a * (z === 0 ? 1 : z === 1 ? -0.7 : 0.5); sp.set(n, q[0], q[1], q[2], o.an ? 1.05 : 0.72, o.an ? an : cat); });
      ed.forEach(function (e, n) { var a = cur[e[0]], b = cur[e[1]]; cy.set(n, a[0], a[1], a[2], b[0], b[1], b[2], 0.05, '#cfd9d5'); });
      sp.done(); cy.done();
    }
    tick(0); g.add(cy); g.add(sp);
    return { obj: g, r: Math.sqrt(3) * d + 1.2, tick: tick };
  }

  /* ---------- 5. DNA ---------- */
  function buildDNA(C, m) {
    var THREE = C.T, g = new THREE.Group(), bp = Math.max(4, m.bp || 12), step = Math.PI * 2 / 10.5, rise = 3.4, R = 10, dl = 2.2, seq = 'ATGCGTACGTTAGC', comp = { A: 'T', T: 'A', G: 'C', C: 'G' },
      bc = { A: '#d65a4f', T: '#c9a227', G: '#4f86a8', C: '#2f9e6e' }, h = (bp - 1) * rise, i, s;
    function P(i, off) { var a = i * step + off; return new THREE.Vector3(R * Math.cos(a), i * rise - h / 2, R * Math.sin(a)); }
    for (s = 0; s < 2; s++) {
      var pts = [], steps = (bp + 1) * 4;
      for (i = -1; i <= bp + 0.001; i += 0.25) pts.push(P(i, s ? dl : 0));
      var crv = new THREE.CatmullRomCurve3(pts), geo = C.g(new THREE.TubeGeometry(crv, pts.length * 3, 1.15, 10, false));
      g.add(new THREE.Mesh(geo, C.phong({ color: s ? '#2f9e6e' : '#00664a', shininess: 60 })));
      [pts[0], pts[pts.length - 1]].forEach(function (p) { var sp = new THREE.Mesh(C.g(new THREE.SphereGeometry(1.15, 12, 8)), C.phong({ color: s ? '#2f9e6e' : '#00664a', shininess: 60 })); sp.position.copy(p); g.add(sp); });
    }
    var boxG = C.g(new THREE.BoxGeometry(1, 1, 1)), mesh = new THREE.InstancedMesh(boxG, C.phong({ color: 0xffffff, shininess: 40 }), bp * 2), O = new THREE.Object3D(), mx = new THREE.Matrix4(), c = new THREE.Color();
    mesh.frustumCulled = false;
    for (i = 0; i < bp; i++) {
      var A = P(i, 0), B = P(i, dl), dir = B.clone().sub(A), L = dir.length(), x = dir.clone().normalize(), y = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3().crossVectors(x, y);
      var b1 = seq[i % seq.length], b2 = comp[b1], q = new THREE.Quaternion().setFromRotationMatrix(mx.makeBasis(x, y, z));
      [[0, b1, 1], [1, b2, -1]].forEach(function (e) {
        var base = e[2] > 0 ? A : B, len = L / 2 - 0.15, ctr = base.clone().addScaledVector(x, e[2] * (len / 2 + 0.6));
        O.position.copy(ctr); O.quaternion.copy(q); O.scale.set(len - 0.6, 1.0, 2.2); O.updateMatrix(); mesh.setMatrixAt(i * 2 + e[0], O.matrix); mesh.setColorAt(i * 2 + e[0], c.set(bc[e[1]]));
      });
    }
    g.add(mesh);
    return { obj: g, r: Math.sqrt(Math.pow(h / 2 + 4.8, 2) + Math.pow(R + 1.5, 2)) };
  }

  /* ---------- 6. membrane ---------- */
  function buildMembrane(C, m) {
    var THREE = C.T, g = new THREE.Group(), sp = 6.6, nx = 9, rnd = rng(7), heads = [], tails = [], i, j, s, half = (nx - 1) * sp / 2, T = 15.5, H = 18.5;
    for (s = 0; s < 2; s++) for (j = 0; j < nx; j++) for (i = 0; i < nx; i++) {
      var x = i * sp - half + (j % 2 ? sp / 2 - sp / 4 : -sp / 4) + (rnd() - 0.5) * 1.0, z = j * sp - half + (rnd() - 0.5) * 1.0, sg = s ? -1 : 1;
      if (m.protein && Math.hypot(x, z) < 17) continue;
      heads.push({ x: x, z: z, y: sg * H, sg: sg, ph: rnd() * 6.28, hex: rnd() < 0.15 ? '#00664a' : '#4f86a8' });
      for (var t = -1; t <= 1; t += 2) { var tx = x + t * 1.5, kx = (rnd() - 0.5) * 1.6, kz = (rnd() - 0.5) * 1.6; tails.push([tx, z, sg, kx, kz]); }
    }
    var hs = C.spheres(heads.length, C.phong({ color: 0xffffff, shininess: 70, spec: 0x666666 }), [16, 12]), tc = C.cyls(tails.length * 2, C.phong({ color: 0xffffff, shininess: 25 }), 8);
    tails.forEach(function (t, n) { var y0 = t[2] * (H - 1.5), ym = t[2] * (H - 1.5 - T / 2), y1 = t[2] * 2.2, mx = t[0] + t[3], mz = t[1] + t[4], c = n % 2 ? '#e3cf8a' : '#ead9a0';
      tc.set(2 * n, t[0], y0, t[1], mx, ym, mz, 0.42, c); tc.set(2 * n + 1, mx, ym, mz, t[0], y1, t[1], 0.42, c); });
    tc.done(); g.add(tc);
    function tick(t) { heads.forEach(function (h, n) { hs.set(n, h.x, h.y + h.sg * 0.35 * Math.sin(1.4 * t + h.ph), h.z, 2.2, h.hex); }); hs.done(); }
    tick(0); g.add(hs);
    if (m.protein) {
      var cols = ['#00664a', '#1f8460', '#00664a', '#2f9e6e', '#00664a', '#1f8460', '#2f9e6e'], hm = C.phong({ color: 0xffffff, shininess: 60 }), n = 7, ph = 0.25;
      var hc = C.cyls(n, hm, 14), cp = C.spheres(n * 2, hm, [14, 10]);
      for (i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2, rr = 10.2 + (i % 2) * 0.3, tl = 0.16 * Math.sin(i * 2.1), cx = rr * Math.cos(a), cz = rr * Math.sin(a), hl = 21;
        var dx = Math.cos(a + 1.57) * tl, dz = Math.sin(a + 1.57) * tl;
        var ax = cx - dx * hl, az = cz - dz * hl, bx = cx + dx * hl, bz = cz + dz * hl;
        hc.set(i, ax, -hl, az, bx, hl, bz, 2.3, cols[i]); cp.set(2 * i, ax, -hl, az, 2.3, cols[i]); cp.set(2 * i + 1, bx, hl, bz, 2.3, cols[i]);
      }
      hc.done(); cp.done(); g.add(hc); g.add(cp);
    }
    var bound = Math.sqrt(2 * (half + 4) * (half + 4) + 24 * 24) * 0.9;
    return { obj: g, r: bound, tick: tick };
  }

  /* ---------- 7. orbitals ---------- */
  function buildOrbital(C, m) {
    var THREE = C.T, g = new THREE.Group(), ty = m.type || 's', Y = new THREE.Vector3(0, 1, 0), R = 6;
    function lobe(geo, dir, hex, op) {
      var mat = C.phong({ color: hex, transparent: true, opacity: op || 0.58, depthWrite: false, side: THREE.DoubleSide, shininess: 35, spec: 0x222222 }), me = new THREE.Mesh(geo, mat);
      me.quaternion.setFromUnitVectors(Y, new THREE.Vector3(dir[0], dir[1], dir[2]).normalize()); g.add(me); return me;
    }
    function axes(L) { var a = C.line([-L, 0, 0, L, 0, 0, 0, -L, 0, 0, L, 0, 0, 0, -L, 0, 0, L], 0x8a9a94, 0.35); g.add(a); }
    var nuc = new THREE.Mesh(C.g(new THREE.SphereGeometry(0.28, 12, 8)), C.phong({ color: 0x3b4a45 }));
    if (ty === 's') { var sm = new THREE.Mesh(C.g(new THREE.SphereGeometry(3.3, 40, 28)), C.phong({ color: '#2f9e6e', transparent: true, opacity: 0.4, depthWrite: false, shininess: 35, spec: 0x222222 })), s2 = new THREE.Mesh(C.g(new THREE.SphereGeometry(1.8, 32, 20)), C.phong({ color: '#00664a', transparent: true, opacity: 0.3, depthWrite: false, shininess: 35, spec: 0x222222 })); g.add(sm); g.add(s2); R = 4.5; axes(5); }
    else if (ty === 'p') {
      var lg = C.lobeGeo(5.4, 1.75, 0.62); [[[1, 0, 0], '#c9a227'], [[0, 0, 1], '#2f9e6e'], [[0, 1, 0], '#4f86a8']].forEach(function (a) { lobe(lg, a[0], a[1]); lobe(lg, [-a[0][0], -a[0][1], -a[0][2]], a[1], 0.5); });
      R = 6.4; axes(6.6);
    } else if (ty === 'd') {
      var dg = C.lobeGeo(5.2, 1.5, 0.62); [[1, 0, 1, '#2f9e6e'], [-1, 0, 1, '#c9a227'], [-1, 0, -1, '#2f9e6e'], [1, 0, -1, '#c9a227']].forEach(function (a) { lobe(dg, [a[0], 0, a[1] === 0 ? a[2] : a[2]], a[3]); });
      R = 5.6; axes(6);
    } else { // sp3
      var bg = C.lobeGeo(5.4, 1.5, 0.6), sg = C.lobeGeo(1.9, 0.7, 0.7);
      [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].forEach(function (d, k) { lobe(bg, d, ['#2f9e6e', '#4f86a8', '#c9a227', '#8e6cc6'][k], 0.62); lobe(sg, [-d[0], -d[1], -d[2]], ['#2f9e6e', '#4f86a8', '#c9a227', '#8e6cc6'][k], 0.5); });
      R = 5.8;
    }
    g.add(nuc);
    if (ty === 'd') { g.rotation.x = 0.95; var w = new THREE.Group(); w.add(g); return { obj: w, r: R }; }
    return { obj: g, r: R };
  }

  /* ---------- 8. gas ---------- */
  function buildGas(C, m) {
    var THREE = C.T, g = new THREE.Group(), n = Math.max(1, Math.min(m.n || 30, 80)), sp = m.speed === 'fast' ? 7 : 3.4, rnd = rng(11), E = 20, rd = 0.62, P = [], V = [], i;
    var hs = C.spheres(n, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [16, 12]), cl = m.speed === 'fast' ? '#d07a5a' : '#4f86a8';
    for (i = 0; i < n; i++) { P.push([(rnd() - 0.5) * (E - 2 * rd), (rnd() - 0.5) * (E - 2 * rd), (rnd() - 0.5) * (E - 2 * rd)]); var a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1), v = sp * (0.7 + 0.6 * rnd()); V.push([v * Math.sin(b) * Math.cos(a), v * Math.cos(b), v * Math.sin(b) * Math.sin(a)]); }
    function tick(t, dt) {
      dt = Math.min(dt || 0, 0.05); var lim = E / 2 - rd;
      for (var i = 0; i < n; i++) { for (var k = 0; k < 3; k++) { P[i][k] += V[i][k] * dt; if (P[i][k] > lim) { P[i][k] = 2 * lim - P[i][k]; V[i][k] = -Math.abs(V[i][k]); } else if (P[i][k] < -lim) { P[i][k] = -2 * lim - P[i][k]; V[i][k] = Math.abs(V[i][k]); } } hs.set(i, P[i][0], P[i][1], P[i][2], rd, cl); }
      hs.done();
    }
    tick(0, 0); g.add(hs); g.add(C.boxEdges(E, E, E, 0x8a9a94, 0.6));
    return { obj: g, r: E * 0.866 + 0.6, tick: tick };
  }

  /* ---------- 9. states of matter ---------- */
  function buildStates(C, m) {
    var THREE = C.T, g = new THREE.Group(), E = 12, X = [-16, 0, 16], rd = 0.78, rnd = rng(5), i, j, k, sol = [], liq = [], gas = [], gv = [];
    for (i = 0; i < 4; i++) for (j = 0; j < 4; j++) for (k = 0; k < 4; k++) sol.push([(i - 1.5) * 2.7, (j - 1.5) * 2.7, (k - 1.5) * 2.7]);
    for (j = 0; j < 3; j++) for (i = 0; i < 4; i++) for (k = 0; k < 4; k++) liq.push([(i - 1.5) * 2.45 + (j % 2) * 0.9 - 0.45, -E / 2 + 1.5 + j * 1.9 + ((i + k) % 2) * 0.35, (k - 1.5) * 2.45 + ((j + i) % 2) * 0.6 - 0.3]);
    for (i = 0; i < 7; i++) { gas.push([(rnd() - 0.5) * 8, (rnd() - 0.5) * 8, (rnd() - 0.5) * 8]); gv.push([(rnd() - 0.5) * 12, (rnd() - 0.5) * 12, (rnd() - 0.5) * 12]); }
    var mt = C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), a = C.spheres(sol.length, mt), b = C.spheres(liq.length, mt), c = C.spheres(gas.length, mt);
    [-1, 0, 1].forEach(function (s, q) { var bx = C.boxEdges(E, E, E, 0x8a9a94, 0.6); bx.position.x = X[q]; g.add(bx); });
    var fill = new THREE.Mesh(C.g(new THREE.BoxGeometry(E - 0.2, 6.2, E - 0.2)), C.basic({ color: 0x4f86a8, transparent: true, opacity: 0.1, depthWrite: false })); fill.position.set(X[1], -E / 2 + 3.1 + 0.0, 0); g.add(fill);
    function tick(t, dt) {
      var i, lim = E / 2 - rd; dt = Math.min(dt || 0, 0.05);
      for (i = 0; i < sol.length; i++) { var p = sol[i], ph = i * 1.7; a.set(i, X[0] + p[0] + 0.14 * Math.sin(7 * t + ph), p[1] + 0.14 * Math.sin(6.3 * t + ph * 1.3), p[2] + 0.14 * Math.sin(7.7 * t + ph * 0.7), rd, '#00664a'); }
      for (i = 0; i < liq.length; i++) { var l = liq[i], ph2 = i * 2.3, row = Math.floor(i / 16); b.set(i, X[1] + l[0] + 0.75 * Math.sin(0.9 * t + row * 2 + ph2 * 0.2) + 0.2 * Math.sin(4 * t + ph2), l[1] + 0.25 * Math.sin(3.1 * t + ph2), l[2] + 0.55 * Math.sin(0.7 * t + ph2 * 0.3) + 0.2 * Math.sin(3.7 * t + ph2), rd, '#2f7fa0'); }
      for (i = 0; i < gas.length; i++) { for (var k = 0; k < 3; k++) { gas[i][k] += gv[i][k] * dt; if (gas[i][k] > lim) { gas[i][k] = 2 * lim - gas[i][k]; gv[i][k] = -Math.abs(gv[i][k]); } else if (gas[i][k] < -lim) { gas[i][k] = -2 * lim - gas[i][k]; gv[i][k] = Math.abs(gv[i][k]); } } c.set(i, X[2] + gas[i][0], gas[i][1], gas[i][2], rd, '#d07a5a'); }
      a.done(); b.done(); c.done();
    }
    tick(0, 0); g.add(a); g.add(b); g.add(c);
    return { obj: g, r: 24, tick: tick };
  }

  /* ---------- 10. electromagnetic wave ---------- */
  function buildWave(C, m) {
    var THREE = C.T, g = new THREE.Group(), L = 26, S = 130, NV = 34, lam = 10, kk = Math.PI * 2 / lam, A = 4.2, i;
    var mt = C.phong({ color: 0xffffff, shininess: 60 }), mtv = C.basic({ color: 0xffffff, transparent: true, opacity: 0.55 });
    var ec = C.cyls(S, mt, 8), es = C.spheres(S + 1, mt, [10, 8]), bc = C.cyls(S, mt, 8), bs = C.spheres(S + 1, mt, [10, 8]), ev = C.cyls(NV, mtv, 4), bv = C.cyls(NV, mtv, 4);
    var ax = C.cyls(1, C.phong({ color: '#6f817a' }), 8), cone = new THREE.Mesh(C.g(new THREE.ConeGeometry(0.55, 1.6, 12)), C.phong({ color: '#6f817a' }));
    ax.set(0, -L / 2 - 1, 0, 0, L / 2 + 0.6, 0, 0, 0.07, '#6f817a'); ax.done(); cone.rotation.z = -Math.PI / 2; cone.position.set(L / 2 + 1.4, 0, 0); g.add(ax); g.add(cone);
    function field(t, x) { var u = (x + L / 2) / L; return A * sstep(0, 0.14, u) * sstep(1, 0.86, u) * Math.sin(kk * x - 2.1 * t); }
    function tick(t) {
      var i, px = -L / 2, fy = field(t, px), x, f;
      for (i = 0; i <= S; i++) {
        x = -L / 2 + L * i / S; f = field(t, x);
        es.set(i, x, f, 0, 0.17, '#00664a'); bs.set(i, x, 0, f, 0.17, '#c9a227');
        if (i > 0) { ec.set(i - 1, px, fy, 0, x, f, 0, 0.17, '#00664a'); bc.set(i - 1, px, 0, fy, x, 0, f, 0.17, '#c9a227'); }
        px = x; fy = f;
      }
      for (i = 0; i < NV; i++) { x = -L / 2 + L * (i + 0.5) / NV; f = field(t, x); ev.set(i, x, 0, 0, x, f, 0, 0.045, '#6fb79b'); bv.set(i, x, 0, 0, x, 0, f, 0.045, '#e2c76a'); }
      [ec, es, bc, bs, ev, bv].forEach(function (q) { q.done(); });
    }
    tick(0); [ec, es, bc, bs, ev, bv].forEach(function (q) { g.add(q); });
    return { obj: g, r: Math.sqrt(Math.pow(L / 2 + 2, 2) + A * A) };
  }

  var KINDS = { mol: buildMol, protein: buildProtein, atom: buildAtom, crystal: buildCrystal, dna: buildDNA, membrane: buildMembrane, orbital: buildOrbital, gas: buildGas, states: buildStates, wave: buildWave };

  window.LV3D = {
    add: function (name, fn) { KINDS[name] = fn; },
    util: { PAL: PAL, ecol: ecol, erad: erad, rng: rng, sstep: sstep },
    build: function (THREE, m) {
      var C = Ctx(THREE), fn = KINDS[m && m.kind], res;
      if (!fn) res = { obj: new THREE.Group(), r: 1 }; else res = fn(C, m);
      return {
        obj: res.obj, r: res.r * (m && m.fitmul && !res.fit ? +m.fitmul : 1), tick: res.tick || null, noSpin: !!res.noSpin, fit: (res.fit || 0) * (m && m.fitmul && res.fit ? +m.fitmul : 1),
        dispose: function () { C.geos.forEach(function (x) { x.dispose(); }); C.mats.forEach(function (x) { x.dispose(); }); }
      };
    },
    lights: function (THREE, scene) {
      scene.add(new THREE.HemisphereLight(0xffffff, 0xaebcb6, 0.78));
      var k = new THREE.DirectionalLight(0xffffff, 0.62); k.position.set(4, 7, 6); scene.add(k);
      var f = new THREE.DirectionalLight(0xdfeee8, 0.22); f.position.set(-6, -3, -4); scene.add(f);
    }
  };
})();
(function () {
  'use strict';
  var U = LV3D.util, S = U.sstep;
  var BGHEX = '#eef6f2';
  function frac(x) { return x - Math.floor(x); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  // instanced arbitrary geometry: set(i,x,y,z,sx,sy,sz,rx,ry,rz,hex)
  function inst(C, geo, mat, n) {
    var T = C.T, mesh = new T.InstancedMesh(C.g(geo), mat, Math.max(n, 1)), O = new T.Object3D(), col = new T.Color();
    mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); mesh.count = n;
    mesh.set = function (i, x, y, z, sx, sy, sz, rx, ry, rz, hex) {
      O.position.set(x, y, z); O.rotation.set(rx || 0, ry || 0, rz || 0); O.scale.set(sx, sy, sz); O.updateMatrix();
      mesh.setMatrixAt(i, O.matrix); if (hex !== undefined) mesh.setColorAt(i, col.set(hex));
    };
    mesh.done = function () { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    return mesh;
  }
  function glassMat(C) { return C.phong({ color: 0xe3f3ed, transparent: true, opacity: 0.2, depthWrite: false, side: C.T.DoubleSide, shininess: 100, spec: 0xffffff }); }
  function liqMat(C, hex, op) { return C.phong({ color: hex, transparent: true, opacity: op || 0.55, depthWrite: false, shininess: 60, spec: 0x222222 }); }
  function mesh(C, geo, mat) { return new C.T.Mesh(C.g(geo), mat); }
  function lathe(C, pts, seg) { var T = C.T, p = pts.map(function (a) { return new T.Vector2(a[0], a[1]); }); return C.g(new T.LatheGeometry(p, seg || 32)); }
  function rimTorus(C, r, y, tube) {
    var m = mesh(C, new C.T.TorusGeometry(r, tube || 0.035, 6, 40), C.phong({ color: 0xcfe6dc, shininess: 80 }));
    m.rotation.x = Math.PI / 2; m.position.y = y; return m;
  }
  function hiStrip(C, R, w, h, ang, y) {
    var m = mesh(C, new C.T.PlaneGeometry(w, h), C.basic({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false, side: C.T.DoubleSide }));
    m.position.set(-(R + 0.01) * Math.sin(ang), y, (R + 0.01) * Math.cos(ang)); m.rotation.y = -ang; m.renderOrder = 3; return m;
  }
  function labelPlane(C, w, h, cw, ch, draw) {
    var T = C.T, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; draw(cv.getContext('2d'));
    var tx = C.m(new T.CanvasTexture(cv)); tx.minFilter = T.LinearFilter; tx.anisotropy = 4;
    return new T.Mesh(C.g(new T.PlaneGeometry(w, h)), C.m(new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false })));
  }
  function hexLerp(a, b, k) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), r = 0, i, s = 16, v;
    for (i = 0; i < 3; i++) { v = Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k); r = r * 256 + v; s -= 8; }
    return '#' + ('000000' + r.toString(16)).slice(-6);
  }
  // Erlenmeyer flask profile helper
  function flaskKit(C, H, R, Rn) {
    var P = [[0, 0], [0.84 * R, 0], [0.96 * R, 0.02 * H], [R, 0.07 * H], [Rn, 0.72 * H], [Rn, H], [Rn * 1.1, H * 1.004]];
    function rAt(y) {
      for (var i = 1; i < P.length; i++) if (y <= P[i][1]) { var a = P[i - 1], b = P[i], k = (y - a[1]) / Math.max(b[1] - a[1], 1e-6); return a[0] + (b[0] - a[0]) * k; }
      return Rn;
    }
    function liqGeo(yl) {
      var pts = [[0, 0.02]], i;
      for (i = 1; i < P.length; i++) { if (P[i][1] >= yl) break; pts.push([P[i][0] * 0.955, Math.max(P[i][1], 0.02)]); }
      pts.push([rAt(yl) * 0.955, yl]); pts.push([0, yl]); return lathe(C, pts, 36);
    }
    return { P: P, rAt: rAt, glass: function () { return lathe(C, P, 36); }, liqGeo: liqGeo };
  }

  /* ---------------- 1. beaker ---------------- */
  LV3D.add('beaker', function (C, m) {
    var T = C.T, g = new T.Group(), R = 1.25, H = 3.0, mode = m.mode || 'still', lvl = m.level === undefined ? 0.6 : m.level;
    var hL = Math.max(0.4, lvl * (H - 0.35)), yb = -H / 2, rl = R - 0.06, liq = m.liquid || '#9fd0e6';
    var beak = mesh(C, lathe(C, [[0, 0], [R * 0.9, 0], [R * 0.97, 0.04], [R, 0.12], [R, H]], 40), glassMat(C)); beak.position.y = yb; beak.renderOrder = 2; g.add(beak);
    g.add(rimTorus(C, R, H / 2)); g.add(hiStrip(C, R, 0.1, H * 0.72, 0.62, 0.05));
    var gl = [], a, yy, ys = [0.8, 1.2, 1.6, 2.0, 2.4];
    ys.forEach(function (q, i) { var a0 = i % 2 ? 0.45 : 0.3, a1 = 0.62; gl.push(R * 1.006 * Math.sin(a0), yb + q, R * 1.006 * Math.cos(a0), R * 1.006 * Math.sin(a1), yb + q, R * 1.006 * Math.cos(a1)); });
    var gm = C.line(gl, 0x3b4a45, 0.45); g.add(gm);
    var lm = liqMat(C, liq, 0.62), lq = mesh(C, new T.CylinderGeometry(1, 1, 1, 40, 1), lm); lq.scale.set(rl, hL, rl); lq.position.y = yb + 0.04 + hL / 2; lq.renderOrder = 1; g.add(lq);
    var top = mesh(C, new T.CircleGeometry(rl, 40), C.basic({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false })); top.rotation.x = -Math.PI / 2; top.position.y = yb + 0.04 + hL + 0.003; g.add(top);
    var yB = yb + 0.1, yT = yb + 0.04 + hL, rnd = U.rng(11), i;
    var tick = null, c1 = new T.Color(liq), c2 = new T.Color(m.color2 || '#c6a0d8');
    function inLiq(rr, lo, hi) { var an = rnd() * 6.283, rad = Math.sqrt(rnd()) * (rl - 0.12); return [rad * Math.cos(an), lo + rnd() * (hi - lo), rad * Math.sin(an)]; }
    if (mode === 'bubbles') {
      var N = 34, bs = C.spheres(N, C.phong({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, shininess: 120, spec: 0xffffff, emissive: 0x4a5c56 }), [10, 7]), B = [];
      for (i = 0; i < N; i++) { var p = inLiq(0, yB, yB), pr = 3.2 + rnd() * 3.8; B.push({ x: p[0] * 0.9, z: p[2] * 0.9, per: pr, off: rnd() * pr, r: 0.06 + rnd() * 0.06, w: rnd() * 6.28, wa: 0.03 + rnd() * 0.05 }); }
      bs.renderOrder = 4; g.add(bs);
      tick = function (t) {
        for (var k = 0; k < N; k++) {
          var b = B[k], u = frac(t / b.per + b.off / b.per), y = yB + 0.1 + (yT - yB - 0.15) * u, sz = b.r * (0.6 + 0.6 * u) * (1 - S(0.93, 1, u)) * S(0, 0.05, u);
          bs.set(k, b.x + b.wa * Math.sin(t * 1.4 + b.w), y, b.z + b.wa * Math.cos(t * 1.1 + b.w), sz + 0.0005, '#ffffff');
        }
        bs.done();
      };
    } else if (mode === 'dissolve') {
      var cg = new T.BoxGeometry(1, 1, 1), cr = inst(C, cg, C.phong({ color: 0xffffff, shininess: 80, spec: 0xffffff }), 4), cp = [[-0.4, 0.15], [0.1, -0.35], [0.45, 0.2], [0.0, 0.3]], cs = [0.3, 0.26, 0.28, 0.22], cy0 = yb + 0.06, rot = [0.4, 1.1, 0.8, 0.2];
      var NP = 72, ps = C.spheres(NP, C.basic({ color: 0xffffff, transparent: true, opacity: 0.75, depthWrite: false }), [6, 5]), P = [];
      for (i = 0; i < NP; i++) { var h = inLiq(0, yB + 0.1, yT - 0.15), c = i % 4; P.push({ h: h, c: c, d: 0.1 + 0.4 * rnd(), ph: rnd() * 6.28, r: 0.05 + rnd() * 0.03 }); }
      ps.renderOrder = 4; g.add(cr); g.add(ps);
      tick = function (t) {
        var u = frac(t / 9), k, sc = (1 - S(0.05, 0.72, u)) + S(0.94, 1, u);
        for (k = 0; k < 4; k++) { var s = cs[k] * sc; cr.set(k, cp[k][0], cy0 + s * 0.55, cp[k][1], s, s, s, rot[k] * 0.5, rot[k], rot[k] * 0.3, '#f6f8f6'); }
        cr.done();
        for (k = 0; k < NP; k++) {
          var q = P[k], e = S(q.d * 0.8, q.d * 0.8 + 0.28, u), ap = S(q.d * 0.8, q.d * 0.8 + 0.06, u) * (1 - S(0.86, 0.97, u)), x0 = cp[q.c][0], z0 = cp[q.c][1], y0 = cy0 + 0.1;
          ps.set(k, x0 + (q.h[0] - x0) * e + 0.08 * Math.sin(t * 0.9 + q.ph) * e, y0 + (q.h[1] - y0) * e + 0.08 * Math.sin(t * 0.7 + q.ph * 2) * e, z0 + (q.h[2] - z0) * e + 0.08 * Math.cos(t * 0.8 + q.ph) * e, q.r * ap + 0.0005, '#ffffff');
        }
        ps.done();
      };
    } else if (mode === 'precipitate') {
      var NS = 110, sp = C.spheres(NS, C.basic({ color: 0xffffff, transparent: true, opacity: 0.92 }), [6, 5]), Q = [];
      for (i = 0; i < NS; i++) {
        var h2 = inLiq(0, yB + 0.3, yT - 0.15), a0 = 0.02 + rnd() * 0.3, fs = a0 + 0.06, fe = Math.min(0.9, fs + 0.38 + rnd() * 0.2), bx = h2[0] * 0.95, bz = h2[2] * 0.95;
        Q.push({ h: h2, a: a0, fs: fs, fe: fe, yb: yb + 0.09 + rnd() * 0.07, bx: bx, bz: bz, r: 0.04 + rnd() * 0.03, ph: rnd() * 6.28 });
      }
      sp.renderOrder = 4; g.add(sp);
      tick = function (t) {
        var u = frac(t / 9), k;
        for (k = 0; k < NS; k++) {
          var q = Q[k], ap = S(q.a, q.a + 0.06, u) * (1 - S(0.92, 0.99, u)), e = S(q.fs, q.fe, u), e2 = e * e * 0.4 + e * 0.6;
          sp.set(k, q.h[0] + (q.bx - q.h[0]) * e + 0.03 * Math.sin(t * 0.8 + q.ph) * (1 - e), q.h[1] + (q.yb - q.h[1]) * e2, q.h[2] + (q.bz - q.h[2]) * e, q.r * ap + 0.0005, m.color2 || '#f1f4f2');
        }
        sp.done();
      };
    } else if (mode === 'color') {
      tick = function (t) {
        var u = frac(t / 9), k = S(0.12, 0.42, u) - S(0.58, 0.88, u); lm.color.copy(c1).lerp(c2, k);
      };
    }
    return { obj: g, r: 2.1, fit: 4.0, noSpin: true, tick: tick ? function (t) { tick(t); } : function () { } };
  });

  /* ---------------- 2. titration ---------------- */
  LV3D.add('titration', function (C, m) {
    var T = C.T, g = new T.Group(), inner = new T.Group(); inner.position.y = -0.3; g.add(inner);
    var fromC = new T.Color(m.from || '#e9eef0'), toC = new T.Color(m.to || '#d65a8f'), tmp = new T.Color();
    var H = 3.0, R = 1.35, Rn = 0.4, fy = -3.0, kit = flaskKit(C, H, R, Rn);
    var fl = mesh(C, kit.glass(), glassMat(C)); fl.position.y = fy; fl.renderOrder = 2; inner.add(fl);
    var rim = rimTorus(C, Rn * 1.1, fy + H, 0.04); inner.add(rim);
    var yl = 1.0, lm = liqMat(C, 0xffffff, 0.6); lm.color.copy(fromC);
    var lq = mesh(C, kit.liqGeo(yl), lm); lq.position.y = fy; lq.renderOrder = 1; inner.add(lq);
    var surfY = fy + yl;
    var tl = mesh(C, new T.CircleGeometry(kit.rAt(yl) * 0.95, 32), C.basic({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false })); tl.rotation.x = -Math.PI / 2; tl.position.y = surfY + 0.004; inner.add(tl);
    inner.add(hiStrip(C, 1.0, 0.09, 1.1, 0.7, fy + 0.95)); inner.children[inner.children.length - 1].position.set(-0.66, fy + 0.9, 0.72);
    // burette
    var Hb = 3.3, ty = 0.3, bur = mesh(C, lathe(C, [[0.045, 0], [0.045, 0.35], [0.2, 0.9], [0.2, Hb]], 20), glassMat(C)); bur.position.y = ty; bur.renderOrder = 2; inner.add(bur);
    inner.add((function () { var r = rimTorus(C, 0.2, ty + Hb, 0.03); return r; })());
    var bl = liqMat(C, '#bcd9e8', 0.7), bq = mesh(C, new T.CylinderGeometry(1, 1, 1, 16, 1), bl), bt = mesh(C, new T.CylinderGeometry(0.15, 0.035, 0.5, 14, 1), bl), bt2 = mesh(C, new T.CylinderGeometry(0.035, 0.035, 0.36, 8, 1), bl);
    bq.renderOrder = 1; bt.renderOrder = 1; bt2.renderOrder = 1; bt.position.set(0, ty + 0.65, 0); bt2.position.set(0, ty + 0.18, 0); inner.add(bq); inner.add(bt); inner.add(bt2);
    // graduations
    var gl = [], k; for (k = 0; k < 13; k++) { var yy = ty + 1.15 + k * 0.2, w = k % 4 === 0 ? 0.14 : 0.08; gl.push(0.205, yy, 0.02, 0.205 + w, yy, 0.02); }
    inner.add(C.line(gl, 0x3b4a45, 0.55));
    inner.add(hiStrip(C, 0.2, 0.035, 2.4, 0.75, ty + 2.2));
    // stopcock
    var gold = C.phong({ color: '#c9a227', shininess: 60 }), sc = mesh(C, new T.CylinderGeometry(0.075, 0.075, 0.62, 12), gold); sc.rotation.z = Math.PI / 2; sc.position.set(0.04, ty + 0.62, 0); inner.add(sc);
    var lev = mesh(C, new T.BoxGeometry(0.34, 0.07, 0.07), gold); lev.position.set(0.38, ty + 0.62, 0); lev.rotation.z = 0.5; inner.add(lev);
    var nut = mesh(C, new T.SphereGeometry(0.1, 12, 8), gold); nut.position.set(-0.3, ty + 0.62, 0); inner.add(nut);
    // drop and ripple
    var dm = C.phong({ color: '#8fbad3', shininess: 90, spec: 0xffffff }), drop = mesh(C, new T.SphereGeometry(1, 12, 9), dm); drop.visible = false; inner.add(drop);
    var rm = C.basic({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }), rip = mesh(C, new T.TorusGeometry(1, 0.025, 5, 36), rm); rip.rotation.x = Math.PI / 2; rip.position.y = surfY + 0.01; inner.add(rip);
    var TOP = ty + 1.0, tipY = ty - 0.02;
    function tick(t) {
      var tt = t % 10, kk = clamp(Math.floor((tt - 0.5) / 1.0), 0, 4), tr = 0.5 + kk * 1.0, t0 = tt - tr, n = 0, j, e = S(5.6, 6.5, tt), mm, lvB;
      for (j = 0; j < 5; j++) if (tt > 0.5 + j * 1.0 + 0.95) n++;
      if (tt >= 0.5 && t0 < 0.95 && !(kk === 4 && t0 >= 0.95)) {
        drop.visible = true;
        if (t0 < 0.35) { var rr = 0.1 * S(0, 0.35, t0); drop.scale.set(rr, rr * 1.25, rr); drop.position.set(0, tipY - rr * 0.8, 0); }
        else { var tau = t0 - 0.35, yy2 = tipY - 0.1 - 7.5 * tau * tau; drop.scale.set(0.09, 0.12, 0.09); drop.position.set(0, yy2, 0); if (yy2 < surfY) drop.visible = false; }
      } else drop.visible = false;
      var ra = -1; for (j = 0; j < 5; j++) { var a = tt - (0.5 + j * 1.0 + 0.95); if (a >= 0 && a < 0.9) ra = a; }
      if (ra >= 0) { var s2 = 0.2 + 0.85 * (ra / 0.9); rip.scale.set(s2, s2, s2); rm.opacity = 0.55 * (1 - ra / 0.9); } else rm.opacity = 0;
      mm = (0.05 * Math.min(n, 4) * (1 - e) + e) * (1 - S(8.8, 9.8, tt));
      lm.color.copy(fromC).lerp(toC, mm);
      lvB = 1 - 0.1 * (Math.min(n, 5) / 5) * (1 - S(8.8, 9.8, tt)); var hb = (Hb - 1.1) * 0.75 * lvB; bq.scale.set(0.15, hb, 0.15); bq.position.y = ty + 0.9 + hb / 2;
    }
    tick(0);
    return { obj: g, r: 3.8, fit: 3.75, noSpin: true, tick: tick };
  });

  /* ---------------- 3. flask_heat ---------------- */
  LV3D.add('flask_heat', function (C, m) {
    var T = C.T, g = new T.Group(), exo = (m.mode || 'exo') !== 'endo', H = 3.4, R = 1.5, Rn = 0.45, kit = flaskKit(C, H, R, Rn), inner = new T.Group(); inner.position.y = -H / 2; g.add(inner);
    var fl = mesh(C, kit.glass(), glassMat(C)); fl.renderOrder = 2; inner.add(fl); inner.add(rimTorus(C, Rn * 1.1, H, 0.04));
    var yl = 0.36 * H, lq = mesh(C, kit.liqGeo(yl), liqMat(C, exo ? '#f3c79b' : '#a5cfe2', 0.6)); lq.renderOrder = 1; inner.add(lq);
    var tl = mesh(C, new T.CircleGeometry(kit.rAt(yl) * 0.95, 32), C.basic({ color: 0xffffff, transparent: true, opacity: 0.08, depthWrite: false })); tl.rotation.x = -Math.PI / 2; tl.position.y = yl + 0.004; inner.add(tl);
    inner.add(hiStrip(C, 1.2, 0.09, 1.4, 0.78, 1.0)); inner.children[inner.children.length - 1].position.set(-0.85, 0.95, 0.88);
    var col = exo ? '#e2653f' : '#4f86a8', NA = 6, NS = 10, NC = NA * (NS + 2), cy = C.cyls(NC, C.basic({ color: 0xffffff }), 6), LV = 12, pal = [], i;
    for (i = 0; i < LV; i++) pal.push(hexLerp(BGHEX, col, i / (LV - 1)));
    var ang = [20, 90, 160, 200, 270, 340], ph = [0, 0.37, 0.71, 0.13, 0.52, 0.86], zs = [0.3, -0.2, 0.3, -0.3, 0.2, -0.3];
    g.add(cy);
    var nf = 64, fr = null, FK = [];
    if (!exo) {
      fr = C.spheres(nf, C.basic({ color: 0xf6fbff }), [6, 4]); var rnd = U.rng(5);
      for (i = 0; i < nf; i++) { var yv = 0.05 * H + rnd() * 0.5 * H, an = (rnd() - 0.5) * 2.6; FK.push({ y: yv, a: an, p: rnd() * 6.28, r: 0.035 + rnd() * 0.035 }); }
      inner.add(fr);
    }
    function tick(t) {
      var k, s, ci = 0, d, L = 1.25, per = 5.0;
      for (k = 0; k < NA; k++) {
        var th = ang[k] * Math.PI / 180, dx = Math.cos(th), dy = Math.sin(th), nx = -dy, ny = dx, p = frac(t / per + ph[k]), pp = exo ? p : 1 - p, r0 = 2.05, r1 = 3.1;
        var cc = r0 + (r1 - r0) * pp + L / 2, al = Math.pow(Math.sin(Math.PI * p), 0.8), hx = exo ? 1 : -1, ci2 = pal[Math.round(al * (LV - 1))], z = zs[k];
        var px = 0, py = 0, qx, qy, f, lat;
        for (s = 0; s <= NS; s++) {
          f = s / NS; lat = 0.07 * Math.sin(6.28 * 1.0 * f - 2.4 * t * (exo ? 1 : -1) + k);
          qx = dx * (cc - L / 2 + L * f) + nx * lat; qy = dy * (cc - L / 2 + L * f) + ny * lat;
          if (s > 0) cy.set(ci++, px, py, z, qx, qy, z, 0.05, ci2);
          px = qx; py = qy;
        }
        f = exo ? 1 : 0; lat = 0.07 * Math.sin(6.283 * f - 2.4 * t * (exo ? 1 : -1) + k);
        var tipx = dx * (cc - L / 2 + L * f) + nx * lat, tipy = dy * (cc - L / 2 + L * f) + ny * lat;
        var bx = dx * hx, by = dy * hx; // head direction
        cy.set(ci++, tipx, tipy, z, tipx - bx * 0.26 + (-by) * 0.19, tipy - by * 0.26 + bx * 0.19, z, 0.045, ci2);
        cy.set(ci++, tipx, tipy, z, tipx - bx * 0.26 - (-by) * 0.19, tipy - by * 0.26 - bx * 0.19, z, 0.045, ci2);
      }
      cy.done();
      if (fr) {
        for (k = 0; k < nf; k++) {
          var q = FK[k], rr = kit.rAt(q.y) + 0.012, sz = q.r * (0.75 + 0.25 * Math.sin(t * 0.9 + q.p));
          fr.set(k, rr * Math.sin(q.a), q.y, rr * Math.cos(q.a), sz);
        }
        fr.done();
      }
    }
    for (i = 0; i < nf && fr; i++) fr.set(i, 0, 0, 0, 0.01, '#f6fbff');
    tick(0);
    return { obj: g, r: 3.8, fit: 4.0, noSpin: true, tick: tick };
  });

  /* ---------------- 4. thermometer ---------------- */
  LV3D.add('thermometer', function (C, m) {
    var T = C.T, g = new T.Group(), from = m.from === undefined ? 20 : m.from, to = m.to === undefined ? 80 : m.to;
    var mn = Math.min(from, to), mx = Math.max(from, to), range = mx - mn, major = range <= 60 ? 10 : range <= 130 ? 20 : 50, minor = major / 5, lo = Math.floor((mn - major * 0.5) / major) * major, hi = Math.ceil((mx + major * 0.5) / major) * major;
    var cy0 = -2.55, Rb = 0.62, rs = 0.26, ytop = 2.9, y0 = -1.55, y1 = 2.3, i;
    function ymap(v) { return y0 + (v - lo) / (hi - lo) * (y1 - y0); }
    var pts = [], phi1 = Math.PI - Math.asin(rs / Rb), nb = 16;
    for (i = 0; i <= nb; i++) { var a = phi1 * i / nb; pts.push([Rb * Math.sin(a), cy0 - Rb * Math.cos(a)]); }
    var ys0 = pts[pts.length - 1][1]; pts.push([rs, ytop - rs]);
    for (i = 1; i <= 8; i++) { var b = Math.PI / 2 * i / 8; pts.push([rs * Math.cos(b), ytop - rs + rs * Math.sin(b)]); }
    var gm = mesh(C, lathe(C, pts, 28), glassMat(C)); gm.renderOrder = 2; g.add(gm);
    var plate = mesh(C, new T.BoxGeometry(1.5, 4.5, 0.05), C.phong({ color: '#f4efd9', shininess: 15 })); plate.position.set(0.55, 0.65, -0.2); g.add(plate);
    var back = mesh(C, new T.BoxGeometry(0.0001, 0.0001, 0.0001), C.basic({ color: 0xffffff })); back.visible = false; g.add(back);
    var red = C.phong({ color: '#dc4a3e', shininess: 70, spec: 0x888888 });
    var bulb = mesh(C, new T.SphereGeometry(0.46, 22, 16), red); bulb.position.y = cy0; g.add(bulb);
    var col = mesh(C, new T.CylinderGeometry(1, 1, 1, 14, 1), red); g.add(col); col.scale.x = col.scale.z = 0.1;
    var cap = mesh(C, new T.SphereGeometry(0.1, 10, 8), red); g.add(cap);
    g.add(hiStrip(C, 0.26, 0.04, 4.2, 0.9, 0.35)); g.children[g.children.length - 1].position.set(-0.1, 0.35, 0.22); g.children[g.children.length - 1].rotation.y = 0;
    // ticks
    var tm = C.phong({ color: '#3b4a45', shininess: 5 }), nt = 0, v, list = [];
    for (v = lo; v <= hi + 1e-6; v += minor) list.push(v);
    var tk = inst(C, new T.BoxGeometry(1, 1, 1), tm, list.length);
    list.forEach(function (v, k) { var mj = Math.abs(v / major - Math.round(v / major)) < 1e-6, len = mj ? 0.34 : 0.18; tk.set(k, 0.34 + len / 2, ymap(v), -0.15, len, 0.02, 0.02); }); tk.done(); g.add(tk);
    var yA = y0 - 0.2, yB = y1 + 0.2, ch = 1024, lab = labelPlane(C, 0.55, yB - yA, 128, ch, function (x) {
      x.clearRect(0, 0, 128, ch); x.fillStyle = '#3b4a45'; x.font = '600 46px sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
      for (var vv = lo; vv <= hi + 1e-6; vv += major) x.fillText(String(vv), 4, (1 - (ymap(vv) - yA) / (yB - yA)) * ch);
    }); lab.position.set(0.97 + 0.1, (yA + yB) / 2, -0.15); g.add(lab);
    g.position.y = 0.15;
    function tick(t) {
      var u = frac(t / 8), k = S(0.08, 0.42, u) - S(0.55, 0.9, u), v = from + (to - from) * k, yt = ymap(v), h = yt - cy0;
      col.scale.y = h; col.position.y = cy0 + h / 2; cap.position.y = yt; cap.scale.y = 0.6;
    }
    tick(0);
    return { obj: g, r: 3.4, fit: 3.7, noSpin: true, tick: tick };
  });

  /* ---------------- 5. balance ---------------- */
  LV3D.add('balance', function (C, m) {
    var T = C.T, g = new T.Group(), inner = new T.Group(); inner.position.y = 0.35; g.add(inner); var tip = m.mode === 'tip';
    var slate = C.phong({ color: '#3b4a45', shininess: 40 }), gold = C.phong({ color: '#c9a227', shininess: 70, spec: 0x999999 }), pan = C.phong({ color: '#cfdcd6', shininess: 90, spec: 0xffffff });
    var base = mesh(C, new T.CylinderGeometry(1.5, 1.75, 0.26, 32), slate); base.position.y = -2.4; inner.add(base);
    var pil = mesh(C, new T.CylinderGeometry(0.12, 0.17, 3.8, 16), slate); pil.position.y = -0.5; inner.add(pil);
    var by = 1.5, beamG = new T.Group(); beamG.position.y = by; inner.add(beamG);
    var beam = mesh(C, new T.BoxGeometry(4.7, 0.1, 0.16), slate); beamG.add(beam);
    var nd = mesh(C, new T.BoxGeometry(0.035, 1.05, 0.035), gold); nd.position.y = -0.55; beamG.add(nd);
    var pv = mesh(C, new T.SphereGeometry(0.17, 16, 12), gold); pv.position.y = by; inner.add(pv);
            var EN = 2.3, HL = 1.55, i, j;
    var pans = [new T.Group(), new T.Group()]; pans.forEach(function (p, k) { var d = mesh(C, new T.CylinderGeometry(1.0, 0.85, 0.09, 28), pan); p.add(d); inner.add(p); });
    var hang = C.cyls(4, slate, 5), hook = C.spheres(2, gold, [10, 7]); inner.add(hang); inner.add(hook);
    var NL = 14, NR = tip ? 8 : 14, bs = C.spheres(NL + NR, C.phong({ color: 0xffffff, shininess: 80, spec: 0x888888 }), [14, 10]), rad = 0.19, loc = [];
    inner.add(bs);
    function pile(n) {
      var out = [], x, z;
      for (z = 0; z < 3; z++) for (x = 0; x < 3; x++) out.push([(x - 1) * 0.4, 0.045 + rad, (z - 1) * 0.4]);
      for (z = 0; z < 2; z++) for (x = 0; x < 2; x++) out.push([(x - 0.5) * 0.4, 0.045 + rad + 0.32, (z - 0.5) * 0.4]);
      out.push([0, 0.045 + rad + 0.64, 0]);
      return out.slice(0, n);
    }
    var pl = pile(NL), pr = pile(NR), cL = ['#4f86a8', '#d65a4f'], cR = tip ? ['#c9a227'] : ['#8e6cc6'];
    var colL = [], colR = []; for (i = 0; i < NL; i++) colL.push(tip ? '#c9a227' : cL[i % 2]); for (i = 0; i < NR; i++) colR.push(tip ? '#4f86a8' : '#8e6cc6');
    var A = tip ? -0.2 : 0;
    function tick(t) {
      var tt = t % 8, x = Math.max(0, tt - 0.5), ang;
      if (tip) ang = A * (1 - Math.exp(-2.3 * x) * Math.cos(5 * x)) * (1 - S(6.2, 7.8, tt));
      else ang = 0.075 * Math.exp(-2.0 * x) * Math.sin(4.6 * x) * (1 - S(6.5, 7.9, tt));
      beamG.rotation.z = ang;
      var sa = Math.sin(ang), ca = Math.cos(ang), k, e;
      for (k = 0; k < 2; k++) {
        var sg = k ? 1 : -1, ex = sg * EN * ca, ey = by + sg * EN * sa, py = ey - HL; pans[k].position.set(ex, py, 0);
        hang.set(k * 2, ex, ey, 0, ex - 0.85, py + 0.03, 0, 0.02, '#3b4a45'); hang.set(k * 2 + 1, ex, ey, 0, ex + 0.85, py + 0.03, 0, 0.02, '#3b4a45'); hook.set(k, ex, ey, 0, 0.07, '#c9a227');
        if (k === 0) for (e = 0; e < NL; e++) bs.set(e, ex + pl[e][0], py + pl[e][1], pl[e][2], rad, colL[e]);
        else for (e = 0; e < NR; e++) bs.set(NL + e, ex + pr[e][0], py + pr[e][1], pr[e][2], rad, colR[e]);
      }
      hang.done(); hook.done(); bs.done();
    }
    bs.count = NL + NR; tick(0);
    return { obj: g, r: 3.9, fit: 3.2, noSpin: true, tick: tick };
  });

  /* ---------------- 6. ruler ---------------- */
  LV3D.add('ruler', function (C, m) {
    var T = C.T, g = new T.Group(), world = new T.Group(); g.add(world);
    var EDGE = 6.43;
    var body = mesh(C, new T.BoxGeometry(10.8, 1.5, 0.1), C.phong({ color: '#f1e6bd', shininess: 25 })); body.position.set(5, 0.75, 0); world.add(body);
    var tk = inst(C, new T.BoxGeometry(1, 1, 1), C.phong({ color: '#3b4a45', shininess: 5 }), 101), i;
    for (i = 0; i <= 100; i++) { var len = i % 10 === 0 ? 0.55 : i % 5 === 0 ? 0.4 : 0.26; tk.set(i, i / 10, len / 2, 0.055, i % 10 === 0 ? 0.03 : 0.02, len, 0.012); } tk.done(); world.add(tk);
    var lab = labelPlane(C, 10.8, 0.5, 2160, 100, function (x) {
      x.clearRect(0, 0, 2160, 100); x.fillStyle = '#3b4a45'; x.font = '600 64px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (var d = 0; d <= 10; d++) x.fillText(String(d), (d + 0.4) / 10.8 * 2160, 52);
    }); lab.position.set(5, 1.05, 0.056); world.add(lab);
    var block = mesh(C, new T.BoxGeometry(EDGE, 0.9, 0.5), C.phong({ color: '#4f86a8', shininess: 55, spec: 0x777777 })); block.position.set(EDGE / 2, -0.45, 0.12); world.add(block);
    var guide = mesh(C, new T.BoxGeometry(0.012, 1.55, 0.012), C.basic({ color: '#c9a227' })); guide.position.set(EDGE, 0.3, 0.07); world.add(guide);
    var band = mesh(C, new T.BoxGeometry(0.1, 1.5, 0.01), C.basic({ color: '#c9a227', transparent: true, opacity: 0.0, depthWrite: false })); band.position.set(6.45, 0.75, 0.062); world.add(band);
    var pm = C.phong({ color: '#c9a227', shininess: 70, spec: 0xaaaaaa }), ptr = mesh(C, new T.ConeGeometry(0.05, 0.18, 12), pm); ptr.rotation.x = Math.PI; ptr.position.set(EDGE, 0.72, 0.07); world.add(ptr);
    var ptr2 = mesh(C, new T.CylinderGeometry(0.014, 0.014, 0.2, 8), pm); ptr2.position.set(EDGE, 0.91, 0.07); world.add(ptr2);
    g.position.set(0, -0.2, 0);
    function tick(t) {
      var u = frac(t / 10), p = S(0.1, 0.34, u) - S(0.76, 0.93, u), s = Math.exp(Math.log(6.5) * p), cx = 5 + (EDGE - 5) * p, cy = 0.75 + (0.5 - 0.75) * p, pa = S(0.38, 0.47, u) - S(0.68, 0.74, u);
      world.scale.setScalar(s); world.position.set(-cx * s, -cy * s, 0);
      band.material.opacity = 0.33 * pa; ptr.visible = ptr2.visible = pa > 0.01; var q = 0.4 + 0.6 * pa; ptr.scale.setScalar(q); ptr2.scale.set(q, q, q);
    }
    tick(0);
    return { obj: g, r: 5.9, fit: 2.7, noSpin: true, tick: tick };
  });

  /* ---------------- 7. cube ---------------- */
  LV3D.add('cube', function (C, m) {
    var T = C.T, g = new T.Group(), n = Math.max(2, Math.min(10, m.n || 10)), Sx = 4.2, s = Sx / n, N = n * n * n, i, j, k, idx = 0;
    var cm = inst(C, new T.BoxGeometry(1, 1, 1), C.phong({ color: 0xffffff, shininess: 40, spec: 0x445544 }), N), P = [];
    for (k = 0; k < n; k++) for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var gold = (i === n - 1 && j === n - 1 && k === n - 1), mix = (j + i * 0.3 + k * 0.2) / (n * 1.5);
      P.push({ x: (i - (n - 1) / 2) * s, y: (j - (n - 1) / 2) * s, z: (k - (n - 1) / 2) * s, c: gold ? '#c9a227' : hexLerp('#2f9e6e', '#a9dcc3', clamp(mix, 0, 1)), gold: gold });
    }
    g.add(cm); g.add(C.boxEdges(Sx, Sx, Sx, 0x3b4a45, 0.4));
    function tick(t) {
      var u = frac(t / 9), e = S(0.14, 0.4, u) - S(0.62, 0.88, u), f = 1 + 0.55 * e, q, c, sc = s * (0.97 - 0.2 * e), gs;
      for (q = 0; q < N; q++) { c = P[q]; gs = c.gold ? 1 + 0.25 * e : 1; cm.set(q, c.x * f, c.y * f, c.z * f, sc * gs, sc * gs, sc * gs, 0, 0, 0, c.c); }
      cm.done();
    }
    tick(0);
    return { obj: g, r: 5.2, fit: 3.3, noSpin: false, tick: tick };
  });

  /* ---------------- 8. density ---------------- */
  LV3D.add('density', function (C, m) {
    var T = C.T, g = new T.Group(), R = 1.0, Hc = 6.0, yb = -3.0;
    var gl = mesh(C, lathe(C, [[0, 0], [R, 0], [R, Hc]], 36), glassMat(C)); gl.position.y = yb; gl.renderOrder = 2; g.add(gl);
    g.add(rimTorus(C, R, yb + Hc, 0.035)); g.add(hiStrip(C, R, 0.09, Hc * 0.82, 0.55, 0.05));
    var L = [[yb + 0.04, -0.8, '#dba33a', 0.62], [-0.8, 0.8, '#6fa8cc', 0.5], [0.8, 2.6, '#f0dc72', 0.5]], i;
    L.forEach(function (q, k) {
      var h = q[1] - q[0], lq = mesh(C, new T.CylinderGeometry(R - 0.04, R - 0.04, h, 36, 1, k > 0), liqMat(C, q[2], q[3])); lq.position.y = (q[0] + q[1]) / 2; lq.renderOrder = 1; g.add(lq);
      var d = mesh(C, new T.CircleGeometry(R - 0.04, 36), C.basic({ color: 0xffffff, transparent: true, opacity: 0.22, depthWrite: false })); d.rotation.x = -Math.PI / 2; d.position.y = q[1] + 0.004; g.add(d);
    });
    var ball = mesh(C, new T.SphereGeometry(0.48, 24, 18), C.phong({ color: '#b9c4cb', shininess: 110, spec: 0xffffff })); ball.position.set(0.05, yb + 0.04 + 0.48, 0.0); g.add(ball);
    var bead = mesh(C, new T.SphereGeometry(0.36, 20, 14), C.phong({ color: '#d65a4f', shininess: 90, spec: 0xffffff })); g.add(bead);
    var cork = mesh(C, new T.CylinderGeometry(0.4, 0.4, 0.5, 20), C.phong({ color: '#b98b5a', shininess: 10 })); g.add(cork);
    var cork2 = mesh(C, new T.CylinderGeometry(0.405, 0.405, 0.04, 20), C.phong({ color: '#9c7345', shininess: 10 })); cork.add(cork2); cork2.position.y = 0.2;
    function tick(t) {
      bead.position.set(-0.05, -0.8 + 0.04 + 0.05 * Math.sin(t * 1.1), 0.05);
      cork.position.set(0.02, 2.6 - 0.02 + 0.05 * Math.sin(t * 0.9 + 1), -0.02); cork.rotation.z = 0.04 * Math.sin(t * 0.7); cork.rotation.x = 0.03 * Math.sin(t * 0.8 + 2);
    }
    tick(0);
    return { obj: g, r: 3.5, fit: 3.9, noSpin: true, tick: tick };
  });
})();
(function () {
  var U = LV3D.util, sstep = U.sstep;
  var PI = Math.PI;

  /* ---------- formula + molecule shapes ---------- */
  function parse(f) {
    var out = [], re = /([A-Z][a-z]?)(\d*)/g, m;
    while ((m = re.exec(f))) { var n = m[2] ? +m[2] : 1; for (var i = 0; i < n; i++) out.push(m[1]); }
    return out;
  }
  function fib(n, R, k) {
    var o = [], ga = PI * (3 - Math.sqrt(5));
    for (var i = 0; i < n; i++) { var y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * ga + (k || 0); o.push([R * r * Math.cos(a), R * y, R * r * Math.sin(a)]); }
    return o;
  }
  // returns {el:[], p:[[x,y,z]], bonds:[[i,j]], ext}
  function shape(f) {
    var el = parse(f), n = el.length, i, p = [], bonds = [], heavy = [], ci = -1, cnt = {};
    el.forEach(function (e) { cnt[e] = (cnt[e] || 0) + 1; });
    for (i = 0; i < n; i++) if (el[i] !== 'H') heavy.push(i);
    for (i = 0; i < heavy.length; i++) if (cnt[el[heavy[i]]] === 1) { ci = heavy[i]; break; }
    if (heavy.length === 1) ci = heavy[0];
    var S = 1.5, rd = function (e) { return U.erad(e) * S; };
    if (ci >= 0) {
      var nb = [], d;
      for (i = 0; i < n; i++) if (i !== ci) nb.push(i);
      var k = nb.length;
      if (k === 1) d = [[1, 0, 0]];
      else if (k === 2) { if (el[ci] === 'C' || el[ci] === 'Be') d = [[1, 0, 0], [-1, 0, 0]]; else { var a = 52.5 * PI / 180; d = [[Math.sin(a), -Math.cos(a), 0], [-Math.sin(a), -Math.cos(a), 0]]; } }
      else if (k === 3) d = [[0.94, -0.33, 0.0], [-0.47, -0.33, 0.81], [-0.47, -0.33, -0.81]];
      else if (k === 4) d = [[0, 1, 0], [0.94, -0.33, 0], [-0.47, -0.33, 0.82], [-0.47, -0.33, -0.82]];
      else d = fib(k, 1, 0.4);
      if (k === 3) d = [[0, 0.5, 0], [0.9, -0.3, 0], [-0.45, -0.3, 0.78]].slice(0, 0).concat([[0.95, -0.3, 0], [-0.48, -0.3, 0.82], [-0.48, -0.3, -0.82]]);
      p[ci] = [0, 0, 0];
      nb.forEach(function (j, q) {
        var L = (rd(el[ci]) + rd(el[j])) * 0.95, v = d[q], l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
        p[j] = [v[0] / l * L, v[1] / l * L, v[2] / l * L]; bonds.push([ci, j]);
      });
    } else {
      var chain = heavy.length ? heavy : el.map(function (e, q) { return q; }), x = 0, y = 0, hs = [];
      for (i = 0; i < n; i++) if (heavy.length && el[i] === 'H') hs.push(i);
      chain.forEach(function (j, q) {
        var L = q ? (rd(el[chain[q - 1]]) + rd(el[j])) * 0.95 : 0;
        if (q) { x += L * 0.86; y += (q % 2 ? 1 : -1) * L * 0.5; }
        p[j] = [x, y, 0]; if (q) bonds.push([chain[q - 1], j]);
      });
      hs.forEach(function (j, q) {
        var host = chain[q % chain.length], hp = p[host], up = ((q % chain.length) % 2 ? 1 : -1), L = (rd(el[host]) + rd('H')) * 0.95, rnd = Math.floor(q / chain.length);
        var ang = rnd === 0 ? 1.15 : rnd === 1 ? 2.1 : 0.4;
        p[j] = [hp[0] + Math.sin(ang) * L * 0.45, hp[1] + up * Math.cos(ang < 1.6 ? 0.55 : -0.2) * L * 0.9, (rnd % 2 ? -1 : 1) * L * 0.7]; bonds.push([host, j]);
      });
    }
    var cx = 0, cy = 0, cz = 0;
    p.forEach(function (q) { cx += q[0]; cy += q[1]; cz += q[2]; }); cx /= n; cy /= n; cz /= n;
    var ext = 0;
    p = p.map(function (q, j) { var r = [q[0] - cx, q[1] - cy, q[2] - cz]; ext = Math.max(ext, Math.sqrt(r[0] * r[0] + r[1] * r[1] + r[2] * r[2]) + rd(el[j])); return r; });
    return { el: el, p: p, bonds: bonds, ext: ext };
  }
  // lay out copies in a row; returns atoms [{e,x,y,z}] and bonds on global indices
  function layout(list, cx, shapes) {
    var mols = [], ext = 0;
    list.forEach(function (it) { for (var c = 0; c < it[1]; c++) { var s = shape(it[0]); mols.push(s); ext = Math.max(ext, s.ext); } });
    var gap = 0.35, atoms = [], bonds = [], tot = mols.length, ca = Math.cos(0.5), sa = Math.sin(0.5), W = -gap, xs = [];
    mols.forEach(function (s) { xs.push(W + gap + s.ext); W += gap + 2 * s.ext; });
    mols.forEach(function (s, mi) {
      var ox = cx + xs[mi] - W / 2, base = atoms.length, th = mi * 1.3 + 0.4, ct = Math.cos(th * 0.35), st = Math.sin(th * 0.35);
      s.p.forEach(function (q, j) {
        var x = q[0] * ct - q[1] * st, y = q[0] * st + q[1] * ct, z = q[2];
        var y2 = y * ca - z * sa, z2 = y * sa + z * ca;
        atoms.push({ e: s.el[j], x: ox + x, y: y2, z: z2 });
      });
      s.bonds.forEach(function (b) { bonds.push([base + b[0], base + b[1]]); });
    });
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    atoms.forEach(function (a) { var r = U.erad(a.e) * 1.5; x0 = Math.min(x0, a.x - r); x1 = Math.max(x1, a.x + r); y0 = Math.min(y0, a.y - r); y1 = Math.max(y1, a.y + r); });
    atoms.forEach(function (a) { a.x -= (x0 + x1) / 2; a.y -= (y0 + y1) / 2; });
    return { atoms: atoms, bonds: bonds, w: x1 - x0, ext: ext };
  }
  function ease(x) { return x * x * (3 - 2 * x); }

  LV3D.add('reaction', function (C, m) {
    var THREE = C.T, g = new THREE.Group();
    var R = m.reactants || [['H2', 2], ['O2', 1]], P = m.products || [['H2O', 2]];
    var cR = {}, cP = {}, bal = true;
    R.forEach(function (it) { parse(it[0]).forEach(function (e) { cR[e] = (cR[e] || 0) + it[1]; }); });
    P.forEach(function (it) { parse(it[0]).forEach(function (e) { cP[e] = (cP[e] || 0) + it[1]; }); });
    Object.keys(cR).forEach(function (e) { if (cR[e] !== cP[e]) bal = false; });
    Object.keys(cP).forEach(function (e) { if (cR[e] !== cP[e]) bal = false; });
    var LR = layout(R, 0), LP = bal ? layout(P, 0) : null, w0 = LR.w, w1 = LP ? LP.w : 0;
    var n = LR.atoms.length, sph = C.spheres(n, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [20, 14]);
    var nbR = LR.bonds.length, nbP = LP ? LP.bonds.length : 0;
    var cm = C.phong({ color: 0xffffff, shininess: 20 });
    var cyR = C.cyls(nbR, cm, 8), cyP = C.cyls(Math.max(nbP, 1), cm, 8);
    if (!nbP) cyP.count = 0; if (!nbR) cyR.count = 0;
    var tgt = [], used = {};
    if (LP) LR.atoms.forEach(function (a, i) {
      for (var j = 0; j < LP.atoms.length; j++) if (LP.atoms[j].e === a.e && !used[j]) { used[j] = 1; tgt[i] = j; break; }
    });
    var rx = Math.max(w0, w1) / 2 + 0.1;
    var inv = []; tgt.forEach(function (j, q) { inv[j] = q; });
    var pos = []; for (var i = 0; i < n; i++) pos.push([0, 0, 0]);
    var grp = new THREE.Group(); g.add(grp); grp.add(sph); if (nbR) grp.add(cyR); if (nbP) grp.add(cyP);
    function tick(t) {
      var u = (t % 8) / 8, s = ease(sstep(0.2, 0.45, u)) - ease(sstep(0.7, 0.92, u)), i, a, b, q;
      if (!bal) { grp.rotation.y = Math.sin(t * 0.5) * 0.7; s = 0; }
      for (i = 0; i < n; i++) {
        a = LR.atoms[i]; var x = a.x, y = a.y, z = a.z;
        if (LP) {
          b = LP.atoms[tgt[i]]; q = Math.sin(s * PI);
          x += (b.x - a.x) * s; y += (b.y - a.y) * s + q * (0.6 + 0.35 * Math.sin(i * 2.3)); z += (b.z - a.z) * s + q * 0.6 * Math.cos(i * 1.7);
        }
        pos[i][0] = x; pos[i][1] = y; pos[i][2] = z;
        sph.set(i, x, y, z, U.erad(a.e) * 1.5 * (1 + 0.06 * Math.sin(s * PI)), U.ecol(a.e));
      }
      sph.done();
      var vr = 1 - sstep(0.0, 0.25, s) , vp = sstep(0.75, 1, s);
      for (i = 0; i < nbR; i++) { var br = LR.bonds[i], A = pos[br[0]], B = pos[br[1]]; cyR.set(i, A[0], A[1], A[2], B[0], B[1], B[2], 0.1 * vr + 0.0001, '#7f948c'); }
      if (nbR) cyR.done();
      for (i = 0; i < nbP; i++) { var bp = LP.bonds[i], ia = -1, ib = -1, k; ia = inv[bp[0]]; ib = inv[bp[1]]; var A2 = pos[ia], B2 = pos[ib]; cyP.set(i, A2[0], A2[1], A2[2], B2[0], B2[1], B2[2], 0.1 * vp + 0.0001, '#7f948c'); }
      if (nbP) cyP.done();
    }
    tick(0);
    return { obj: g, r: rx, tick: tick, noSpin: true, fit: 3.2 };
  });

  /* ---------- shared glass helpers ---------- */
  function glassMat(C, op) { return C.phong({ color: 0xcfe6dd, transparent: true, opacity: op || 0.2, depthWrite: false, side: C.T.DoubleSide, shininess: 90 }); }
  function fib(n, R, k) { var o = [], ga = Math.PI * (3 - Math.sqrt(5)); for (var i = 0; i < n; i++) { var y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), a = i * ga + (k || 0); o.push([R * r * Math.cos(a), R * y, R * r * Math.sin(a)]); } return o; }
  function ionCol(el) { return U.ecol(el); }

  /* ---------- 2. dissolve_ions ---------- */
  LV3D.add('dissolve_ions', function (C, m) {
    var THREE = C.T, g = new THREE.Group(), a = m.a || 'Na', b = m.b || 'Cl', rnd = U.rng(5), i, j, k;
    var Rg = 3.0, Hg = 4.6, Hw = 3.7, yb = -Hg / 2;
    var glass = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rg, Rg * 0.96, Hg, 28, 1, true)), glassMat(C, 0.2)); g.add(glass);
    var bot = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rg * 0.96, Rg * 0.96, 0.1, 28)), glassMat(C, 0.3)); bot.position.y = yb; g.add(bot);
    var wat = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rg * 0.985, Rg * 0.95, Hw, 28)), C.phong({ color: 0xa9d3e6, transparent: true, opacity: 0.32, depthWrite: false, shininess: 60 }));
    wat.position.y = yb + Hw / 2 + 0.05; g.add(wat);
    // crystal 3x3x3
    var sp = 0.8, cat = [], ions = [], q, cx = -1.7, cy = yb + 0.55, cz = 0;
    for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) for (k = 0; k < 3; k++)
      ions.push({ x: cx + (i - 1) * sp, y: cy + j * sp, z: cz + (k - 1) * sp, c: (i + j + k) % 2 === 0, i: i, j: j, k: k });
    var rc = 0.3, ra = 0.43;
    // leaving order: from the corner (+x, +y, +z) outward
    var order = ions.map(function (o, n) { return n; }).sort(function (p, q2) {
      var A = ions[p], B = ions[q2]; return (B.i + B.j + B.k + 0.01 * B.k) - (A.i + A.j + A.k + 0.01 * A.k);
    });
    var NL = 8, leave = order.slice(0, NL), tgt = [], ang;
    for (i = 0; i < NL; i++) { var f = (i + 0.5) / NL; ang = i * 2.4; tgt.push([-0.6 + 2.1 * f + 0.3 * Math.cos(ang), yb + 1.2 + 1.6 * ((i * 5) % NL) / NL + 0.2 * Math.sin(ang), 1.4 * Math.sin(ang * 1.3)]); }
    var iS = C.spheres(ions.length, C.phong({ color: 0xffffff, shininess: 80, spec: 0x555555 }), [14, 10]);
    var NW = 4, nw = NL * NW, wO = C.spheres(nw, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]), wH = C.spheres(nw * 2, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]);
    var wB = C.cyls(nw * 2, C.phong({ color: 0xe6edf0, shininess: 20 }), 6);
    var dirs = fib(NW, 1, 0.5), perp = dirs.map(function (u) { var px = -u[2], py = 0, pz = u[0], l = Math.sqrt(px * px + pz * pz) || 1; return [px / l, 0, pz / l]; });
    var tS = [], isL = {}; leave.forEach(function (n, q2) { isL[n] = q2; tS.push(1.0 + q2 * 0.55); });
    var T = 10, ca = Math.cos(0.9), sa = Math.sin(0.9);
    var sphO = ecolO(), sphH = ecolH();
    function ecolO() { return U.ecol('O'); } function ecolH() { return '#eef2f0'; }
    function tick(t) {
      var u = t % T, back = sstep(8.3, 9.4, u), fwd = 1 - sstep(9.4, 10, u) * 0, n, pt = [0, 0, 0];
      var vis = u > 9.4 ? sstep(9.4, 10, u) : 1;  // crystal reforms
      for (n = 0; n < ions.length; n++) {
        var o = ions[n], x = o.x, y = o.y, z = o.z, s = 1, q2 = isL[n];
        var r = o.c ? rc : ra, hex = ionCol(o.c ? a : b);
        if (q2 !== undefined) {
          var p = sstep(tS[q2], tS[q2] + 2.4, u), tg = tgt[q2], w = t * 0.9 + q2 * 1.7;
          x = o.x + (tg[0] - o.x) * p + 0.07 * Math.sin(w) * p; y = o.y + (tg[1] - o.y) * p + 0.07 * Math.sin(w * 1.3) * p; z = o.z + (tg[2] - o.z) * p + 0.07 * Math.cos(w) * p;
          s = (u > 8.3 ? 1 - back : 1) * (u >= 9.4 ? sstep(9.4, 10, u) : 1);
          if (u >= 9.4) { x = o.x; y = o.y; z = o.z; }
          // waters
          for (k = 0; k < NW; k++) {
            var wi = q2 * NW + k, ws = sstep(tS[q2] + 1.0, tS[q2] + 2.4, u) * (u > 8.3 ? 1 - back : 1) * (u >= 9.4 ? 0 : 1);
            var rot = t * 0.25 + q2, cr = Math.cos(rot), sr = Math.sin(rot), du = dirs[k], pp = perp[k];
            var ux = du[0] * cr - du[2] * sr, uz = du[0] * sr + du[2] * cr, uy = du[1], px = pp[0] * cr - pp[2] * sr, pz = pp[0] * sr + pp[2] * cr;
            var d0 = (r + 0.2 + 0.1) * 1.0, ox, oy, oz, h1, h2, sg = 0.5, cs = Math.cos(sg), sn = Math.sin(sg), hl = 0.3;
            if (o.c) { // oxygen toward cation
              ox = x + ux * (r + 0.25); oy = y + uy * (r + 0.25); oz = z + uz * (r + 0.25);
              h1 = [ox + (ux * cs + px * sn) * hl, oy + uy * cs * hl, oz + (uz * cs + pz * sn) * hl];
              h2 = [ox + (ux * cs - px * sn) * hl, oy + uy * cs * hl, oz + (uz * cs - pz * sn) * hl];
            } else { // hydrogens toward anion
              var dh = r + 0.12;
              h1 = [x + (ux * cs + px * sn * 0.9) * dh * 1.0 + ux * 0.1, y + uy * (cs * dh + 0.1), z + (uz * cs + pz * sn * 0.9) * dh + uz * 0.1];
              h2 = [x + (ux * cs - px * sn * 0.9) * dh + ux * 0.1, y + uy * (cs * dh + 0.1), z + (uz * cs - pz * sn * 0.9) * dh + uz * 0.1];
              ox = (h1[0] + h2[0]) / 2 + ux * 0.2; oy = (h1[1] + h2[1]) / 2 + uy * 0.2; oz = (h1[2] + h2[2]) / 2 + uz * 0.2;
            }
            var ro = 0.17 * ws + 0.0001, rh = 0.1 * ws + 0.0001;
            wO.set(wi, ox, oy, oz, ro, sphO); wH.set(wi * 2, h1[0], h1[1], h1[2], rh, sphH); wH.set(wi * 2 + 1, h2[0], h2[1], h2[2], rh, sphH);
            wB.set(wi * 2, ox, oy, oz, h1[0], h1[1], h1[2], 0.03 * ws + 0.0001, '#dfe8ec'); wB.set(wi * 2 + 1, ox, oy, oz, h2[0], h2[1], h2[2], 0.03 * ws + 0.0001, '#dfe8ec');
          }
        } else s = 1;
        if (q2 === undefined && u > 9.4) s = 1;
        iS.set(n, x, y, z, r * Math.max(s, 0.0001), hex);
      }
      iS.done(); wO.done(); wH.done(); wB.done();
    }
    tick(0);
    [iS, wO, wH, wB].forEach(function (o) { g.add(o); });
    g.rotation.x = 0.05;
    return { obj: g, r: 4.6, tick: tick, noSpin: true, fit: 3.0 };
  });

  /* ---------- 3. piston ---------- */
  LV3D.add('piston', function (C, m) {
    var THREE = C.T, g = new THREE.Group(), heat = m.mode === 'heat', rnd = U.rng(21), i, k;
    var Rc = 1.7, Hc = 5, yb = -Hc / 2, rp = 0.2, N = 26;
    var glass = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rc, Rc, Hc, 28, 1, true)), glassMat(C, 0.2)); g.add(glass);
    var baseM = C.phong({ color: 0x9fb0a9 }), base = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rc + 0.08, Rc + 0.08, 0.16, 28)), baseM); base.position.y = yb - 0.08; g.add(base);
    var pm = C.phong({ color: 0x3b4a45, shininess: 50 }), pis = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rc - 0.02, Rc - 0.02, 0.3, 28)), pm);
    var rod = new THREE.Mesh(C.g(new THREE.CylinderGeometry(0.14, 0.14, 1.9, 12)), C.phong({ color: 0x9fb0a9 }));
    var hnd = new THREE.Mesh(C.g(new THREE.CylinderGeometry(0.7, 0.7, 0.18, 20)), pm);
    g.add(pis); g.add(rod); g.add(hnd);
    var glow = [], j;
    if (heat) for (j = 0; j < 3; j++) { var gm = C.basic({ color: 0xf0a14a, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }); var d = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rc * (1.15 + 0.3 * j), Rc * (1.15 + 0.3 * j), 0.04, 28)), gm); d.position.y = yb - 0.3 - j * 0.01; glow.push([d, gm]); g.add(d); }
    var hs = C.spheres(N, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [14, 10]);
    var P = [], V = [], lim = Rc - rp - 0.05;
    for (i = 0; i < N; i++) {
      var rr = Math.sqrt(rnd()) * lim * 0.9, th = rnd() * 6.283; P.push([rr * Math.cos(th), yb + 0.3 + rnd() * 2.2, rr * Math.sin(th)]);
      var a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1); V.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]);
    }
    var cA = new THREE.Color('#4f86a8'), cB = new THREE.Color('#d65a4f'), cc = new THREE.Color();
    function state(t) {
      var u = (t % 8) / 8, w;
      if (heat) { w = sstep(0.12, 0.45, u) - sstep(0.62, 0.95, u); return { w: w, hv: 2.6 + 1.6 * w, sp: 1.6 + 3.2 * w }; }
      w = sstep(0.12, 0.42, u) - sstep(0.58, 0.88, u); return { w: w, hv: 4.4 - 2.2 * w, sp: 3.0 };
    }
    function tick(t, dt) {
      dt = Math.min(dt || 0, 0.04); var s = state(t), top = yb + s.hv, yt = top - 0.15 - rp, yl = yb + rp, i, p, v;
      pis.position.y = top + 0.0; rod.position.y = top + 0.95; hnd.position.y = top + 1.95;
      cc.copy(cA).lerp(cB, heat ? s.w : 0);
      for (i = 0; i < N; i++) {
        p = P[i]; v = V[i];
        p[0] += v[0] * s.sp * dt; p[1] += v[1] * s.sp * dt; p[2] += v[2] * s.sp * dt;
        var rr = Math.sqrt(p[0] * p[0] + p[2] * p[2]);
        if (rr > lim) { var nx = p[0] / rr, nz = p[2] / rr, dp = v[0] * nx + v[2] * nz; if (dp > 0) { v[0] -= 2 * dp * nx; v[2] -= 2 * dp * nz; } p[0] = nx * lim; p[2] = nz * lim; }
        if (p[1] > yt) { p[1] = yt; if (v[1] > 0) v[1] = -v[1]; }
        if (p[1] < yl) { p[1] = yl; if (v[1] < 0) v[1] = -v[1]; }
        hs.set(i, p[0], p[1], p[2], rp, '#' + cc.getHexString());
      }
      hs.done();
      for (var q = 0; q < glow.length; q++) glow[q][1].opacity = (0.04 + 0.2 * s.w) * (1 - q * 0.25); baseM.emissive.setRGB(0.55 * s.w, 0.25 * s.w, 0.05 * s.w);
    }
    tick(0, 0); g.add(hs);
    return { obj: g, r: 5.0, tick: tick, noSpin: true, fit: 3.1 };
  });

  /* ---------- 4. collision ---------- */
  LV3D.add('collision', function (C, m) {
    var THREE = C.T, g = new THREE.Group();
    // pairs: each pair has two diatomic molecules A-A (blue/gold) approaching along x at its own lane (y,z)
    var lanes = [[1.9, -0.6, 0.55, 'slow', 0], [-1.9, 0.4, 0.55, 'slow', 1.3], [0, 0, 0, 'fast', 0]];
    var T = 9, ra = 0.34, bl = 0.34;
    // slow lanes (top & bottom) bounce; fast lane centred, head-on, forms product
    var at = C.spheres(12, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [16, 12]);
    var bd = C.cyls(6, C.phong({ color: 0xdfe6e3, shininess: 20 }), 8);
    var flash = new THREE.Mesh(C.g(new THREE.SphereGeometry(1, 16, 12)), C.basic({ color: 0xffe9a8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); flash.visible = false;
    C.m(flash.material); g.add(flash);
    var halo = new THREE.Mesh(C.g(new THREE.SphereGeometry(1, 16, 12)), C.basic({ color: 0xf0a14a, transparent: true, opacity: 0, depthWrite: false })); halo.visible = false; g.add(halo);
    var streak = C.cyls(2, C.basic({ color: 0xc9a227, transparent: true, opacity: 0.22, depthWrite: false }), 6); g.add(streak);
    var lane = [{ y: 2.2, z: 0, v: 0.9 }, { y: -2.2, z: 0, v: 0.9 }, { y: 0, z: 0, v: 3.2 }];
    // molecule: centre (x), orientation angle; atoms at +-bl/2 along (cos a, sin a)
    function mol(i, x, y, z, ang, c1, c2) {
      var cx = Math.cos(ang) * bl, sy = Math.sin(ang) * bl;
      at.set(i * 2, x + cx, y + sy, z, ra, c1); at.set(i * 2 + 1, x - cx, y - sy, z, ra, c2);
      bd.set(i, x + cx, y + sy, z, x - cx, y - sy, z, 0.09, '#dfe6e3');
    }
    var cb = '#4f86a8', cg = '#c9a227';
    function tick(t) {
      var u = (t % T) / T, i, s;
      // slow lanes: approach to contact at u~0.4, bounce apart
      for (i = 0; i < 2; i++) {
        var L = lane[i], ph = u, d = 3.6 - 3.6 * 0, off = 0.6 + 2.2 * (1 - Math.min(1, ph / 0.38)) * (ph < 0.38 ? 1 : 0) + (ph >= 0.38 ? 2.2 * sstep(0.38, 0.9, ph) * 0 + 0 : 0);
        var xa, ang = 0.5 + i * 1.2 + ph * 1.5;
        if (ph < 0.38) { s = sstep(0, 0.38, ph); xa = 3.4 - 2.8 * s; } else { s = sstep(0.38, 0.95, ph); xa = 0.6 + 2.8 * s; if (ph > 0.95) xa = 3.4; }
        var yoff = L.y * 0.0, rock = ph >= 0.38 ? 0.35 * Math.sin((ph - 0.38) * 14) * (1 - s) : 0;
        var yb = L.y, dy = ph >= 0.38 ? 0.32 * s * (i ? -1 : 1) : 0;
        mol(i * 2, -xa, yb + dy, 0, ang + rock, i ? cg : cb, i ? cb : cg);
        mol(i * 2 + 1, xa, yb - dy, 0, -ang * 0.8 + rock, i ? cb : cg, i ? cg : cb);
        if (u > 0.95) { /* fade handled by scale loop below */ }
      }
      // fast lane: head-on at u=0.35; forms two product molecules? -> A2 + B2 -> 2 AB
      var f = lane[2];
      var uu = u, ap;
      if (uu < 0.4) { ap = sstep(0, 0.4, uu); var x = 4.6 - 4.1 * ap; mol(4, -x, 0, 0, 0.1, cb, cb); mol(5, x, 0, 0, 0.1, cg, cg); var sv = ap < 0.97 ? 0.05 : 0.0001; streak.set(0, -x - 0.55, 0, 0, -x - 1.1 - 0.9 * (1 - ap), 0, 0, sv, '#4f86a8'); streak.set(1, x + 0.55, 0, 0, x + 1.1 + 0.9 * (1 - ap), 0, 0, sv, '#c9a227'); }
      else { streak.set(0, 0, 0, 0, 0, 0, 0.1, 0.0001, '#4f86a8'); streak.set(1, 0, 0, 0, 0, 0, 0.1, 0.0001, '#c9a227'); ap = sstep(0.4, 0.9, uu); var y2 = 3.0 * ap; mol(4, -0.55 - 0.9 * ap, y2, 0, 0.9, cb, cg); mol(5, 0.55 + 0.9 * ap, -y2, 0, -0.9, cb, cg); }
      // flash
      var fv = 0; if (u > 0.37 && u < 0.6) fv = Math.sin(PI * (u - 0.37) / 0.23);
      flash.visible = fv > 0.01; flash.scale.setScalar(0.35 + 0.7 * fv); flash.material.opacity = 0.4 * fv;
      at.done(); bd.done(); streak.done();
    }
    tick(0); g.add(at); g.add(bd);
    return { obj: g, r: 5.2, tick: tick, noSpin: true, fit: 2.9 };
  });

  /* ---------- 5. energy_profile ---------- */
  LV3D.add('energy_profile', function (C, m) {
    var THREE = C.T, g = new THREE.Group(), exo = m.exo !== false, i;
    var y1 = exo ? -1.3 : 1.3, Hh = exo ? 2.6 : 2.0;
    // optional enzyme-substrate dip before the barrier: es:true draws the ES complex in a well; es_raise:true shows the ES level raised (destabilised) toward the transition state, so the barrier from ES is lower
    var esOn = !!(m.es || m.es_raise), esRaise = !!m.es_raise, ES0 = -1.15, ES1 = esRaise ? -0.3 : ES0, XE = -2.1;
    function esW(x) { return Math.exp(-(x - XE) * (x - XE) / 0.32); }
    function prof(x) { return y1 * sstep(-1.7, 1.7, x) + Hh * Math.exp(-x * x / 0.8) + (esOn ? ES1 * esW(x) : 0); }
    var pts = [], X0 = -4.2, X1 = 4.2;
    for (i = 0; i <= 64; i++) { var x = X0 + (X1 - X0) * i / 64; pts.push(new THREE.Vector3(x, prof(x), 0)); }
    var curve = new THREE.CatmullRomCurve3(pts);
    var tube = new THREE.Mesh(C.g(new THREE.TubeGeometry(curve, 96, 0.1, 8, false)), C.phong({ color: 0x00664a, emissive: new THREE.Color('#2f9e6e'), emissiveIntensity: 0.35, shininess: 60 }));
    var halo = new THREE.Mesh(C.g(new THREE.TubeGeometry(curve, 96, 0.26, 8, false)), C.basic({ color: 0x2f9e6e, transparent: true, opacity: 0.16, depthWrite: false }));
    g.add(tube); g.add(halo);
    var yb = -2.5, xa = -4.9;
    g.add(C.line([xa, yb, 0, xa, 3.6, 0, xa, 3.6, 0, xa - 0.16, 3.2, 0, xa, 3.6, 0, xa + 0.16, 3.2, 0, xa, yb, 0, 4.9, yb, 0, 4.9, yb, 0, 4.5, yb + 0.16, 0, 4.9, yb, 0, 4.5, yb - 0.16, 0], 0x6f817a, 0.7));
    // level guides and brackets
    var d = [], xx; for (xx = -4.2; xx < 4.2; xx += 0.36) { d.push(xx, 0, 0, xx + 0.18, 0, 0); } for (xx = -4.2; xx < 4.2; xx += 0.36) { d.push(xx, y1, 0, xx + 0.18, y1, 0); }
    var lv = C.line(d, 0x8a9a94, 0.35); g.add(lv);
    var pk = Hh, eb = esOn ? ES1 : 0, ex0 = esOn ? -0.55 : -2.7, ea = C.line([ex0, eb, 0, ex0, pk, 0, ex0, pk, 0, ex0 - 0.12, pk - 0.22, 0, ex0, pk, 0, ex0 + 0.12, pk - 0.22, 0, ex0, eb, 0, ex0 - 0.12, eb + 0.22, 0, ex0, eb, 0, ex0 + 0.12, eb + 0.22, 0], 0xc9a227, 0.95);
    if (esOn) { // dashed guide through the ES level, a blue ES marker at the bottom of the well
      var ed = [], xq; for (xq = -3.4; xq < -0.6; xq += 0.36) ed.push(xq, eb, 0, xq + 0.18, eb, 0);
      g.add(C.line(ed, 0x4f86a8, 0.7));
      var esb = new THREE.Mesh(C.g(new THREE.SphereGeometry(0.2, 14, 10)), C.phong({ color: 0x4f86a8, emissive: new THREE.Color('#4f86a8'), emissiveIntensity: 0.3, shininess: 80 })); esb.position.set(XE, ES1 + 0.02, 0); g.add(esb);
      if (esRaise) { // ghost of the original ES level and an upward arrow to the raised level
        var gd = [], xg; for (xg = -3.4; xg < -0.6; xg += 0.36) gd.push(xg, ES0, 0, xg + 0.18, ES0, 0);
        g.add(C.line(gd, 0x9aa8a2, 0.5));
        var ax = -3.7; g.add(C.line([ax, ES0, 0, ax, ES1, 0, ax, ES1, 0, ax - 0.12, ES1 - 0.24, 0, ax, ES1, 0, ax + 0.12, ES1 - 0.24, 0], 0x4f86a8, 0.95));
        var gb = new THREE.Mesh(C.g(new THREE.SphereGeometry(0.2, 14, 10)), C.basic({ color: 0x4f86a8, transparent: true, opacity: 0.25, depthWrite: false })); gb.position.set(XE, ES0, 0); g.add(gb);
      }
    }
    var dh = C.line([3.3, 0, 0, 3.3, y1, 0, 3.3, y1, 0, 3.18, y1 + (exo ? 0.22 : -0.22), 0, 3.3, y1, 0, 3.42, y1 + (exo ? 0.22 : -0.22), 0], 0xd65a4f, 0.95);
    g.add(ea); g.add(dh);
    var ball = new THREE.Mesh(C.g(new THREE.SphereGeometry(0.3, 20, 14)), C.phong({ color: 0xc9a227, emissive: new THREE.Color('#c9a227'), emissiveIntensity: 0.25, shininess: 90, transparent: true }));
    var bh = new THREE.Mesh(C.g(new THREE.SphereGeometry(0.62, 14, 10)), C.basic({ color: 0xf0d36a, transparent: true, opacity: 0.2, depthWrite: false }));
    g.add(ball); g.add(bh);
    function tick(t) {
      var u = (t % 9) / 9, s = sstep(0.14, 0.62, u), xb = -3.6 + 7.2 * (s + 0.09 * Math.sin(6.2832 * s)), p = 1;
      if (u > 0.62) xb += 0.25 * Math.sin((u - 0.62) * 28) * Math.exp(-(u - 0.62) * 14) * 0.6;
      var yb2 = prof(xb) + 0.4, dx = 0.05, sl = (prof(xb + dx) - prof(xb - dx)) / (2 * dx), n = Math.sqrt(1 + sl * sl);
      var o = u < 0.62 || u > 0.62 ? 1 : 1, fade = u > 0.93 ? 1 - sstep(0.93, 1, u) : (u < 0.04 ? sstep(0, 0.04, u) : 1);
      ball.position.set(xb - sl / n * 0.3 + sl / n * 0.3, prof(xb) + 0.1 + 0.3 * 1.0 / n * 1.0 + 0.05, 0);
      ball.material.opacity = fade; ball.scale.setScalar(0.4 + 0.6 * fade); bh.position.copy(ball.position); bh.scale.setScalar(1 + 0.15 * Math.sin(t * 3)); bh.material.opacity = 0.18 * fade;
    }
    tick(0);
    g.position.y = -0.6; var w = new THREE.Group(); w.add(g);
    return { obj: w, r: 5.5, tick: tick, noSpin: true, fit: 2.7 };
  });

  /* ---------- 6. equilibrium ---------- */
  LV3D.add('equilibrium', function (C, m) {
    var THREE = C.T, g = new THREE.Group(), rnd = U.rng(33), i, k, N = 30, T = 14, Rc = 1.6, Hc = 3.8, yb = -Hc / 2, rp = 0.2;
    g.position.x = -0.5;
    var fl = new THREE.Group(); fl.position.x = -1.7; g.add(fl);
    var body = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rc, Rc, Hc, 28, 1, true)), glassMat(C, 0.2)); fl.add(body);
    var bt = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rc, Rc, 0.1, 28)), glassMat(C, 0.3)); bt.position.y = yb; fl.add(bt);
    var lid = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rc + 0.05, Rc + 0.05, 0.2, 28)), C.phong({ color: 0x3b4a45 })); lid.position.y = -yb + 0.1; fl.add(lid);
    // precomputed flips
    var A = '#4f86a8', B = '#c9a227', kf = 0.26, kb = 0.2, st = [], flips = [], dts = 0.05, step;
    for (i = 0; i < N; i++) { st.push(0); flips.push([]); }
    for (step = 0; step < T * 0.8 / dts; step++) { var tt = step * dts; for (i = 0; i < N; i++) { if (rnd() < (st[i] === 0 ? kf : kb) * dts) { st[i] ^= 1; flips[i].push(tt); } } }
    var P = [], V = [], lim = Rc - rp - 0.05, ca = new THREE.Color(A), cb = new THREE.Color(B), cc = new THREE.Color();
    for (i = 0; i < N; i++) {
      var rr = Math.sqrt(rnd()) * lim * 0.9, th = rnd() * 6.283; P.push([rr * Math.cos(th), yb + 0.3 + rnd() * (Hc - 0.6), rr * Math.sin(th)]);
      var a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1); V.push([Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]);
    }
    var hs = C.spheres(N, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [14, 10]); fl.add(hs);
    // gauge
    var gx = 3.2, gh = 3.4, gy = yb;
    var bm = new THREE.Mesh(C.g(new THREE.BoxGeometry(0.6, 1, 0.6)), C.phong({ color: 0x4f86a8 })), bn = new THREE.Mesh(C.g(new THREE.BoxGeometry(0.6, 1, 0.6)), C.phong({ color: 0xc9a227 }));
    bm.position.x = gx - 0.55; bn.position.x = gx + 0.55; g.add(bm); g.add(bn);
    g.add(C.line([gx - 1.2, gy, 0, gx + 1.2, gy, 0, gx - 1.2, gy, 0, gx - 1.2, gy + gh, 0], 0x6f817a, 0.7));
    function flipState(i, t) { var f = flips[i], c = 0, mix = 0, j; for (j = 0; j < f.length && f[j] <= t; j++) { c++; mix = sstep(f[j], f[j] + 0.45, t) ; if (j + 1 < f.length && f[j + 1] <= t) mix = 1; } return [c & 1, c, mix]; }
    function tick(t, dt) {
      dt = Math.min(dt || 0, 0.04); var u = t % T, sc = (u > 12.6 ? 1 - sstep(12.6, 13.4, u) : 1) * (u < 0.6 ? sstep(0, 0.6, u) : 1), na = 0, nb = 0, i;
      if (u >= 13.4) sc = 0; if (u > 13.4) sc = sstep(13.4, 14, u) * 0;
      var fadeIn = u >= 13.4 ? sstep(13.4, 14, u) : 1; if (u >= 13.4) sc = fadeIn;
      for (i = 0; i < N; i++) {
        var p = P[i], v = V[i], sp = 1.9;
        p[0] += v[0] * sp * dt; p[1] += v[1] * sp * dt; p[2] += v[2] * sp * dt;
        var rr = Math.sqrt(p[0] * p[0] + p[2] * p[2]);
        if (rr > lim) { var nx = p[0] / rr, nz = p[2] / rr, dp = v[0] * nx + v[2] * nz; if (dp > 0) { v[0] -= 2 * dp * nx; v[2] -= 2 * dp * nz; } p[0] = nx * lim; p[2] = nz * lim; }
        if (p[1] > -yb - rp - 0.05) { p[1] = -yb - rp - 0.05; if (v[1] > 0) v[1] = -v[1]; } if (p[1] < yb + rp) { p[1] = yb + rp; if (v[1] < 0) v[1] = -v[1]; }
        var tu = u >= 13.4 ? 0 : u, fs = flipState(i, tu), cur = fs[0], mix = fs[2], bf;
        if (fs[1] === 0) bf = 0; else bf = cur === 1 ? mix : 1 - mix;
        cc.copy(ca).lerp(cb, bf); nb += bf; na += 1 - bf;
        hs.set(i, p[0], p[1], p[2], rp * Math.max(sc, 0.0001), '#' + cc.getHexString());
      }
      hs.done();
      var ha = na / N * gh * sc, hb = nb / N * gh * sc;
      bm.scale.y = Math.max(ha, 0.001); bm.position.y = gy + ha / 2; bn.scale.y = Math.max(hb, 0.001); bn.position.y = gy + hb / 2;
    }
    tick(0, 0);
    return { obj: g, r: 5.2, tick: tick, noSpin: true, fit: 2.9 };
  });

  /* ---------- 7. osmosis ---------- */
  LV3D.add('osmosis', function (C, m) {
    var THREE = C.T, g = new THREE.Group(), rnd = U.rng(8), i;
    var ax = 1.75, Ra = 0.95, yb = -1.6, ytop = 2.9, T = 12;
    var gm = glassMat(C, 0.2), lm = C.phong({ color: 0xa9d3e6, transparent: true, opacity: 0.5, depthWrite: false, shininess: 60 });
    function cyl(r, h, mat, x, y, z, rot) { var o = new THREE.Mesh(C.g(new THREE.CylinderGeometry(r, r, h, 24, 1, true)), mat); o.position.set(x, y, z); if (rot) o.rotation.z = Math.PI / 2; g.add(o); return o; }
    cyl(Ra, ytop - yb, gm, -ax, (ytop + yb) / 2, 0); cyl(Ra, ytop - yb, gm, ax, (ytop + yb) / 2, 0); cyl(Ra, 2 * ax, gm, 0, yb, 0, true);
    [-ax, ax].forEach(function (x) { var s = new THREE.Mesh(C.g(new THREE.SphereGeometry(Ra, 20, 14)), gm); s.position.set(x, yb, 0); g.add(s); });
    // liquids: unit-height cylinders, scaled in y
    var mkL = function (x) { var o = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Ra * 0.97, Ra * 0.97, 1, 24)), lm); o.position.x = x; g.add(o); return o; };
    var lL = mkL(-ax), lR = mkL(ax); var lB = cyl(Ra * 0.97, 2 * ax, lm, 0, yb, 0, true); lB.geometry = C.g(new THREE.CylinderGeometry(Ra * 0.97, Ra * 0.97, 2 * ax, 24)); lB.rotation.z = Math.PI / 2;
    [-ax, ax].forEach(function (x) { var s = new THREE.Mesh(C.g(new THREE.SphereGeometry(Ra * 0.97, 20, 14)), lm); s.position.set(x, yb, 0); g.add(s); });
    // membrane
    var mem = new THREE.Mesh(C.g(new THREE.CircleGeometry(Ra, 24)), C.phong({ color: 0x8e6cc6, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false })); mem.rotation.y = Math.PI / 2; mem.position.set(0, yb, 0); g.add(mem);
    var ring = []; for (i = 0; i < 12; i++) { var a0 = i / 12 * 6.2832, a1 = (i + 0.55) / 12 * 6.2832; ring.push(0, yb + Math.cos(a0) * Ra, Math.sin(a0) * Ra, 0, yb + Math.cos(a1) * Ra, Math.sin(a1) * Ra); }
    g.add(C.line(ring, 0x8e6cc6, 0.8));
    var NW = 60, NS = 9, hw = C.spheres(NW, C.phong({ color: 0xffffff, shininess: 80, spec: 0x555555 }), [10, 8]), hsl = C.spheres(NS, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [14, 10]);
    var P = [], V = [], S = [], SV = [], rw = 0.12, rs = 0.22;
    function lv(t) { var u = (t % T) / T, w = sstep(0.1, 0.8, u) * (1 - sstep(0.9, 1, u)); return [3.0 - 0.8 * w, 3.0 + 0.75 * w]; }
    function inside(x, y, hl, hr, solute) {
      var rad = Ra * 0.97 - 0.14;
      if (Math.abs(x + ax) <= rad && y > yb && y < hl - 0.08 + yb * 0 - 0.0 && !solute) return true;
      if (Math.abs(x - ax) <= rad && y < hr - 0.08) return true;
      if (Math.abs(y - yb) <= rad && Math.abs(x) <= ax + rad && (!solute || x > 0.1)) return true;
      if (Math.abs(x + ax) <= rad && y <= yb) return !solute;
      return false;
    }
    function rv() { var a = rnd() * 6.283, b = Math.acos(2 * rnd() - 1); return [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)]; }
    for (i = 0; i < NW; i++) { var left = i % 5 < 3; P.push([(left ? -ax : ax) + (rnd() - 0.5) * 1.0, yb + 0.5 + rnd() * 2.4, (rnd() - 0.5) * 1.0]); V.push(rv()); }
    for (i = 0; i < NS; i++) { S.push([ax + (rnd() - 0.5) * 1.0, yb + 0.5 + rnd() * 1.6, (rnd() - 0.5) * 1.0]); SV.push(rv()); }
    function tick(t, dt) {
      dt = Math.min(dt || 0, 0.04); var L = lv(t), hl = L[0] + yb + 0.0, hr = L[1] + yb + 0.0, i, p, v, np;
      // liquid levels measured from the bottom of arm (yb)
      hl = L[0] + yb; hr = L[1] + yb;
      lL.scale.y = hl - yb; lL.position.y = (hl + yb) / 2; lR.scale.y = hr - yb; lR.position.y = (hr + yb) / 2;
      for (i = 0; i < NW; i++) {
        p = P[i]; v = V[i]; var sp = 1.5;
        var nx = p[0] + v[0] * sp * dt, ny = p[1] + v[1] * sp * dt, nz = p[2] + v[2] * sp * dt;
        // bias: net flow left to right through the membrane
        if (p[0] < 0 && p[0] > -0.9 && p[1] < yb + 0.7 && v[0] < 0 && rnd() < 0.08) v[0] = -v[0];
        if (p[0] > 0 && p[0] < 0.6 && v[0] < 0 && rnd() < 0.045) v[0] = -v[0];
        if (inside(nx, ny, hl, hr, false) && nx * nx + nz * nz < 99 && Math.abs(nz) < Ra * 0.8 - 0.1 * 0 - 0.0) { p[0] = nx; p[1] = ny; p[2] = nz; } else { v[0] = -v[0] + (rnd() - 0.5) * 0.6; v[1] = -v[1] + (rnd() - 0.5) * 0.6; v[2] = -v[2]; }
        hw.set(i, p[0], p[1], p[2], rw, '#4f86a8');
      }
      for (i = 0; i < NS; i++) {
        p = S[i]; v = SV[i]; var sp2 = 0.8;
        var nx2 = p[0] + v[0] * sp2 * dt, ny2 = p[1] + v[1] * sp2 * dt, nz2 = p[2] + v[2] * sp2 * dt;
        if (inside(nx2, ny2, hl, hr, true) && Math.abs(nz2) < Ra * 0.8 - 0.15) { p[0] = nx2; p[1] = ny2; p[2] = nz2; } else { v[0] = -v[0]; v[1] = -v[1]; v[2] = -v[2]; if (p[1] > hr - 0.4) p[1] -= 0.05; }
        hsl.set(i, p[0], p[1], p[2], rs, '#c9a227');
      }
      hw.done(); hsl.done();
    }
    tick(0, 0); g.add(hw); g.add(hsl);
    g.position.y = -0.2;
    return { obj: g, r: 4.6, tick: tick, noSpin: true, fit: 3.0 };
  });

  /* ---------- 8. electrolyte ---------- */
  LV3D.add('electrolyte', function (C, m) {
    var THREE = C.T, g = new THREE.Group(), type = m.type || 'strong', rnd = U.rng(14), i;
    var Rg = 2.5, Hg = 3.2, yb = -Hg / 2 - 0.6, Hw = 2.5, T = 8;
    var glass = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rg, Rg * 0.96, Hg, 28, 1, true)), glassMat(C, 0.2)); glass.position.y = yb + Hg / 2; g.add(glass);
    var bot = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rg * 0.96, Rg * 0.96, 0.1, 28)), glassMat(C, 0.3)); bot.position.y = yb; g.add(bot);
    var wat = new THREE.Mesh(C.g(new THREE.CylinderGeometry(Rg * 0.985, Rg * 0.95, Hw, 28)), C.phong({ color: 0xa9d3e6, transparent: true, opacity: 0.3, depthWrite: false, shininess: 60 }));
    wat.position.y = yb + Hw / 2 + 0.05; g.add(wat);
    var ex = 1.7, ytopE = yb + 3.0, emat = C.phong({ color: 0x4a5753, shininess: 40 });
    [-ex, ex].forEach(function (x, q) {
      var e = new THREE.Mesh(C.g(new THREE.CylinderGeometry(0.17, 0.17, ytopE - (yb + 0.45), 12)), emat); e.position.set(x, (ytopE + yb + 0.45) / 2, 0); g.add(e);
      var cap = new THREE.Mesh(C.g(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 12)), C.phong({ color: q ? 0xd65a4f : 0x4f86a8 })); cap.position.set(x, ytopE + 0.1, 0); g.add(cap);
    });
    // wires and bulb
    var wy = ytopE + 0.9, wm = C.phong({ color: 0x6f817a, shininess: 20 }), wr = C.cyls(5, wm, 6);
    wr.set(0, -ex, ytopE + 0.2, 0, -ex, wy, 0, 0.05, '#6f817a'); wr.set(1, ex, ytopE + 0.2, 0, ex, wy, 0, 0.05, '#6f817a');
    wr.set(2, -ex, wy, 0, -0.55, wy, 0, 0.05, '#6f817a'); wr.set(3, ex, wy, 0, 0.9, wy, 0, 0.05, '#6f817a'); wr.set(4, 0.55, wy, 0, 0.9, wy, 0, 0.05, '#6f817a'); wr.done(); g.add(wr);
    var bat = new THREE.Mesh(C.g(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 14)), C.phong({ color: 0x2f9e6e })); bat.rotation.z = Math.PI / 2; bat.position.set(1.2, wy, 0); g.add(bat);
    var glow = type === 'strong' ? 1 : type === 'weak' ? 0.28 : 0;
    var by = wy + 0.62, bulbM = C.phong({ color: 0xffffff, emissive: new THREE.Color(glow ? '#ffe9a0' : '#000000'), emissiveIntensity: glow * 0.55, transparent: true, opacity: 0.75, shininess: 90 });
    var bulb = new THREE.Mesh(C.g(new THREE.SphereGeometry(0.55, 20, 14)), bulbM); bulb.position.set(0, by, 0); g.add(bulb);
    var base = new THREE.Mesh(C.g(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 12)), C.phong({ color: 0x8a9a94 })); base.position.set(0, wy + 0.1, 0); g.add(base);
    var hm = C.basic({ color: 0xffd966, transparent: true, opacity: glow * 0.07, depthWrite: false, blending: THREE.AdditiveBlending });
    var halo = new THREE.Mesh(C.g(new THREE.SphereGeometry(0.85, 16, 12)), hm); halo.position.set(0, by, 0); g.add(halo);
    var fil = C.line([-0.15, by - 0.2, 0, -0.1, by + 0.1, 0, -0.1, by + 0.1, 0, 0.1, by + 0.1, 0, 0.1, by + 0.1, 0, 0.15, by - 0.2, 0], glow ? 0xe0a020 : 0x8a9a94, 1); g.add(fil);
    // particles
    var nc = type === 'strong' ? 14 : type === 'weak' ? 4 : 0, nn = type === 'strong' ? 0 : type === 'weak' ? 24 : 34;
    var cat = C.spheres(Math.max(nc, 1), C.phong({ color: 0xffffff, shininess: 80, spec: 0x555555 }), [12, 9]), ani = C.spheres(Math.max(nc, 1), C.phong({ color: 0xffffff, shininess: 80, spec: 0x555555 }), [12, 9]);
    var nm = C.spheres(Math.max(nn, 1), C.phong({ color: 0xffffff, shininess: 60 }), [12, 9]), nm2 = C.spheres(Math.max(nn, 1), C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]);
    var rp = [], rn = [], spd = type === 'strong' ? 1 : 0.6, yw0 = yb + 0.4, yw1 = yb + Hw - 0.2;
    for (i = 0; i < nc; i++) { rp.push([rnd(), yw0 + rnd() * (yw1 - yw0), (rnd() - 0.5) * 2.2, rnd() * 6.28]); rn.push([rnd(), yw0 + rnd() * (yw1 - yw0), (rnd() - 0.5) * 2.2, rnd() * 6.28]); }
    var nb = []; for (i = 0; i < nn; i++) nb.push([(rnd() - 0.5) * 2 * (Rg - 0.9), yw0 + rnd() * (yw1 - yw0), (rnd() - 0.5) * 2.4, rnd() * 6.28, 0.3 + rnd() * 0.4]);
    function tick(t) {
      var i, x, f, w;
      for (i = 0; i < nc; i++) {
        f = (t * spd / T + rp[i][0]) % 1; x = ex * 0.0 + (1 - f) * 1.0; // cations move left toward the negative electrode
        var xs = -(Rg - 0.7) + 0, xe = -ex + 0.35; w = Math.min(1, sstep(0, 0.1, f) * sstep(1, 0.88, f));
        var sx = ex * 0.75 + 0.0; // start near the middle-right
        var px = (0.4 * (rp[i][2])) + (xe) + (-xe - 0.0) * 0; px = xe + (-0.3 + 1.5 * (rp[i][3] / 6.29) - xe) * (1 - f);
        cat.set(i, px, rp[i][1] + 0.08 * Math.sin(t * 1.6 + rp[i][3]), rp[i][2] + 0.1 * Math.cos(t + rp[i][3]), 0.2 * Math.max(w, 0.0001), '#8e6cc6');
        f = (t * spd / T + rn[i][0]) % 1; w = Math.min(1, sstep(0, 0.1, f) * sstep(1, 0.88, f));
        px = (ex - 0.35) + (1.2 - 1.5 * (rn[i][3] / 6.29) - (ex - 0.35)) * (1 - f);
        ani.set(i, px, rn[i][1] + 0.08 * Math.sin(t * 1.5 + rn[i][3]), rn[i][2] + 0.1 * Math.cos(t * 1.1 + rn[i][3]), 0.26 * Math.max(w, 0.0001), '#2f9e6e');
      }
      for (i = 0; i < nn; i++) {
        var q = nb[i], tt = t * 0.5 * q[4] * 1.6 + q[3], a = 0.35;
        x = q[0] + a * Math.sin(tt); nm.set(i, x, q[1] + a * 0.6 * Math.cos(tt * 1.2), q[2] + a * Math.sin(tt * 0.8), 0.2, type === 'non' ? '#d9c48a' : '#c8d3cf');
        nm2.set(i, x + 0.2 * Math.cos(tt * 0.9 + 1), q[1] + a * 0.6 * Math.cos(tt * 1.2) + 0.17, q[2] + a * Math.sin(tt * 0.8) + 0.1, 0.11, type === 'non' ? '#f0e3b0' : '#e8eeeb');
      }
      if (nc) { cat.done(); ani.done(); } if (nn) { nm.done(); nm2.done(); }
      if (glow) { var pl = 1 + 0.05 * Math.sin(t * 2); halo.scale.setScalar(pl); }
    }
    tick(0);
    if (nc) { g.add(cat); g.add(ani); } if (nn) { g.add(nm); g.add(nm2); }
    g.position.y = -0.6; var w = new THREE.Group(); w.add(g);
    return { obj: w, r: 4.6, tick: tick, noSpin: true, fit: 3.1 };
  });
})();
(function () {
  var U = LV3D.util, TAU = Math.PI * 2;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) {
    var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return (((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t));
  }
  function hx(s) { return typeof s === 'string' ? parseInt(s.replace('#', ''), 16) : s; }
  function bump(u, a, b, c, d) { return U.sstep(a, b, u) * (1 - U.sstep(c, d, u)); }
  var RED = 0xd65a4f, GRAY = 0xa3aeaa, GOLD = 0xc9a227;

  // face-centred packing of n nucleons (touching spheres of diameter d), centred, lightly jittered
  function fcc(n, d, rnd) {
    var s = d / Math.SQRT2, a = [], R = 5, i, j, k, cx = 0, cy = 0, cz = 0, out = [];
    for (i = -R; i <= R; i++) for (j = -R; j <= R; j++) for (k = -R; k <= R; k++) {
      if (Math.abs(i + j + k) % 2 === 0) {
        var x = i * s, y = j * s, z = k * s;
        a.push({ x: x, y: y, z: z, q: (x - 0.11) * (x - 0.11) + (y - 0.07) * (y - 0.07) + (z - 0.05) * (z - 0.05) + rnd() * 0.002 });
      }
    }
    a.sort(function (p, q) { return p.q - q.q; }); a = a.slice(0, n);
    for (i = 0; i < n; i++) { cx += a[i].x; cy += a[i].y; cz += a[i].z; }
    cx /= n; cy /= n; cz /= n;
    for (i = 0; i < n; i++) out.push(a[i].x - cx + (rnd() - 0.5) * 0.05, a[i].y - cy + (rnd() - 0.5) * 0.05, a[i].z - cz + (rnd() - 0.5) * 0.05);
    return out;
  }
  // wavy ray built from instanced cylinders; wave lies in the xy plane, travelling along unit (dx,dy,0)
  function setWave(mesh, n, ox, oy, oz, dx, dy, s0, len, amp, k, ph, rad, smin) {
    var px = -dy, py = dx, i, s, env, off, x, y, ax = 0, ay = 0, az = 0;
    for (i = 0; i <= n; i++) {
      s = s0 + len * i / n; env = Math.sin(Math.PI * i / n); off = amp * env * Math.sin(k * s - ph);
      x = ox + dx * s + px * off; y = oy + dy * s + py * off;
      if (i > 0) mesh.set(i - 1, ax, ay, az, x, y, oz, s < smin ? 0 : rad, 0xffffff);
      ax = x; ay = y; az = oz;
    }
    mesh.done();
  }
  function glowSphere(C, hex, op, seg) {
    var T = C.T, m = new T.Mesh(C.g(new T.SphereGeometry(1, seg || 16, seg ? seg - 4 : 12)), C.basic({ color: hex, transparent: true, opacity: op, depthWrite: false }));
    m.visible = false; return m;
  }
  function spriteText(C, txt, px, font, color, w, h) {
    var T = C.T, cv = document.createElement('canvas'); cv.width = w || 128; cv.height = h || 128;
    var cx = cv.getContext('2d'); cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = color; cx.font = font; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(txt, cv.width / 2, cv.height / 2 + px);
    var tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    C.m({ dispose: function () { tex.dispose(); } });
    var mat = C.m(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    return new T.Sprite(mat);
  }

  /* ---------------------------------------------------------------- 1. decay */
  LV3D.add('decay', function (C, m) {
    var T = C.T, g = new T.Group(), type = m.type || 'alpha', PER = 8, TP = TAU / PER;
    var rnd = U.rng(type === 'alpha' ? 5 : type === 'beta' ? 9 : 13), N = 18, P = fcc(N, 1.0, rnd), OX = -2.6, i, j;
    var dx = type === 'gamma' ? 0.92 : 0.95, dy = type === 'gamma' ? 0.38 : 0.3, dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
    var ord = [], col = [], cl = [], e = -1;
    for (i = 0; i < N; i++) ord.push(i);
    ord.sort(function (a, b) { return (P[3 * b] * dx + P[3 * b + 1] * dy) - (P[3 * a] * dx + P[3 * a + 1] * dy); });
    var pool = []; for (i = 0; i < N; i++) pool.push(i < N / 2 ? RED : GRAY);
    for (i = N - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); var tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp; }
    for (i = 0; i < N; i++) col[i] = pool[i];
    if (type === 'alpha') {
      var a0 = ord[0], dd = [];
      for (i = 0; i < N; i++) dd.push([Math.hypot(P[3 * i] - P[3 * a0], P[3 * i + 1] - P[3 * a0 + 1], P[3 * i + 2] - P[3 * a0 + 2]), i]);
      dd.sort(function (a, b) { return a[0] - b[0]; });
      for (i = 0; i < 4; i++) cl.push(dd[i][1]);
      var cc = [RED, GRAY, RED, GRAY];
      // keep overall count balanced
      var nr = 0, k2; for (i = 0; i < N; i++) if (cl.indexOf(i) < 0 && col[i] === RED) nr++;
      for (i = 0; i < 4; i++) col[cl[i]] = cc[i];
      var want = N / 2 - 2, rest = []; for (i = 0; i < N; i++) if (cl.indexOf(i) < 0) rest.push(i);
      for (k2 = 0; k2 < rest.length; k2++) col[rest[k2]] = k2 < want ? RED : GRAY;
      for (i = rest.length - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); var q = col[rest[i]]; col[rest[i]] = col[rest[j]]; col[rest[j]] = q; }
    }
    if (type === 'beta') { for (i = 0; i < N; i++) { e = ord[i]; if (col[e] === GRAY) break; } }
    var nm = C.spheres(N, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [14, 10]); g.add(nm);
    var jf = [], jp = []; for (i = 0; i < N * 3; i++) { jf.push(TP * (2 + Math.floor(rnd() * 3))); jp.push(rnd() * 6.283); }
    var halo = glowSphere(C, GOLD, 0.18), flash = glowSphere(C, 0xffe9a8, 0.3); g.add(halo); g.add(flash);
    var tr = C.spheres(6, C.basic({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), [10, 8]); g.add(tr);
    var el, W1, W2, ew = 0;
    if (type === 'beta') { el = C.spheres(1, C.phong({ color: 0xffffff, shininess: 80 }), [14, 10]); g.add(el); }
    if (type === 'gamma') { W1 = C.cyls(28, C.basic({ color: 0xe0b73a, transparent: true, opacity: 1 }), 5); W2 = C.cyls(28, C.basic({ color: 0xffd86b, transparent: true, opacity: 0.2, depthWrite: false }), 5); g.add(W1); g.add(W2); }
    var cxm = 0, cym = 0, czm = 0;
    if (type === 'alpha') { for (i = 0; i < 4; i++) { cxm += P[3 * cl[i]] / 4; cym += P[3 * cl[i] + 1] / 4; czm += P[3 * cl[i] + 2] / 4; } }

    function tick(t) {
      var u = ((t % PER) + PER) % PER, amp = 0.03, rx = 0, ry = 0, k, s, sc, hid, jx, jy, jz, scl;
      if (type === 'alpha') {
        amp += 0.05 * bump(u, 1.0, 2.3, 2.4, 3.0);
        var rc = 0.35 * bump(u, 2.4, 2.7, 2.7, 4.0); rx = -dx * rc; ry = -dy * rc;
        s = u < 6.4 ? 8.0 * Math.pow(clamp((u - 2.4) / 3.0, 0, 1), 1.25) : 0;
        sc = u < 6.4 ? 1 - U.sstep(5.2, 6.0, u) : U.sstep(6.8, 7.6, u);
      } else if (type === 'beta') {
        amp += 0.04 * bump(u, 1.0, 2.3, 2.4, 3.0); rx = -dx * 0.12 * bump(u, 2.4, 2.8, 2.8, 4.0); ry = -dy * 0.12 * bump(u, 2.4, 2.8, 2.8, 4.0);
      } else {
        amp += 0.045 * (u < 4 ? 1 - U.sstep(2.5, 3.6, u) : U.sstep(6.8, 8.0, u));
      }
      for (i = 0; i < N; i++) {
        j = i * 3; jx = amp * Math.sin(jf[j] * t + jp[j]); jy = amp * Math.sin(jf[j + 1] * t + jp[j + 1]); jz = amp * Math.sin(jf[j + 2] * t + jp[j + 2]);
        var cx = col[i], ox = rx, oy = ry; scl = 1;
        if (type === 'alpha' && cl.indexOf(i) >= 0) { ox = dx * s; oy = dy * s; scl = sc; }
        if (type === 'beta' && i === e) cx = mix(GRAY, RED, U.sstep(2.4, 3.0, u) * (1 - U.sstep(6.4, 7.4, u)));
        nm.set(i, OX + P[j] + jx + ox, P[j + 1] + jy + oy, P[j + 2] + jz, 0.5 * Math.max(scl, 0.001), cx);
      }
      nm.done(); if (nm.instanceColor) nm.instanceColor.needsUpdate = true;
      if (type === 'alpha') {
        halo.visible = sc > 0.02 && u > 2.3 && u < 6.4;
        if (halo.visible) { halo.position.set(OX + cxm + dx * s, cym + dy * s, czm); halo.scale.setScalar(1.45); halo.material.opacity = 0.17 * sc; }
        for (k = 0; k < 6; k++) { var ss = s - (k + 1) * 0.6; tr.set(k, OX + cxm + dx * ss, cym + dy * ss, czm, ss > 0.8 && u < 6.4 ? 0.3 * (1 - k / 6.5) * sc : 0.001, GOLD); }
        tr.done();
        var fl = U.sstep(2.35, 2.5, u) * (1 - U.sstep(2.5, 3.3, u));
        flash.visible = fl > 0.01; if (flash.visible) { flash.position.set(OX + cxm, cym, czm); flash.scale.setScalar(1.4 + 2.6 * U.sstep(2.4, 3.3, u)); flash.material.opacity = 0.26 * fl; }
      } else if (type === 'beta') {
        var sx = OX + P[3 * e], sy = P[3 * e + 1], sz = P[3 * e + 2], es = 9 * clamp((u - 2.4) / 1.7, 0, 1), vis = U.sstep(2.2, 2.5, u) * (1 - U.sstep(4.0, 4.4, u));
        el.set(0, sx + dx * es, sy + dy * es, sz, 0.22 * Math.max(vis, 0.001), 0x4f86a8); el.done();
        for (k = 0; k < 6; k++) { var s2 = es - (k + 1) * 0.55; tr.set(k, sx + dx * s2, sy + dy * s2, sz, s2 > 0.5 && vis > 0 ? 0.16 * (1 - k / 6.5) * vis : 0.001, 0x4f86a8); }
        tr.done();
        var fb = U.sstep(2.3, 2.5, u) * (1 - U.sstep(2.5, 3.4, u));
        flash.visible = fb > 0.01; if (flash.visible) { flash.material.color.setHex(0xff9a8e); flash.position.set(sx, sy, sz); flash.scale.setScalar(0.7 + 1.1 * U.sstep(2.4, 3.3, u)); flash.material.opacity = 0.35 * fb; }
      } else {
        var hf = u < 4 ? 1 - U.sstep(2.5, 3.6, u) : U.sstep(6.8, 8.0, u);
        halo.visible = hf > 0.02; if (halo.visible) { halo.position.set(OX, 0, 0); halo.scale.setScalar(3.3 + 0.12 * Math.sin(TP * 3 * u)); halo.material.opacity = 0.09 * hf * (0.85 + 0.15 * Math.sin(TP * 3 * u)); }
        var hd = 2.0 + 2.2 * Math.max(0, u - 2.5), on = u > 2.5 && u < 5.8, fo = 1 - U.sstep(4.7, 5.6, u);
        W1.visible = W2.visible = on;
        if (on) {
          var ln = 3.0 * Math.min(1, (u - 2.5) / 0.6) + 0.001;
          W1.material.opacity = fo; W2.material.opacity = 0.2 * fo;
          setWave(W1, 28, OX, 0, 0, dx, dy, hd - ln, ln, 0.3, TAU / 0.95, TAU * 1.1 * u, 0.07, 2.75);
          setWave(W2, 28, OX, 0, 0, dx, dy, hd - ln, ln, 0.3, TAU / 0.95, TAU * 1.1 * u, 0.17, 2.75);
        }
        var ff = U.sstep(2.4, 2.5, u) * (1 - U.sstep(2.5, 3.3, u));
        flash.visible = ff > 0.01; if (flash.visible) { flash.position.set(OX, 0, 0); flash.scale.setScalar(2.8 + 1.6 * U.sstep(2.4, 3.3, u)); flash.material.opacity = 0.22 * ff; }
        for (k = 0; k < 6; k++) tr.set(k, 0, 0, 0, 0.001, GOLD); tr.done();
      }
    }
    tick(0);
    return { obj: g, r: 6.6, tick: tick, noSpin: true, fit: 2.8 };
  });

  /* ---------------------------------------------------------------- 2. halflife */
  LV3D.add('halflife', function (C, m) {
    var T = C.T, g = new T.Group(), PER = 10, rnd = U.rng(21), n = 64, i, j, ord = [], rd = [], dt = [];
    for (i = 0; i < n; i++) ord.push(i);
    for (i = n - 1; i > 0; i--) { j = Math.floor(rnd() * (i + 1)); var tmp = ord[i]; ord[i] = ord[j]; ord[j] = tmp; }
    var cnt = [32, 16, 8, 4], k = 0, r;
    for (i = 0; i < n; i++) rd[i] = 9;
    for (r = 0; r < 4; r++) for (j = 0; j < cnt[r]; j++) { rd[ord[k]] = r; dt[ord[k]] = 1.0 + 2.0 * r + rnd() * 0.5; k++; }
    var at = C.spheres(n, C.phong({ color: 0xffffff, shininess: 80, spec: 0x666666 }), [10, 8]), hl = C.spheres(n, C.basic({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false }), [10, 6]);
    g.add(hl); g.add(at);
    var OXG = -1.0, X = [], Y = [];
    for (i = 0; i < n; i++) { X.push(OXG + ((i % 8) - 3.5) * 1.0); Y.push((3.5 - Math.floor(i / 8)) * 1.0); }
    var BX = 4.6, BH = 7.0, BW = 0.5;
    var track = new T.Mesh(C.g(new T.BoxGeometry(BW, BH, 0.5)), C.phong({ color: 0xe6f2ed, transparent: true, opacity: 0.4, depthWrite: false }));
    track.position.set(BX, 0, 0); g.add(track);
    var te = C.boxEdges(BW, BH, 0.5, 0x6f8179, 0.7); te.position.set(BX, 0, 0); g.add(te);
    var fill = new T.Mesh(C.g(new T.BoxGeometry(BW * 0.82, 1, 0.38)), C.phong({ color: 0x2f9e6e, shininess: 60 })); fill.position.set(BX, 0, 0); g.add(fill);
    var tk = C.boxEdges(1, 0.001, 0.001, 0x3b4a45, 0.0), lv = [0.5, 0.25, 0.125, 0.0625], mk = C.cyls(4, C.basic({ color: 0x3b4a45, transparent: true, opacity: 0.6 }), 4);
    for (i = 0; i < 4; i++) { var yy = -BH / 2 + BH * lv[i]; mk.set(i, BX + 0.45, yy, 0.3, BX + 0.95, yy, 0.3, 0.035, 0xffffff); } mk.done(); g.add(mk);
    var ACT = 0x2f9e6e, DEAD = 0xb9c2be, WHITE = 0xf4fff9;
    function tick(t) {
      var u = ((t % PER) + PER) % PER, rem = 0, sv, f, c, sc, hs, pul;
      for (i = 0; i < n; i++) {
        sv = rd[i] < 9 ? U.sstep(dt[i], dt[i] + 0.4, u) : 0; sv *= 1 - U.sstep(9.0, 9.8, u);
        f = rd[i] < 9 ? Math.exp(-Math.pow((u - dt[i] - 0.18) / 0.22, 2)) : 0;
        pul = Math.sin(TAU * (u / PER * 2 + i * 0.137));
        c = mix(mix(ACT, DEAD, sv), WHITE, 0.7 * f);
        sc = (0.34 + 0.02 * pul * (1 - sv)) * (1 - 0.38 * sv) * (1 + 0.55 * f);
        at.set(i, X[i], Y[i], 0, sc, c);
        hs = (1 - sv) * (0.62 + 0.04 * pul) + 0.5 * f;
        hl.set(i, X[i], Y[i], 0, Math.max(hs, 0.001), mix(0x7fd6b0, 0xffffff, f));
        rem += 1 - sv;
      }
      at.done(); hl.done();
      var fr = rem / n; fill.scale.y = Math.max(BH * fr, 0.001); fill.position.y = -BH / 2 + BH * fr / 2;
    }
    tick(0);
    return { obj: g, r: 6.4, tick: tick, noSpin: true, fit: 2.55 };
  });

  /* ---------------------------------------------------------------- 3. fission */
  LV3D.add('fission', function (C, m) {
    var T = C.T, g = new T.Group(), PER = 9, TP = TAU / PER, rnd = U.rng(33), N = 34, P = fcc(N, 1.0, rnd), i, j;
    var ax = 0.88, ay = 0.47, al = Math.hypot(ax, ay); ax /= al; ay /= al;
    var proj = [], sgn = [], col = [];
    var ord = []; for (i = 0; i < N; i++) { ord.push(i); proj.push(P[3 * i] * ax + P[3 * i + 1] * ay); }
    ord.sort(function (a, b) { return proj[a] - proj[b]; });
    for (i = 0; i < N; i++) sgn[ord[i]] = i < 17 ? -1 : 1;
    for (i = 0; i < N; i++) col.push(rnd() < 0.5 ? RED : GRAY);
    var nm = C.spheres(N, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [12, 8]);
    var neu = C.spheres(4, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [12, 8]); g.add(nm); g.add(neu);
    var jf = [], jp = []; for (i = 0; i < N * 3; i++) { jf.push(TP * (2 + Math.floor(rnd() * 3))); jp.push(rnd() * 6.283); }
    var flash = glowSphere(C, 0xffe3a0, 0.3), f2 = glowSphere(C, 0xbfe3f5, 0.3); g.add(flash); g.add(f2);
    var tr = C.spheres(8, C.basic({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }), [8, 6]); g.add(tr);
    var ND = [[0.45, -0.89, 0.1], [-0.45, 0.89, 0.2], [0.25, 0.97, -0.3]];
    var STR = 0.62;
    function tick(t) {
      var u = ((t % PER) + PER) % PER, k, amp = 0.025, str, D = 0, vis, wob, p0, p1, p2, pa, ex, ey, ez, sx, sy, sz, fl;
      if (u < 7.6) vis = 1 - U.sstep(7.0, 7.6, u); else vis = U.sstep(8.0, 8.8, u);
      // wobble then stretch
      wob = U.sstep(1.9, 3.6, u);
      str = u < 3.6 ? STR * wob * (0.55 + 0.45 * Math.sin(TAU * 1.0 * (u - 1.9))) * wob : STR * (1 - U.sstep(3.6, 4.7, u));
      if (u < 3.6) str = Math.max(str, 0); if (u >= 3.6 && u < 3.62) str = STR;
      if (u > 3.0 && u < 3.6) str = STR * U.sstep(2.9, 3.6, u) + 0.07 * Math.sin(TAU * 1.5 * u) * (1 - U.sstep(2.9, 3.6, u));
      if (u >= 7.6) str = 0;
      amp += 0.03 * U.sstep(1.7, 3.0, u) * (u < 3.6 ? 1 : 0);
      if (u > 3.6 && u < 7.6) D = 5.4 * (1 - Math.pow(1 - clamp((u - 3.6) / 3.4, 0, 1), 2));
      for (i = 0; i < N; i++) {
        j = i * 3; p0 = P[j]; p1 = P[j + 1]; p2 = P[j + 2]; pa = p0 * ax + p1 * ay;
        ex = p0 + ax * pa * str - (p0 - ax * pa) * 0.22 * str; ey = p1 + ay * pa * str - (p1 - ay * pa) * 0.22 * str; ez = p2 * (1 - 0.22 * str);
        ex += sgn[i] * ax * D; ey += sgn[i] * ay * D;
        ex += amp * Math.sin(jf[j] * t + jp[j]); ey += amp * Math.sin(jf[j + 1] * t + jp[j + 1]); ez += amp * Math.sin(jf[j + 2] * t + jp[j + 2]);
        nm.set(i, ex, ey, ez, 0.5 * Math.max(vis, 0.001), col[i]);
      }
      nm.done();
      // incoming neutron
      var nx = -8.8 + 6.1 * clamp(u / 1.95, 0, 1), nv = U.sstep(0, 0.5, u) * (1 - U.sstep(1.9, 2.25, u));
      neu.set(0, nx, 0.25 * (1 - clamp(u / 1.95, 0, 1)), 0, 0.5 * Math.max(nv, 0.001), 0xa3aeaa);
      for (k = 0; k < 8; k++) { var xs = nx - (k + 1) * 0.7; tr.set(k, xs, 0.25 * (1 - clamp(u / 1.95, 0, 1)), 0, nv > 0.05 && u < 1.95 ? 0.22 * (1 - k / 9) : 0.001, 0x9aa5a1); }
      tr.done();
      // released neutrons
      var ne = clamp((u - 3.6) / 3.3, 0, 1), nd = 5.3 * (1 - Math.pow(1 - ne, 2)), nvv = u < 7.6 ? (u > 3.55 ? 1 - U.sstep(6.7, 7.5, u) : 0) : 0;
      for (k = 0; k < 3; k++) neu.set(k + 1, ND[k][0] * nd, ND[k][1] * nd, ND[k][2] * nd, 0.5 * Math.max(nvv, 0.001), 0xa3aeaa);
      neu.done();
      fl = U.sstep(3.55, 3.7, u) * (1 - U.sstep(3.7, 4.8, u));
      flash.visible = fl > 0.01; if (flash.visible) { flash.position.set(0, 0, 0); flash.scale.setScalar(2.4 + 4.6 * U.sstep(3.6, 4.8, u)); flash.material.opacity = 0.3 * fl; }
      var f3 = U.sstep(1.8, 1.95, u) * (1 - U.sstep(1.95, 2.8, u));
      f2.visible = f3 > 0.01; if (f2.visible) { f2.position.set(-2.8, 0, 0); f2.scale.setScalar(1.0 + 1.2 * U.sstep(1.9, 2.8, u)); f2.material.opacity = 0.35 * f3; }
    }
    tick(0);
    return { obj: g, r: 8.4, tick: tick, noSpin: true, fit: 3.0 };
  });

  /* ---------------------------------------------------------------- 4. spectrum */
  LV3D.add('spectrum', function (C, m) {
    var T = C.T, g = new T.Group(), root = new T.Group(); g.add(root); root.position.y = 1.1;
    var s = 5, h = s * 0.8660254, D = 2.6;
    var sh = new T.Shape(); sh.moveTo(0, h / 2); sh.lineTo(-s / 2, -h / 2); sh.lineTo(s / 2, -h / 2); sh.closePath();
    var pg = C.g(new T.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false })); pg.translate(0, 0, -D / 2);
    var prism = new T.Mesh(pg, C.m(new T.MeshPhongMaterial({ color: 0xcfe8ef, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide, shininess: 90, specular: new T.Color(0xffffff) })));
    root.add(prism);
    var eg = C.g(new T.EdgesGeometry(pg)), ed = new T.LineSegments(eg, C.m(new T.LineBasicMaterial({ color: 0x5d7b72, transparent: true, opacity: 0.7 }))); root.add(ed);
    // refraction (2D)
    var cols = [0xe0443a, 0xee8a2e, 0xe9c52f, 0x4cb35a, 0x3aa6c6, 0x4a6fd0, 0x8a5cc8], nn = [1.48, 1.51, 1.54, 1.58, 1.62, 1.65, 1.68];
    function refr(dx_, dy_, nx, ny, e) { var ci = -(nx * dx_ + ny * dy_), k = 1 - e * e * (1 - ci * ci), a = e * ci - Math.sqrt(Math.max(k, 0)); return [e * dx_ + a * nx, e * dy_ + a * ny]; }
    var nL = [-0.8660254, 0.5], nR = [0.8660254, 0.5], f = 0.45;
    var L0 = [-s / 2, -h / 2], A0 = [0, h / 2], R0 = [s / 2, -h / 2];
    var P1 = [L0[0] + f * (A0[0] - L0[0]), L0[1] + f * (A0[1] - L0[1])];
    var th = Math.asin(1.55 * 0.5), ang = -Math.PI / 6 + th, d0 = [Math.cos(ang), Math.sin(ang)];
    var S0 = [P1[0] - d0[0] * 7.5, P1[1] - d0[1] * 7.5], XS = 8.4, K = cols.length, paths = [], hits = [], i, k;
    for (i = 0; i < K; i++) {
      var t1 = refr(d0[0], d0[1], nL[0], nL[1], 1 / nn[i]);
      // intersect inner ray with right face
      var ex = A0[0] - P1[0], ey = A0[1] - P1[1], fx = R0[0] - A0[0], fy = R0[1] - A0[1], det = t1[0] * (-fy) - t1[1] * (-fx);
      var sI = (ex * (-fy) - ey * (-fx)) / det, P2 = [P1[0] + t1[0] * sI, P1[1] + t1[1] * sI];
      var t2 = refr(t1[0], t1[1], -nR[0], -nR[1], nn[i]), sE = (XS - P2[0]) / t2[0], H = [XS, P2[1] + t2[1] * sE];
      paths.push({ P2: P2, H: H, L1: Math.hypot(P1[0] - S0[0], P1[1] - S0[1]), L2: Math.hypot(P2[0] - P1[0], P2[1] - P1[1]), L3: Math.hypot(H[0] - P2[0], H[1] - P2[1]) }); hits.push(H);
    }
    // beams
    var beam = C.cyls(2, C.basic({ color: 0xffe9a0, transparent: true, opacity: 0.55, depthWrite: false }), 8); root.add(beam);
    beam.set(0, S0[0], S0[1], 0, P1[0], P1[1], 0, 0.2, 0xffe9a0); beam.set(1, S0[0], S0[1], 0, P1[0], P1[1], 0, 0.07, 0xfffdf0);
    var bi = 1;
    var rays = C.cyls(K * 2, C.basic({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }), 6); root.add(rays);
    for (i = 0; i < K; i++) {
      rays.set(2 * i, P1[0], P1[1], 0, paths[i].P2[0], paths[i].P2[1], 0, 0.045, cols[i]);
      rays.set(2 * i + 1, paths[i].P2[0], paths[i].P2[1], 0, paths[i].H[0], paths[i].H[1], 0, 0.06, cols[i]);
    }
    beam.done(); rays.done();
    // translucent fan
    var fv = [], fc = [], fi = [], c3 = new T.Color();
    fv.push(paths[0].P2[0], paths[0].P2[1], 0); fc.push(1, 1, 1);
    for (i = 0; i < K; i++) { fv.push(hits[i][0], hits[i][1], 0); c3.setHex(cols[i]); fc.push(c3.r, c3.g, c3.b); }
    for (i = 0; i < K - 1; i++) fi.push(0, i + 1, i + 2);
    var fg = C.g(new T.BufferGeometry()); fg.setAttribute('position', new T.Float32BufferAttribute(fv, 3)); fg.setAttribute('color', new T.Float32BufferAttribute(fc, 3)); fg.setIndex(fi);
    root.add(new T.Mesh(fg, C.m(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.2, depthWrite: false, side: T.DoubleSide }))));
    // screen with continuous rainbow band
    var sg = new T.Group(); sg.position.set(XS, 0, 0); sg.rotation.y = 0.85; root.add(sg);
    var yMin = hits[0][1], yMax = hits[K - 1][1], yc = (yMin + yMax) / 2, SH = Math.abs(yMax - yMin) + 3.2;
    var scr = new T.Mesh(C.g(new T.PlaneGeometry(3.4, SH)), C.m(new T.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }))); scr.position.y = yc; sg.add(scr);
    var se = C.line([-1.7, yc - SH / 2, 0, 1.7, yc - SH / 2, 0, 1.7, yc - SH / 2, 0, 1.7, yc + SH / 2, 0, 1.7, yc + SH / 2, 0, -1.7, yc + SH / 2, 0, -1.7, yc + SH / 2, 0, -1.7, yc - SH / 2, 0], 0x6f8179, 0.6); sg.add(se);
    var bv = [], bc = [], bi2 = [];
    for (i = 0; i < K; i++) { var hy = hits[i][1], hw = 0.75; bv.push(-hw, hy, 0.02, hw, hy, 0.02); c3.setHex(cols[i]); bc.push(c3.r, c3.g, c3.b, c3.r, c3.g, c3.b); }
    for (i = 0; i < K - 1; i++) bi2.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    var bg = C.g(new T.BufferGeometry()); bg.setAttribute('position', new T.Float32BufferAttribute(bv, 3)); bg.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); bg.setIndex(bi2);
    sg.add(new T.Mesh(bg, C.m(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, side: T.DoubleSide, depthWrite: false }))));
    // travelling light packets
    var NP = 3, pk = C.spheres(K * NP, C.basic({ color: 0xffffff }), [8, 6]); root.add(pk);
    var cc3 = new T.Color(), PERD = 6;
    function tick(t) {
      var u = (((t % PERD) + PERD) % PERD) / PERD, a, b, p, d, q, x, y, hw2;
      for (a = 0; a < K; a++) {
        p = paths[a]; var tot = p.L1 + p.L2 + p.L3;
        for (b = 0; b < NP; b++) {
          d = ((u + b / NP) % 1) * tot; var white = d < p.L1, r2 = 0.17;
          if (d < p.L1) { q = d / p.L1; x = S0[0] + (P1[0] - S0[0]) * q; y = S0[1] + (P1[1] - S0[1]) * q; if (a !== 3) r2 = 0.001; }
          else if (d < p.L1 + p.L2) { q = (d - p.L1) / p.L2; x = P1[0] + (p.P2[0] - P1[0]) * q; y = P1[1] + (p.P2[1] - P1[1]) * q; }
          else { q = (d - p.L1 - p.L2) / p.L3; x = p.P2[0] + (p.H[0] - p.P2[0]) * q; y = p.P2[1] + (p.H[1] - p.P2[1]) * q; hw2 = 1 - U.sstep(0.9, 1, q); r2 *= hw2 + 0.001; }
          pk.set(a * NP + b, x, y, 0, r2, white ? 0xf2c94c : cols[a]);
        }
      }
      pk.done();
    }
    tick(0);
    return { obj: g, r: 9.8, tick: tick, noSpin: true, fit: 2.4 };
  });

  /* ---------------------------------------------------------------- 5. emission */
  LV3D.add('emission', function (C, m) {
    var T = C.T, g = new T.Group(), tilt = new T.Group(); g.add(tilt); tilt.rotation.x = -1.05;
    var sh = (m.shells && m.shells.length ? m.shells : [2, 8, 1]).slice(0, 4), ns = sh.length, PER = 9, i, k, j;
    var PCOL = hx(m.color || '#e8a317'), BLUE = 0x4f86a8, RR = [], MM = [3, 2, 1, 1, 1];
    for (i = 0; i <= ns; i++) RR.push(2.0 + 1.55 * i);
    // nucleus
    var rnd = U.rng(8), np = fcc(7, 0.78, rnd), nuc = C.spheres(7, C.phong({ color: 0xffffff, shininess: 70 }), [12, 8]);
    for (i = 0; i < 7; i++) nuc.set(i, np[3 * i], np[3 * i + 1], np[3 * i + 2], 0.39, i % 2 ? GRAY : RED); nuc.done(); tilt.add(nuc);
    // rings
    for (i = 0; i <= ns; i++) {
      var ring = new T.Mesh(C.g(new T.TorusGeometry(RR[i], 0.024, 6, 90)), C.basic({ color: 0x3b4a45, transparent: true, opacity: i === ns ? 0.16 : 0.42, depthWrite: false })); tilt.add(ring);
    }
    var tot = 0; for (i = 0; i < ns; i++) tot += sh[i];
    var ES = C.spheres(tot, C.phong({ color: 0xffffff, shininess: 90, spec: 0x777777 }), [14, 10]); tilt.add(ES);
    var ring_of = [], th0 = [], idx = 0;
    for (i = 0; i < ns; i++) for (k = 0; k < sh[i]; k++) { ring_of.push(i); th0.push(TAU * k / sh[i] + i * 0.6); idx++; }
    var jmp = tot - 1, vr = ns - 1, mj = MM[vr], halo = glowSphere(C, PCOL, 0.28); tilt.add(halo);
    var W1 = C.cyls(30, C.basic({ color: PCOL, transparent: true, opacity: 1 }), 5), W2 = C.cyls(30, C.basic({ color: PCOL, transparent: true, opacity: 0.2, depthWrite: false }), 5); tilt.add(W1); tilt.add(W2);
    var tE = 5.0; th0[jmp] = 0.5 - TAU * mj * tE / PER; var aE = th0[jmp] + TAU * mj * tE / PER, cdx = Math.cos(aE), cdy = Math.sin(aE);
    function tick(t) {
      var u = ((t % PER) + PER) % PER, ang, rad, c, ex, ey;
      var up = U.sstep(1.8, 2.8, u) * (1 - U.sstep(4.4, 5.2, u));
      for (i = 0; i < tot; i++) {
        if (i === jmp) {
          ang = th0[i] + TAU * mj * u / PER; rad = RR[vr] + (RR[ns] - RR[vr]) * up; c = mix(BLUE, PCOL, up);
          ES.set(i, Math.cos(ang) * rad, Math.sin(ang) * rad, 0, 0.27 + 0.03 * up, c);
          ex = Math.cos(ang) * rad; ey = Math.sin(ang) * rad;
        } else { ang = th0[i] + TAU * MM[ring_of[i]] * u / PER; rad = RR[ring_of[i]]; ES.set(i, Math.cos(ang) * rad, Math.sin(ang) * rad, 0, 0.27, BLUE); }
      }
      ES.done();
      var hv = up * (1 - 0.0); halo.visible = hv > 0.02; if (halo.visible) { halo.position.set(ex, ey, 0); halo.scale.setScalar(0.5 + 0.14 * Math.sin(TAU * 3 * u / PER * 3)); halo.material.opacity = 0.3 * hv; }
      var on = u > tE && u < 8.6;
      W1.visible = W2.visible = on;
      if (on) {
        var hd = RR[vr] + 4.2 * (u - tE) , ln = 3.1 * Math.min(1, (u - tE) / 0.5) + 0.001, fo = 1 - U.sstep(7.4, 8.4, u);
        W1.material.opacity = fo; W2.material.opacity = 0.2 * fo;
        setWave(W1, 30, 0, 0, 0, cdx, cdy, hd - ln, ln, 0.3, TAU / 1.0, TAU * 1.3 * u, 0.065, 0);
        setWave(W2, 30, 0, 0, 0, cdx, cdy, hd - ln, ln, 0.3, TAU / 1.0, TAU * 1.3 * u, 0.16, 0);
      }
    }
    tick(0);
    return { obj: g, r: RR[ns] + 2.2, tick: tick, noSpin: true, fit: 2.7 };
  });

  /* ---------------------------------------------------------------- 6. geiger */
  LV3D.add('geiger', function (C, m) {
    var T = C.T, g = new T.Group(), PER = 8, R = 2.5, XL = -6, XR = 5, i, k, rnd = U.rng(17);
    var metal = C.phong({ color: 0x9fb0aa, transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false, shininess: 80 });
    var shell = new T.Mesh(C.g(new T.CylinderGeometry(R, R, XR - XL, 32, 1, true)), metal); shell.rotation.z = Math.PI / 2; shell.position.x = (XL + XR) / 2; g.add(shell);
    var gas = new T.Mesh(C.g(new T.CylinderGeometry(R * 0.97, R * 0.97, XR - XL, 28, 1, false)), C.basic({ color: 0x9fd6c8, transparent: true, opacity: 0.1, depthWrite: false })); gas.rotation.z = Math.PI / 2; gas.position.x = (XL + XR) / 2; g.add(gas);
    var capm = C.phong({ color: 0x7f918b, shininess: 60 });
    var cap = new T.Mesh(C.g(new T.CylinderGeometry(R + 0.12, R + 0.12, 0.5, 32)), capm); cap.rotation.z = Math.PI / 2; cap.position.x = XR + 0.25; g.add(cap);
    var fl = new T.Mesh(C.g(new T.TorusGeometry(R + 0.06, 0.14, 8, 40)), capm); fl.rotation.y = Math.PI / 2; fl.position.x = XL; g.add(fl);
    var win = new T.Mesh(C.g(new T.CircleGeometry(R, 32)), C.m(new T.MeshPhongMaterial({ color: 0xf0dd9a, transparent: true, opacity: 0.5, side: T.DoubleSide, depthWrite: false }))); win.rotation.y = Math.PI / 2; win.position.x = XL; g.add(win);
    var bands = C.cyls(2, capm, 24); bands.set(0, XL - 0.05, 0, 0, XL + 0.12, 0, 0, R + 0.1, 0x8da09a); bands.set(1, XR - 0.3, 0, 0, XR, 0, 0, R + 0.1, 0x8da09a); bands.done();
    // wire and lead
    var LX = 7.3, CY = 5.0, wireC = C.phong({ color: 0xc9a227, shininess: 90 }), wire = C.cyls(3, wireC, 8);
    wire.set(0, XL + 0.5, 0, 0, LX, 0, 0, 0.07, 0xc9a227); wire.set(1, LX, 0, 0, LX, CY, 0, 0.07, 0xc9a227); wire.set(2, LX, CY, 0, LX + 0.4, CY, 0, 0.07, 0xc9a227); wire.done(); g.add(wire);
    var box = new T.Mesh(C.g(new T.BoxGeometry(3.0, 1.9, 1.5)), C.phong({ color: 0x3b4a45, shininess: 40 })); box.position.set(LX + 0.4 + 1.5, CY, 0); g.add(box);
    var lamp = new T.Mesh(C.g(new T.SphereGeometry(0.42, 16, 12)), C.basic({ color: 0x5a6a64 })); lamp.position.set(LX + 1.9, CY, 0.9); g.add(lamp);
    var lh = glowSphere(C, 0xffd24a, 0.3); lh.position.copy(lamp.position); g.add(lh);
    var winY = 1.0, ENT = -10, STOP = 0.2, NP = 9;
    // gas atoms
    var NG = 40, GP = [], gs = C.spheres(NG, C.basic({ color: 0xffffff, transparent: true, opacity: 0.45, depthWrite: false }), [8, 6]); g.add(gs);
    for (i = 0; i < NG; i++) { var r0 = Math.sqrt(rnd()) * (R - 0.35), a0 = rnd() * TAU; GP.push([XL + 0.6 + rnd() * (XR - XL - 1.2), Math.cos(a0) * r0, Math.sin(a0) * r0, TAU * (1 + Math.floor(rnd() * 2)) / PER, rnd() * 6.28]); }
    var part = C.spheres(1, C.phong({ color: 0xffffff, shininess: 80 }), [12, 8]); g.add(part);
    var ptr = C.spheres(6, C.basic({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }), [8, 6]); g.add(ptr);
    var el = C.spheres(NP, C.basic({ color: 0xffffff }), [8, 6]), io = C.spheres(NP, C.basic({ color: 0xffffff }), [8, 6]); g.add(el); g.add(io);
    var pulse = C.spheres(1, C.basic({ color: 0xffffff }), [10, 8]), pg = C.spheres(1, C.basic({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), [10, 8]); g.add(pulse); g.add(pg);
    var av = glowSphere(C, 0xffd24a, 0.3); g.add(av);
    var T0 = 0.5, T1 = 1.5, T2 = 2.9; // start, window, stop
    var PX = [], pairT = []; for (i = 0; i < NP; i++) { PX.push(XL + 0.5 + i * (STOP - XL - 0.5) / (NP - 1)); }
    var pathA = LX - (-1.6), pathB = CY, pathL = pathA + pathB, v = 6.5, tP = 3.1, tArr = tP + pathL / v;
    function tick(t) {
      var u = ((t % PER) + PER) % PER, x, q, s, vis, fo, ph;
      for (i = 0; i < NG; i++) { var G = GP[i]; gs.set(i, G[0] + 0.12 * Math.sin(G[3] * t + G[4]), G[1] + 0.12 * Math.sin(G[3] * t * 1 + G[4] * 2), G[2] + 0.12 * Math.cos(G[3] * t + G[4]), 0.09, 0x8fb8ab); }
      gs.done();
      // particle
      q = clamp((u - T0) / (T2 - T0), 0, 1); x = ENT + (STOP - ENT) * q;
      var py = x < XL ? winY : winY, pv = (u > T0 - 0.2 && u < T2 + 0.4) ? U.sstep(T0 - 0.2, T0 + 0.1, u) * (1 - U.sstep(T2, T2 + 0.4, u)) : 0;
      part.set(0, x, py, 0, 0.24 * Math.max(pv, 0.001), 0xd65a4f); part.done();
      for (k = 0; k < 6; k++) { var xx = x - (k + 1) * 0.55; ptr.set(k, xx, py, 0, pv > 0.05 ? 0.15 * (1 - k / 6.5) * pv : 0.001, 0xd65a4f); } ptr.done();
      // ion pairs
      var gl = 1 - U.sstep(5.4, 6.4, u);
      for (i = 0; i < NP; i++) {
        var te = T0 + (PX[i] - ENT) / (STOP - ENT) * (T2 - T0), born = U.sstep(te, te + 0.15, u) * gl, mv = U.sstep(T2 - 0.2, T2 + 0.9, u), rr = born > 0.01 ? 0.1 * born : 0.001;
        el.set(i, PX[i] + 0.12 * mv, py + (0.12 - py) * mv, 0.12 * Math.sin(i), rr, 0x4f86a8);
        io.set(i, PX[i] - 0.1 + 0.1 * Math.sin(i) * mv, py + (R - 0.35 - py) * mv * 0.3, -0.12, rr, 0xd65a4f);
      }
      el.done(); io.done();
      // avalanche flash on the wire
      var fa = U.sstep(T2 + 0.15, T2 + 0.3, u) * (1 - U.sstep(T2 + 0.3, T2 + 1.1, u));
      av.visible = fa > 0.01; if (av.visible) { av.position.set(-1.6, 0, 0); av.scale.setScalar(0.5 + 1.2 * U.sstep(T2 + 0.2, T2 + 1.1, u)); av.material.opacity = 0.35 * fa; }
      // pulse along wire and lead
      var pr = (u - tP) * v, pvv = (pr > 0 && pr < pathL) ? 1 : 0, px, pyy;
      if (pr < pathA) { px = -1.6 + pr; pyy = 0; } else { px = LX; pyy = pr - pathA; }
      pulse.set(0, px, pyy, 0, pvv ? 0.2 : 0.001, 0xffd24a); pg.set(0, px, pyy, 0, pvv ? 0.45 : 0.001, 0xffd24a); pulse.done(); pg.done();
      var lo = U.sstep(tArr, tArr + 0.1, u) * (1 - U.sstep(tArr + 0.5, tArr + 1.4, u));
      lamp.material.color.setHex(mix(0x5a6a64, 0xffd24a, lo)); lh.visible = lo > 0.02; if (lh.visible) { lh.scale.setScalar(0.7 + 0.5 * lo); lh.material.opacity = 0.35 * lo; }
    }
    tick(0);
    return { obj: g, r: 9.6, tick: tick, noSpin: true, fit: 3.35 };
  });

  /* ---------------------------------------------------------------- 7. ph_scale */
  LV3D.add('ph_scale', function (C, m) {
    var T = C.T, g = new T.Group(), val = clamp(m.value === undefined ? 7 : +m.value, 0, 14), PER = 9, i;
    var stops = [[0, 0xd9443a], [3, 0xec8a34], [5.2, 0xe8c63a], [7, 0x4cb06a], [10, 0x3f8fc4], [14, 0x8a5cc8]];
    function pc(v) { for (var k = 1; k < stops.length; k++) if (v <= stops[k][0]) return mix(stops[k - 1][1], stops[k][1], (v - stops[k - 1][0]) / (stops[k][0] - stops[k - 1][0])); return stops[stops.length - 1][1]; }
    var bg = C.g(new T.BoxGeometry(0.94, 1.1, 1.3)), seg = [], lab = [], X0 = -7;
    for (i = 0; i <= 14; i++) {
      var mesh = new T.Mesh(bg, C.phong({ color: pc(i), shininess: 60 })); mesh.position.set(X0 + i, 0, 0); g.add(mesh); seg.push(mesh);
      var sp = spriteText(C, '' + i, 0, '600 64px sans-serif', '#3b4a45', 128, 128); sp.position.set(X0 + i, -1.25, 0.4); sp.scale.set(0.78, 0.78, 1); g.add(sp); lab.push(sp);
    }
    var words = [['acidic', -4.5], ['neutral', 0], ['basic', 4.5]];
    for (i = 0; i < 3; i++) { var w = spriteText(C, words[i][0], 0, '500 38px sans-serif', '#6f8179', 256, 64); w.position.set(words[i][1], -2.3, 0.4); w.scale.set(2.6, 0.65, 1); g.add(w); }
    var pin = new T.Group(); g.add(pin);
    var cone = new T.Mesh(C.g(new T.ConeGeometry(0.34, 0.9, 20)), C.phong({ color: 0x3b4a45, shininess: 70 })); cone.rotation.z = Math.PI; cone.position.y = 0.45; pin.add(cone);
    var ball = new T.Mesh(C.g(new T.SphereGeometry(0.34, 18, 14)), C.phong({ color: 0x3b4a45, shininess: 90 })); ball.position.y = 1.0; pin.add(ball);
    var stem = new T.Mesh(C.g(new T.CylinderGeometry(0.05, 0.05, 1.2, 8)), C.phong({ color: 0x3b4a45 })); stem.position.y = 1.55; pin.add(stem);
    var start = val < 7 ? 14 : 0, tcol = new T.Color();
    function pos(u) {
      var x;
      if (u < 0.6) x = start;
      else if (u < 7.2) { var tau = (u - 0.6) * 0.85, f = 1 - Math.exp(-3.2 * tau) * (Math.cos(4.6 * tau) + (3.2 / 4.6) * Math.sin(4.6 * tau)); x = start + (val - start) * f; }
      else x = val + (start - val) * U.sstep(7.2, 8.7, u);
      return x;
    }
    function tick(t) {
      var u = ((t % PER) + PER) % PER, x = clamp(pos(u), -0.6, 14.6), k, d, l;
      pin.position.set(X0 + x, 0.9, 0.0);
      for (k = 0; k <= 14; k++) {
        d = k - x; l = Math.exp(-d * d / 1.1);
        seg[k].position.y = 0.32 * l; seg[k].scale.y = 1 + 0.0 * l;
        lab[k].scale.setScalar(0.78 + 0.34 * l); lab[k].material.opacity = 0.6 + 0.4 * l;
      }
      pin.position.y = 0.9 + 0.32 * Math.exp(-0.0);
    }
    tick(0);
    return { obj: g, r: 8.4, tick: tick, noSpin: true, fit: 2.55 };
  });

  /* ---------------------------------------------------------------- 8. periodic */
  var SYM = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
  function cell(z) { // z: 1..118 -> [col,row] or null (f-block)
    if (z === 1) return [1, 1]; if (z === 2) return [18, 1];
    if (z <= 4) return [z - 2, 2]; if (z <= 10) return [z + 8, 2];
    if (z <= 12) return [z - 10, 3]; if (z <= 18) return [z, 3];
    if (z <= 36) return [z - 18, 4]; if (z <= 54) return [z - 36, 5];
    if (z <= 56) return [z - 54, 6]; if (z <= 71) return null; if (z <= 86) return [z - 68, 6];
    if (z <= 88) return [z - 86, 7]; if (z <= 103) return null; return [z - 100, 7];
  }
  LV3D.add('periodic', function (C, m) {
    var T = C.T, g = new T.Group(), PER = 8, i, k, tiles = [], hs = (m.highlight || (m.group || m.period ? [] : ['Na']));
    var BASE = 0xe6f2ed, TINT = { s: 0xe8a89f, p: 0x9fc3dc, d: 0xbfa6e0 }, STR = { s: 0xd65a4f, p: 0x4f86a8, d: 0x8e6cc6 };
    function blk(c) { return c <= 2 ? 's' : c <= 12 ? 'd' : 'p'; }
    var sp = new T.Shape(), w = 0.46, rr = 0.12; // rounded square 0.92
    sp.moveTo(-w + rr, -w); sp.lineTo(w - rr, -w); sp.quadraticCurveTo(w, -w, w, -w + rr); sp.lineTo(w, w - rr); sp.quadraticCurveTo(w, w, w - rr, w); sp.lineTo(-w + rr, w); sp.quadraticCurveTo(-w, w, -w, w - rr); sp.lineTo(-w, -w + rr); sp.quadraticCurveTo(-w, -w, -w + rr, -w);
    var tg = C.g(new T.ExtrudeGeometry(sp, { depth: 0.2, bevelEnabled: false, curveSegments: 3 })); tg.translate(0, 0, -0.1);
    for (z = 1; z <= 118; z++) { var cc = cell(z); if (cc) tiles.push({ z: z, sym: SYM[z - 1], c: cc[0], r: cc[1] }); }
    var z; var n = tiles.length, inst = new T.InstancedMesh(tg, C.phong({ color: 0xffffff, shininess: 40, spec: 0x2a302e }), n);
    inst.frustumCulled = false; inst.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(inst);
    var O = new T.Object3D(), col = new T.Color(), cxo = -8.5, cyo = 3.0, hl = [];
    for (i = 0; i < n; i++) {
      var tl = tiles[i], b = blk(tl.c), on = hs.indexOf(tl.sym) >= 0 || (m.group && tl.c === m.group) || (m.period && tl.r === m.period);
      tl.x = cxo + (tl.c - 1); tl.y = cyo - (tl.r - 1); tl.b = b; tl.base = mix(BASE, TINT[b], 0.62); tl.on = !!on;
      O.position.set(tl.x, tl.y, 0); O.scale.set(1, 1, 1); O.updateMatrix(); inst.setMatrixAt(i, O.matrix); inst.setColorAt(i, col.setHex(tl.base));
      if (on) {
        var halo = new T.Mesh(tg, C.basic({ color: STR[b], transparent: true, opacity: 0.2, depthWrite: false })); halo.position.set(tl.x, tl.y, -0.12); halo.scale.set(1.5, 1.5, 0.3); halo.visible = false; g.add(halo);
        var spr = spriteText(C, tl.sym, 0, '700 70px sans-serif', '#ffffff', 128, 128); spr.scale.set(0.85, 0.85, 1); spr.position.set(tl.x, tl.y, 0.2); spr.visible = false; g.add(spr);
        tl.halo = halo; tl.spr = spr; tl.idx = hl.length; hl.push(tl);
      }
    }
    inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
    var sgm = 0.07;
    function tick(t) {
      var u = ((t % PER) + PER) % PER, j, tl2, lf, s;
      for (j = 0; j < hl.length; j++) {
        tl2 = hl[j]; var dl = 0.1 * (tl2.idx % 9) * 0.5 + 0.04 * Math.floor(tl2.idx / 9);
        lf = U.sstep(0.4 + dl, 1.6 + dl, u) * (1 - U.sstep(6.7 + dl, 7.9 + dl > 8 ? 7.95 : 7.9 + dl, u));
        s = 1 + 0.12 * lf;
        O.position.set(tl2.x, tl2.y, 1.0 * lf); O.scale.set(s, s, 1 + 1.6 * lf); O.updateMatrix(); inst.setMatrixAt(tiles.indexOf(tl2), O.matrix);
        inst.setColorAt(tiles.indexOf(tl2), col.setHex(mix(tl2.base, STR[tl2.b], lf)));
        tl2.halo.visible = lf > 0.03; tl2.halo.material.opacity = 0.24 * lf * (0.8 + 0.2 * Math.sin(TAU * 2 * u / PER)); tl2.halo.scale.setScalar(1.35 + 0.15 * lf);
        tl2.spr.visible = lf > 0.05; tl2.spr.position.z = 0.1 + 1.0 * lf + 0.35; tl2.spr.material.opacity = lf;
      }
      inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true;
    }
    tick(0);
    return { obj: g, r: 9.4, tick: tick, noSpin: true, fit: 2.85 };
  });
})();
(function () {
  var U = LV3D.util, TAU = Math.PI * 2, ss = U.sstep;
  var FOREST = 0x00664a, KELLY = 0x2f9e6e, GOLD = 0xc9a227, SLATE = 0x3b4a45, BLUE = 0x4f86a8, RED = 0xd65a4f, VIOLET = 0x8e6cc6, LIME = 0x57b36a;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) {
    var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return (((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t));
  }
  function frac(x) { return x - Math.floor(x); }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function bez3(a, c, b, f) { var g = 1 - f; return [g * g * a[0] + 2 * g * f * c[0] + f * f * b[0], g * g * a[1] + 2 * g * f * c[1] + f * f * b[1], g * g * a[2] + 2 * g * f * c[2] + f * f * b[2]]; }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }

  /* ------------------------------------------------------------ label sprite (short molecule names) */
  function label(C, txt, color, h, wrap) {
    var T = C.T, cv = document.createElement('canvas'), cx = cv.getContext('2d'), fs = 46, font = 'bold ' + fs + 'px "Segoe UI",Arial,sans-serif';
    var lines = [txt], li, sp0;
    if (wrap && txt.length > 9 && txt.indexOf(' ') > 0) {
      var mid = txt.length / 2, best = -1, q;
      for (q = 0; q < txt.length; q++) if (txt.charAt(q) === ' ' && (best < 0 || Math.abs(q - mid) < Math.abs(best - mid))) best = q;
      lines = [txt.slice(0, best), txt.slice(best + 1)];
    }
    cx.font = font;
    var w = 0; for (li = 0; li < lines.length; li++) w = Math.max(w, Math.ceil(cx.measureText(lines[li]).width));
    w += 26; var ht = 72 * lines.length - (lines.length - 1) * 14;
    cv.width = w; cv.height = ht;
    cx.font = font; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
    for (li = 0; li < lines.length; li++) {
      var ly = 36 + li * 58 + 2;
      cx.lineWidth = 9; cx.strokeStyle = 'rgba(255,255,255,0.93)'; cx.strokeText(lines[li], w / 2, ly);
      cx.fillStyle = color || '#3b4a45'; cx.fillText(lines[li], w / 2, ly);
    }
    var tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    C.m({ dispose: function () { tex.dispose(); } });
    var mat = C.m(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    var sp = new T.Sprite(mat); sp.renderOrder = 10;
    sp.userData.w = h * w / 72; sp.userData.h = h * ht / 72;
    sp.scale.set(sp.userData.w, sp.userData.h, 1);
    return sp;
  }
  function fitLabel(sp, maxW) { var k = Math.min(1, maxW / sp.userData.w); sp.scale.set(sp.userData.w * k, sp.userData.h * k, 1); return sp.userData.w * k; }

  /* ------------------------------------------------------------ catmull-rom through points (no allocation) */
  function cr(P, closed, n, s, out) {
    var segs = closed ? n : n - 1, i, f, i0, i1, i2, i3, a, b, c, d, f2, f3, k;
    if (closed) s = ((s % segs) + segs) % segs; else s = clamp(s, 0, segs);
    i = Math.floor(s); if (i >= segs) i = segs - 1; f = s - i;
    if (closed) { i0 = (i - 1 + n) % n; i1 = i % n; i2 = (i + 1) % n; i3 = (i + 2) % n; }
    else { i0 = Math.max(i - 1, 0); i1 = i; i2 = i + 1; i3 = Math.min(i + 2, n - 1); }
    a = P[i0]; b = P[i1]; c = P[i2]; d = P[i3]; f2 = f * f; f3 = f2 * f;
    for (k = 0; k < 3; k++) out[k] = 0.5 * ((2 * b[k]) + (-a[k] + c[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * f3);
  }

  /* ============================================================ 1. pathway_flow */
  var DEF = {
    linear: ['Glucose', 'G6P', 'F6P', 'FBP', 'G3P', 'PEP', 'Pyruvate'],
    tca: ['Citrate', 'Isocitrate', 'α-KG', 'Succ-CoA', 'Succinate', 'Fumarate', 'Malate', 'OAA'],
    calvin: ['RuBP', '3-PGA', '1,3-BPG', 'G3P', 'Ru5P'],
    glyoxylate: ['Citrate', 'Isocitrate', 'Glyoxylate', 'Malate', 'OAA'],
    urea: ['Carbamoyl-P', 'Citrulline', 'Arg-succinate', 'Arginine', 'Ornithine']
  };
  var DEFCAR = {
    tca: [{ at: 0, label: 'Acetyl-CoA', dir: 'in' }, { at: 2, label: 'CO2', dir: 'out' }, { at: 2, label: 'NADH', dir: 'out' }, { at: 3, label: 'CO2', dir: 'out' }, { at: 3, label: 'NADH', dir: 'out' }, { at: 4, label: 'GTP', dir: 'out' }, { at: 5, label: 'FADH2', dir: 'out' }, { at: 7, label: 'NADH', dir: 'out' }],
    calvin: [{ at: 0, label: 'CO2', dir: 'in' }, { at: 2, label: 'ATP', dir: 'in' }, { at: 3, label: 'NADPH', dir: 'in' }]
  };
  function carCol(l) {
    var u = String(l).toUpperCase();
    if (/^(ATP|ADP|GTP|GDP|E-|HV|Hν|AMP|ACETYL)/.test(u) || u === 'Hν') return GOLD;
    if (/^NAD/.test(u)) return BLUE;
    if (/^(FAD|Q)/.test(u)) return VIOLET;
    if (u.indexOf('CO2') >= 0) return 0x7a8680;
    if (u.indexOf('H+') >= 0) return RED;
    if (u.indexOf('H2O') >= 0 || u === 'O2' || u === 'N2') return 0x7fb6d6;
    if (/^(PI|PPI|P)$/.test(u)) return 0xd98e3f;
    return LIME;
  }

  LV3D.add('pathway_flow', function (C, m) {
    var T = C.T, g = new T.Group(), i, j, k, q;
    var steps = (m.steps || m.nodes || m.path || m.states || DEF[m.cycle] || DEF.linear).slice(0, 12).map(String);
    if (steps.length < 2) steps.push('B');
    var N = steps.length, mode = m.mode;
    if (['linear', 'cycle', 'cascade', 'branch'].indexOf(mode) < 0) mode = (m.cycle || m.states || m.spiral) ? 'cycle' : 'linear';
    if (mode === 'branch' && N < 4) mode = 'linear';
    var spiral = !!m.spiral && mode === 'cycle';
    var hl = typeof m.highlight === 'number' ? m.highlight : -1;
    var hstep = typeof m.highlight_step === 'number' ? m.highlight_step | 0 : -1;            // reaction step (arrow from node i to i+1) that glows
    var inh = m.inhibit && typeof m.inhibit === 'object' ? { at: m.inhibit.at | 0, label: String(m.inhibit.label || ''), from: typeof m.inhibit.from === 'number' ? m.inhibit.from | 0 : -1 } : null;
    // carriers
    var carr = [], cin = m.carriers || DEFCAR[m.cycle] || [];
    for (i = 0; i < cin.length; i++) {
      var ci = cin[i];
      if (typeof ci === 'string') carr.push({ at: clamp(Math.round((i + 1) * (N - 1) / (cin.length + 1)), 0, N - 1), label: ci, dir: i % 2 ? 'in' : 'out' });
      else carr.push({ at: clamp(ci.at | 0, 0, N - 1), label: String(ci.label || ''), dir: ci.dir === 'in' ? 'in' : 'out' });
    }
    carr = carr.slice(0, 8);

    // ---- layout
    var DP = [];
    function helix(ii) { var a = Math.PI * 0.5 + TAU * 1.35 * ii / (N - 1), rr = 3.6 - 1.3 * ii / (N - 1); return [rr * Math.cos(a), 3.0 - 6.0 * ii / (N - 1), rr * Math.sin(a)]; }
    var NP = [], RO = [], hasRO = false, h = 0, aN = 0, bN = 0, ang;
    if (mode === 'linear' || mode === 'cascade') {
      for (i = 0; i < N; i++) {
        if (mode === 'linear') { var sp = Math.min(2.5, 12.6 / (N - 1)); NP.push([(i - (N - 1) / 2) * sp, 0.9 * Math.sin(i * 0.95 + 0.5), 0.8 * Math.cos(i * 0.95 + 0.2)]); }
        else NP.push([-5.9 + 11.8 * i / (N - 1), 3.0 - 6.0 * i / (N - 1), 0.5 * Math.sin(i * 0.9)]);
      }
    } else if (mode === 'cycle') {
      hasRO = true;
      for (i = 0; i < N; i++) {
        if (!spiral) { ang = Math.PI / 2 - TAU * i / N; NP.push([4.3 * Math.cos(ang), 3.1 * Math.sin(ang), 0.9 * Math.cos(ang * 1.0 + 1.2)]); RO.push([Math.cos(ang), Math.sin(ang), 0]); }
        else { NP.push(helix(i)); ang = Math.PI * 0.5 + TAU * 1.35 * i / (N - 1); RO.push([Math.cos(ang), 0, Math.sin(ang)]); }
      }
      if (spiral) for (i = 0; i <= (N - 1) * 4; i++) DP.push(helix(i / 4));
    } else { // branch
      h = hl >= 1 && hl <= N - 3 ? hl : Math.max(1, Math.min(N - 3, Math.floor((N - 1) / 2)));
      var rN = N - 1 - h; aN = Math.ceil(rN / 2); bN = rN - aN;
      var xb = -1.2, spm = Math.min(2.4, 5.2 / h), spb = Math.min(2.3, 6.2 / Math.max(aN, bN));
      for (i = 0; i <= h; i++) NP.push([xb - (h - i) * spm, 0.35 * Math.sin(i * 1.1), 0.2 * Math.cos(i)]);
      for (j = 1; j <= aN; j++) NP.push([xb + j * spb, Math.min(3.3, 0.6 + 1.05 * j), -0.5]);
      for (j = 1; j <= bN; j++) NP.push([xb + j * spb, -Math.min(3.3, 0.6 + 1.05 * j), 0.5]);
    }
    // ---- paths and routes
    var paths = [], routes = [];
    function mkPath(pts, closed, Q) { return { P: pts, closed: closed, n: pts.length, segs: closed ? pts.length : pts.length - 1, Q: Q || 1 }; }
    var ids, pid = [];
    if (mode !== 'branch') {
      paths.push(spiral ? mkPath(DP, false, 4) : mkPath(NP, mode === 'cycle', 1));
      ids = []; for (i = 0; i < N; i++) ids.push(i);
      routes.push({ ids: ids, L: paths[0].segs / paths[0].Q, pa: 0, pb: 0, off: 0 });
    } else {
      paths.push(mkPath(NP.slice(0, h + 1), false));
      var pa = [NP[h]], ia = [], ib = [], pb = [NP[h]];
      for (j = 1; j <= aN; j++) { pa.push(NP[h + j]); ia.push(h + j); }
      for (j = 1; j <= bN; j++) { pb.push(NP[h + aN + j]); ib.push(h + aN + j); }
      paths.push(mkPath(pa, false)); var base = []; for (i = 0; i <= h; i++) base.push(i);
      routes.push({ ids: base.concat(ia), L: h + aN, pa: 0, pb: 1, off: h });
      if (bN > 0) { paths.push(mkPath(pb, false)); routes.push({ ids: base.concat(ib), L: h + bN, pa: 0, pb: 2, off: h }); }
    }
    function routePos(r, s, out) {
      var R = routes[r], P0 = paths[R.pa];
      if (s <= R.off || R.pb === R.pa) cr(P0.P, P0.closed, P0.n, s * P0.Q, out);
      else { var P1 = paths[R.pb]; cr(P1.P, false, P1.n, s - R.off, out); }
    }
    // ---- node side / label geometry
    var tan = [], sideC = [], labP = [], lab = [], carrS = [];
    var tmpv = [0, 0, 0];
    for (i = 0; i < N; i++) {
      var pm = NP[Math.max(i - 1, 0)], pp = NP[Math.min(i + 1, N - 1)];
      tan.push(nrm([pp[0] - pm[0], pp[1] - pm[1], pp[2] - pm[2]]));
    }
    var maxW = mode === 'cycle' ? (spiral ? 2.4 : 3.0) : mode === 'cascade' ? 2.2 : (mode === 'branch' ? 2.2 : Math.min(2.4, 12.6 / (N - 1) * 0.95));
    var cnt = [1, 2, 3, 5, 6, 7, 8, 8, 8, 8, 8, 8];
    for (i = 0; i < N; i++) {
      var sp2 = label(C, steps[i], '#00664a', 0.6, true), hw = fitLabel(sp2, maxW) / 2, hh = sp2.scale.y / 2, ro = hasRO ? RO[i] : null, side, lp = NP[i], hlb = i === hl ? 0.2 : 0;
      if (mode === 'cycle') { lp = [NP[i][0] + ro[0] * (0.85 + hw * 1.05), NP[i][1] + ro[1] * (0.7 + hh * 0.5), NP[i][2] + ro[2] * 0.9]; side = [-ro[0], -ro[1], -ro[2]]; }
      else if (mode === 'cascade') { lp = [NP[i][0] + 0.1, NP[i][1] - 0.62 - 0.09 * cnt[i] - hh - 0.25, NP[i][2]]; side = [0, 1, 0.1]; }
      else if (mode === 'branch' && i > h && i <= h + aN) { lp = [NP[i][0], NP[i][1] + 0.65 + hh, NP[i][2]]; side = [0, -1, 0.1]; }
      else { lp = [NP[i][0], NP[i][1] - 0.7 - hh - hlb, NP[i][2]]; side = [0, 1, 0.1]; }
      sp2.position.set(lp[0], lp[1], lp[2]); g.add(sp2); lab.push(sp2); sideC.push(side);
    }
    // carriers: per-node slot for lateral spread
    var nSame = {}, slot = [];
    for (k = 0; k < carr.length; k++) { nSame[carr[k].at] = (nSame[carr[k].at] || 0) + 1; slot.push(nSame[carr[k].at] - 1); }
    var cSprite = [], cCol = [];
    for (k = 0; k < carr.length; k++) {
      var cs = label(C, carr[k].label, '#3b4a45', 0.5); cs.visible = false; g.add(cs); cSprite.push(cs); cCol.push(carCol(carr[k].label));
    }
    // ---- track
    var SPS = 12, nCyl = 0;
    for (i = 0; i < paths.length; i++) nCyl += paths[i].segs * Math.ceil(SPS / paths[i].Q);
    var trk = C.cyls(nCyl, C.phong({ color: 0xffffff, shininess: 20 }), 6), ci2 = 0, A = [0, 0, 0], B = [0, 0, 0];
    var nArrow = 0, arrows = [];
    for (i = 0; i < paths.length; i++) {
      var P = paths[i];
      var sps = Math.ceil(SPS / P.Q);
      for (j = 0; j < P.segs; j++) for (q = 0; q < sps; q++) {
        cr(P.P, P.closed, P.n, j + q / sps, A); cr(P.P, P.closed, P.n, j + (q + 1) / sps, B);
        trk.set(ci2++, A[0], A[1], A[2], B[0], B[1], B[2], 0.065, 0xa7c7b8);
      }
      for (j = 0; j < P.segs / P.Q; j++) {
        cr(P.P, P.closed, P.n, (j + 0.5) * P.Q, A); cr(P.P, P.closed, P.n, (j + 0.5) * P.Q + 0.2 * P.Q, B);
        var dd = nrm([B[0] - A[0], B[1] - A[1], B[2] - A[2]]);
        arrows.push([A[0], A[1], A[2], dd[0], dd[1], dd[2]]);
      }
    }
    trk.done(); g.add(trk);
    var cone = new T.InstancedMesh(C.g(new T.ConeGeometry(0.2, 0.46, 8)), C.phong({ color: 0x6fa890, shininess: 20 }), arrows.length);
    var dum = new T.Object3D(), upv = new T.Vector3(0, 1, 0), dv = new T.Vector3();
    for (i = 0; i < arrows.length; i++) {
      dum.position.set(arrows[i][0], arrows[i][1], arrows[i][2]); dv.set(arrows[i][3], arrows[i][4], arrows[i][5]);
      dum.quaternion.setFromUnitVectors(upv, dv); dum.updateMatrix(); cone.setMatrixAt(i, dum.matrix);
    }
    cone.instanceMatrix.needsUpdate = true; g.add(cone);
    // ---- inhibition marker (red blunt-ended bar on a step's arrow) and step highlight
    var inhM = null, inhL = null, hsM = null, hsPts = [];
    function segMid(ia, f, out) {
      var ib = ia + 1; if (mode === 'cycle' && ib >= N) ib = 0;
      if (ib >= N || ia < 0) { out[0] = out[1] = out[2] = 0; return false; }
      if (mode === 'branch') { out[0] = (NP[ia][0] + NP[ib][0]) / 2; out[1] = (NP[ia][1] + NP[ib][1]) / 2; out[2] = (NP[ia][2] + NP[ib][2]) / 2; return true; }
      if (spiral) { cr(paths[0].P, false, paths[0].n, (ia + f) * paths[0].Q, out); return true; }
      cr(paths[0].P, mode === 'cycle', paths[0].n, ia + f, out); return true;
    }
    if (inh && inh.at >= 0 && inh.at < (mode === 'cycle' ? N : N - 1)) {
      var im = [0, 0, 0], ia2 = [0, 0, 0], ib2 = [0, 0, 0];
      if (segMid(inh.at, 0.5, im)) {
        segMid(inh.at, 0.45, ia2); segMid(inh.at, 0.55, ib2);
        var tg2 = nrm([ib2[0] - ia2[0], ib2[1] - ia2[1], ib2[2] - ia2[2]]), sd2 = [-tg2[1], tg2[0], 0];
        var out2 = mode === 'cycle' ? RO[inh.at] : [0, 1, 0];
        if (sd2[0] * out2[0] + sd2[1] * out2[1] < 0) sd2 = [-sd2[0], -sd2[1], 0];
        var sl2 = Math.hypot(sd2[0], sd2[1]) || 1; sd2 = [sd2[0] / sl2, sd2[1] / sl2, 0];
        var ST1 = 1.55, BW = 0.62;
        var ex = [im[0] + sd2[0] * ST1, im[1] + sd2[1] * ST1, im[2] + 0.2];
        inhM = C.cyls(2, C.phong({ color: 0xffffff, shininess: 40 }), 8);
        // stem from the bar down toward the arrow, ending short of it: the T bar sits across the arrow (blunt end = inhibition)
        inhM.set(0, im[0] + sd2[0] * 1.55, im[1] + sd2[1] * 1.55, im[2] + 0.2, im[0] + sd2[0] * 0.38, im[1] + sd2[1] * 0.38, im[2] + 0.1, 0.075, RED);
        inhM.set(1, im[0] + sd2[0] * 0.3 - tg2[0] * BW, im[1] + sd2[1] * 0.3 - tg2[1] * BW, im[2] + 0.1, im[0] + sd2[0] * 0.3 + tg2[0] * BW, im[1] + sd2[1] * 0.3 + tg2[1] * BW, im[2] + 0.1, 0.12, RED);
        inhM.done(); g.add(inhM);
        if (inh.label) { inhL = label(C, inh.label, '#b23a30', 0.55); inhL.position.set(im[0] + sd2[0] * 2.15, im[1] + sd2[1] * 2.15, im[2] + 0.3); g.add(inhL); }
        // optional dashed feedback arc from node `from` to the stem end
        if (inh.from >= 0 && inh.from < N) {
          var fp = NP[inh.from], fa = [], q2, qa, qb, nA = 18;
          var c1 = [(fp[0] + ex[0]) / 2 + sd2[0] * 1.4, (fp[1] + ex[1]) / 2 + sd2[1] * 1.4 + 0.8, 0.3];
          for (q2 = 0; q2 < nA; q2 += 2) { qa = q2 / nA; qb = (q2 + 1) / nA; var pa3 = bez3(fp, c1, ex, qa), pb3 = bez3(fp, c1, ex, qb); fa.push(pa3[0], pa3[1], pa3[2], pb3[0], pb3[1], pb3[2]); }
          g.add(C.line(fa, RED, 0.85));
        }
      }
    }
    if (hstep >= 0 && hstep < (mode === 'cycle' ? N : N - 1)) {
      var hp0 = [0, 0, 0], NH2 = 14;
      for (j = 0; j < NH2; j++) { segMid(hstep, (j + 0.5) / NH2, hp0); hsPts.push([hp0[0], hp0[1], hp0[2]]); }
      if (mode === 'branch') { hsPts = []; for (j = 0; j < NH2; j++) { var ib3 = hstep + 1 >= N ? 0 : hstep + 1, ff = (j + 0.5) / NH2; hsPts.push([NP[hstep][0] + (NP[ib3][0] - NP[hstep][0]) * ff, NP[hstep][1] + (NP[ib3][1] - NP[hstep][1]) * ff, NP[hstep][2] + (NP[ib3][2] - NP[hstep][2]) * ff]); } }
      hsM = C.spheres(hsPts.length, C.basic({ color: 0xffe28a, transparent: true, opacity: 0.55, depthWrite: false }), [8, 6]); g.add(hsM);
    }
    // ---- nodes, halos, tokens, carrier particles
    var nodes = C.spheres(N, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [16, 12]);
    var halos = C.spheres(N, C.basic({ color: 0xffffff, transparent: true, opacity: 0.28, depthWrite: false }), [14, 10]);
    g.add(halos); g.add(nodes);
    var M = mode === 'cycle' ? Math.min(4, Math.max(2, Math.floor(N / 2))) : mode === 'branch' ? 4 : 3;
    var cnt2 = 0, totTok = 0, tokI = [];
    for (i = 1; i < N; i++) totTok += Math.min(8, cnt[i]);
    var nTok = mode === 'cascade' ? totTok + 1 : M;
    var tok = C.spheres(nTok, C.phong({ color: 0xffffff, shininess: 90, spec: 0x888888 }), [8, 6]);
    var tokH = C.spheres(nTok, C.basic({ color: 0xffffff, transparent: true, opacity: 0.26, depthWrite: false }), [6, 5]);
    g.add(tokH); g.add(tok);
    var car = C.spheres(Math.max(1, carr.length), C.phong({ color: 0xffffff, shininess: 60 }), [12, 9]); g.add(car);
    var PER = mode === 'cascade' ? clamp(N * 1.3 + 2.5, 8, 12.5) : clamp(N * 1.2, 6.5, 13);   // loop stays under about 14 s; speed scales with the number of steps
    var pul = [], hlN = hl >= 0 && hl < N ? hl : -1;
    for (i = 0; i < N; i++) pul.push(0);
    // cascade schedule
    var dtA = (PER - 4.2) / Math.max(1, N - 1), tl = [];
    for (i = 0; i < N; i++) tl.push(0.7 + i * dtA);
    var rngc = U.rng(5);
    var tokInfo = [];
    if (mode === 'cascade') {
      tokInfo.push({ node: 0, ph: 0, rad: 0, jit: 0 });
      for (i = 1; i < N; i++) for (j = 0; j < Math.min(8, cnt[i]); j++) tokInfo.push({ node: i, ph: TAU * j / Math.min(8, cnt[i]) + i * 0.5, rad: 0.62 + 0.09 * Math.min(8, cnt[i]), jit: j * 0.07, cn: Math.min(8, cnt[i]) });
    }
    var pos = [0, 0, 0], tmp2 = [0, 0, 0];

    function placeCarriers(u, dxFn) {
      for (k = 0; k < carr.length; k++) {
        var c = carr[k], dx = dxFn(c), nd = c.at, dist, op = 0, col = cCol[k];
        if (dx !== null) {
          if (c.dir === 'out') { dist = 0.4 + 1.5 * ss(0.05, 0.95, dx); op = ss(-0.02, 0.14, dx) * (1 - ss(0.6, 0.97, dx)); }
          else { dist = 0.4 + 1.5 * (1 - ss(-0.65, 0.0, dx)); op = ss(-0.65, -0.5, dx) * (1 - ss(-0.04, 0.14, dx)); }
        }
        if (op > 0.01) {
          var lat = (slot[k] - (nSame[nd] - 1) / 2) * 1.35, sd = sideC[nd], tg = tan[nd];
          var px = NP[nd][0] + sd[0] * dist + tg[0] * lat, py = NP[nd][1] + sd[1] * dist + tg[1] * lat, pz = NP[nd][2] + sd[2] * dist + tg[2] * lat;
          car.set(k, px, py, pz, 0.2 + 0.05 * op, col);
          cSprite[k].visible = true; cSprite[k].material.opacity = op; cSprite[k].position.set(px, py + 0.5, pz);
        } else { car.set(k, 0, 0, 0, 0.0001, col); cSprite[k].visible = false; }
      }
      car.done();
    }
    var dxFn = null;
    function tick(t) {
      var u = ((t % PER) + PER) % PER, a, p, L, x, ii, f, s, sc, d, r, idx;
      for (i = 0; i < N; i++) pul[i] = 0;
      if (mode !== 'cascade') {
        var xk = [], rk = [];
        for (k = 0; k < M; k++) {
          r = mode === 'branch' ? k % routes.length : 0; rk[k] = r; L = routes[r].L;
          var closed = mode === 'cycle' && !spiral;
          p = frac(t / PER + k / M); x = p * L; ii = Math.floor(x); f = x - ii; s = ii + ss(0.2, 0.8, f);
          routePos(r, s, pos); xk[k] = x;
          sc = closed ? 1 : ss(0, 0.05, p) * (1 - ss(0.95, 1, p));
          tok.set(k, pos[0], pos[1], pos[2], 0.2 * Math.max(sc, 0.0001), GOLD);
          tokH.set(k, pos[0], pos[1], pos[2], 0.4 * Math.max(sc, 0.0001), 0xf2d57a);
          for (j = 0; j < routes[r].ids.length; j++) {
            d = Math.abs(s - j); if (closed) d = Math.min(d, N - d);
            if (d < 0.5) pul[routes[r].ids[j]] = Math.max(pul[routes[r].ids[j]], (1 - d / 0.5) * sc);
          }
        }
        dxFn = function (c) {
          var best = null, bd = 9, dxv;
          for (var kk = 0; kk < M; kk++) {
            idx = routes[rk[kk]].ids.indexOf(c.at); if (idx < 0) continue;
            dxv = xk[kk] - idx; if (mode === 'cycle' && !spiral) dxv -= N * Math.round(dxv / N);
            if (dxv > -0.66 && dxv < 0.98 && Math.abs(dxv - 0.15) < bd) { bd = Math.abs(dxv - 0.15); best = dxv; }
          }
          return best;
        };
      } else {
        var fade = 1 - ss(PER - 1.7, PER - 0.5, u), n0 = ss(0.0, 0.5, u);
        for (k = 0; k < tokInfo.length; k++) {
          var ti = tokInfo[k], nd = ti.node;
          if (nd === 0) { tok.set(k, NP[0][0], NP[0][1] + 0.0, NP[0][2], 0.2 * Math.max(n0 * fade, 0.0001), GOLD); tokH.set(k, NP[0][0], NP[0][1], NP[0][2], 0.4 * Math.max(n0 * fade, 0.0001), 0xf2d57a); continue; }
          var t0 = tl[nd - 1] + 0.25 + ti.jit, t1 = t0 + 0.8;
          var fl = ss(t0, t1, u), orb = TAU * (u / PER) * 2 * ((nd & 1) ? 1 : -1) + ti.ph;
          var tx = NP[nd][0] + Math.cos(orb) * ti.rad, ty = NP[nd][1] + Math.sin(orb) * ti.rad, tz = NP[nd][2] + Math.sin(orb * 1.0) * 0.25;
          var px0 = NP[nd - 1][0], py0 = NP[nd - 1][1], pz0 = NP[nd - 1][2];
          var qx = px0 + (tx - px0) * fl, qy = py0 + (ty - py0) * fl + 0.55 * Math.sin(Math.PI * fl), qz = pz0 + (tz - pz0) * fl;
          sc = ss(t0 - 0.05, t0 + 0.15, u) * fade;
          var cc = mix(GOLD, 0x7fd6b0, (nd - 1) / Math.max(1, N - 2) * 0.8);
          tok.set(k, qx, qy, qz, (0.14 + 0.05 * fl) * Math.max(sc, 0.0001), cc); tokH.set(k, qx, qy, qz, 0.3 * Math.max(sc, 0.0001), mix(cc, 0xffffff, 0.45));
        }
        for (i = 0; i < N; i++) pul[i] = ss(tl[i] - 0.25, tl[i] + 0.35, u) * fade;
        dxFn = function (c) { var dxv = (u - tl[c.at]) / 1.0; return dxv > -0.66 && dxv < 0.98 ? dxv : null; };
      }
      tok.done(); tokH.done();
      for (i = 0; i < N; i++) {
        var hlf = i === hlN ? 1 : 0, pv = pul[i];
        var rad = (hlf ? 0.66 : 0.5) * (1 + 0.28 * pv);
        var col = mode === 'cascade' ? mix(0xa9c8ba, hlf ? FOREST : KELLY, pv) : mix(hlf ? FOREST : KELLY, 0xb9f0d4, pv * 0.8);
        nodes.set(i, NP[i][0], NP[i][1], NP[i][2], rad, col);
        var hr = hlf ? (0.95 + 0.07 * Math.sin(TAU * u / PER * 2)) * 1 : 0.95 * pv;
        halos.set(i, NP[i][0], NP[i][1], NP[i][2], Math.max(hr, 0.0001), hlf ? 0xe8d27a : 0x9fe0c4);
      }
      nodes.done(); halos.done();
      if (hsM) { var gp2 = 0.75 + 0.25 * Math.sin(TAU * t / 2.4); for (j = 0; j < hsPts.length; j++) hsM.set(j, hsPts[j][0], hsPts[j][1], hsPts[j][2], 0.2 * gp2 + 0.1, 0xffe28a); hsM.done(); }
      if (inhM) { var ps2 = 1 + 0.06 * Math.sin(TAU * t / 1.6); if (inhL) inhL.scale.set(inhL.userData.w * ps2, inhL.userData.h * ps2, 1); }
      placeCarriers(u, dxFn);
    }
    tick(0);
    if (spiral) { var wr = new T.Group(); wr.add(g); g.rotation.x = 0.8; g = wr; }
    var r0 = mode === 'cycle' ? (spiral ? 6.6 : 6.4) : mode === 'cascade' ? 7.4 : mode === 'branch' ? 6.4 : 7.4;
    return { obj: g, r: r0, tick: tick, noSpin: true, fit: mode === 'cycle' ? (spiral ? 2.9 : 2.65) : mode === 'branch' ? 2.7 : 2.72 };
  });

  /* ============================================================ 2. enzyme_cycle */
  var _gi = -1, _gf = 0;
  function easeF(e, f) { return e === 1 ? f : e === 2 ? 1 - (1 - f) * (1 - f) : e === 3 ? f * f : f * f * (3 - 2 * f); }
  function evalK(K, u, out, nv, ci) {
    var n = K.length, i, a, b, f, j;
    if (u <= K[0][0]) { a = K[0]; for (j = 0; j < nv; j++) out[j] = a[j + 1]; _gi = -1; _gf = 0; return; }
    if (u >= K[n - 1][0]) { a = K[n - 1]; for (j = 0; j < nv; j++) out[j] = a[j + 1]; _gi = -1; _gf = 0; return; }
    for (i = 0; i < n - 1; i++) if (u < K[i + 1][0]) break;
    a = K[i]; b = K[i + 1]; f = (u - a[0]) / (b[0] - a[0]); _gf = f; f = easeF(a[nv + 2] | 0, f); _gi = i;
    for (j = 0; j < nv; j++) out[j] = (ci === j + 1) ? mix(a[j + 1], b[j + 1], f) : a[j + 1] + (b[j + 1] - a[j + 1]) * f;
  }
  function kp(t, p, s, c, arc, e) { return [t, p[0], p[1], p[2], s, c === undefined ? GOLD : c, arc || 0, e || 0]; }
  function ke(t, i0, i1, col, e) { return [t, i0, i1, col === undefined ? KELLY : col, 0, e || 0]; }
  function kt(t, v, e) { return [t, v, 0, e || 0]; }

  // stylised enzyme: lumpy blob with a cup-shaped active site (+y) and a small allosteric notch, three morph shapes
  var AX = nrm([0, 0.6, 0.8]), BX = nrm([-0.93, -0.1, 0.35]);
  var ST = [{ w: 0.7, D: 0.95, DB: 0.42 }, { w: 0.56, D: 1.1, DB: 0.42 }, { w: 0.95, D: 0.3, DB: 0.18 }];
  function evR(dx, dy, dz, s) {
    var lump = 1 + 0.07 * Math.sin(2.6 * dx + 1.2) * Math.cos(2.1 * dy + 0.4) + 0.05 * Math.sin(2.3 * dz + 1.9 * dx + 0.7) + 0.04 * Math.cos(3.1 * dy + 2.0 * dz);
    var cA = clamp(dx * AX[0] + dy * AX[1] + dz * AX[2], -1, 1), angA = Math.acos(cA), st = ST[s];
    var pa = Math.exp(-Math.pow(angA / st.w, 4)), rim = 0.11 * st.D * Math.exp(-Math.pow((angA - st.w * 1.3) / 0.22, 2));
    var cB = clamp(dx * BX[0] + dy * BX[1] + dz * BX[2], -1, 1), angB = Math.acos(cB), pb = Math.exp(-Math.pow(angB / 0.42, 4));
    return 1.7 * lump - st.D * pa + rim - st.DB * pb;
  }
  function enzGeo(C) {
    var T = C.T, geo = C.g(new T.SphereGeometry(1, 34, 24)), pos = geo.attributes.position, nv = pos.count, s, i;
    var P0 = [], N0 = [];
    var d = [0, 0, 0], e1 = [0, 0, 0], e2 = [0, 0, 0], pa = [0, 0, 0], pb = [0, 0, 0], p0 = [0, 0, 0];
    function surf(v, st, out) { var r = evR(v[0], v[1], v[2], st); out[0] = v[0] * r; out[1] = v[1] * r; out[2] = v[2] * r; }
    for (s = 0; s < 3; s++) {
      var pa_ = new Float32Array(nv * 3), na_ = new Float32Array(nv * 3);
      for (i = 0; i < nv; i++) {
        var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), l = Math.hypot(x, y, z) || 1;
        d[0] = x / l; d[1] = y / l; d[2] = z / l;
        surf(d, s, p0);
        var ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        e1 = nrm([d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]]);
        e2 = [d[1] * e1[2] - d[2] * e1[1], d[2] * e1[0] - d[0] * e1[2], d[0] * e1[1] - d[1] * e1[0]];
        var ea = nrm([d[0] + 0.02 * e1[0], d[1] + 0.02 * e1[1], d[2] + 0.02 * e1[2]]), eb = nrm([d[0] + 0.02 * e2[0], d[1] + 0.02 * e2[1], d[2] + 0.02 * e2[2]]);
        surf(ea, s, pa); surf(eb, s, pb);
        var u1 = [pa[0] - p0[0], pa[1] - p0[1], pa[2] - p0[2]], u2 = [pb[0] - p0[0], pb[1] - p0[1], pb[2] - p0[2]];
        var nn = nrm([u1[1] * u2[2] - u1[2] * u2[1], u1[2] * u2[0] - u1[0] * u2[2], u1[0] * u2[1] - u1[1] * u2[0]]);
        if (nn[0] * d[0] + nn[1] * d[1] + nn[2] * d[2] < 0) nn = [-nn[0], -nn[1], -nn[2]];
        pa_[3 * i] = p0[0]; pa_[3 * i + 1] = p0[1]; pa_[3 * i + 2] = p0[2]; na_[3 * i] = nn[0]; na_[3 * i + 1] = nn[1]; na_[3 * i + 2] = nn[2];
      }
      P0.push(pa_); N0.push(na_);
    }
    pos.array.set(P0[0]); pos.needsUpdate = true; geo.attributes.normal.array.set(N0[0]); geo.attributes.normal.needsUpdate = true;
    geo.morphAttributes.position = [new T.BufferAttribute(P0[1], 3), new T.BufferAttribute(P0[2], 3)];
    geo.morphAttributes.normal = [new T.BufferAttribute(N0[1], 3), new T.BufferAttribute(N0[2], 3)];
    return geo;
  }
  function surfAt(v, st) { var d = nrm(v), r = evR(d[0], d[1], d[2], st); return [d[0] * r, d[1] * r, d[2] * r]; }

  function partGeos(C) {
    var T = C.T;
    return {
      sph: C.g(new T.SphereGeometry(1, 20, 14)), ico: C.g(new T.IcosahedronGeometry(1.05, 1)), oct: C.g(new T.OctahedronGeometry(1.2, 0)),
      dod: C.g(new T.DodecahedronGeometry(1.1, 0)), box: C.g(new T.BoxGeometry(1.5, 1.5, 1.5))
    };
  }

  // generic keyed engine -------------------------------------------------
  function engine(C, o) {
    var T = C.T, g = new T.Group(), inner = new T.Group(), i, PER = o.PER;
    g.add(inner); inner.position.set(o.ox || 0, o.oy === undefined ? -0.9 : o.oy, 0);
    var GEO = partGeos(C), EG = enzGeo(C), ens = [], parts = [], tags = [], fls = [], bonds = [];
    for (i = 0; i < o.enz.length; i++) {
      var ed = o.enz[i], mat = C.phong({ color: KELLY, shininess: 22, spec: 0x26302c, morphTargets: true, morphNormals: true });
      var mesh = new T.Mesh(EG, mat); mesh.position.set(ed.pos[0], ed.pos[1], ed.pos[2]); mesh.rotation.z = ed.rz || 0; mesh.scale.setScalar(ed.sc || 1);
      inner.add(mesh); ens.push({ mesh: mesh, keys: ed.keys });
    }
    (o.stat || []).forEach(function (sd) {
      var mm = new T.Mesh(GEO[sd.g || 'sph'], C.phong({ color: sd.c, shininess: 70 })); mm.position.set(sd.pos[0], sd.pos[1], sd.pos[2]); mm.scale.setScalar(sd.s); inner.add(mm);
    });
    (o.parts || []).forEach(function (pd) {
      var fl = (pd.g || 'sph') !== 'sph', mat = C.phong({ color: pd.c === undefined ? GOLD : pd.c, shininess: 70, spec: 0x555555, flatShading: fl });
      var mesh = new T.Mesh(GEO[pd.g || 'sph'], mat); inner.add(mesh);
      var sp = pd.lab ? label(C, pd.lab, '#3b4a45', 0.5) : null; if (sp) inner.add(sp);
      parts.push({ mesh: mesh, keys: pd.keys, sp: sp, rot: pd.rot === undefined ? 0.5 : pd.rot, ph: parts.length * 1.7 });
    });
    (o.tags || []).forEach(function (td) {
      var sp = label(C, td.txt, td.col || '#00664a', td.h || 0.6); sp.position.set(td.pos[0], td.pos[1], td.pos[2]); inner.add(sp); tags.push({ sp: sp, keys: td.keys });
    });
    (o.flash || []).forEach(function (fd) {
      var mm = new T.Mesh(GEO.sph, C.basic({ color: fd[4] === undefined ? 0xffe9a8 : fd[4], transparent: true, opacity: 0.35, depthWrite: false })); mm.visible = false; inner.add(mm);
      fls.push({ mesh: mm, t: fd[0], p: fd });
    });
    (o.bonds || []).forEach(function (bd) {
      var a = bd.a, b = bd.b, len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      var cm = new T.Mesh(C.g(new T.CylinderGeometry(0.075, 0.075, 1, 8)), C.basic({ color: bd.c || GOLD, transparent: true, opacity: 1 }));
      cm.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); cm.scale.y = len;
      cm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3((b[0] - a[0]) / len, (b[1] - a[1]) / len, (b[2] - a[2]) / len));
      inner.add(cm); bonds.push({ m: cm, keys: bd.keys });
    });
    var tp = [0, 0, 0, 0, 0], te = [0, 0, 0], tg = [0];
    function tick(t) {
      var u = ((t % PER) + PER) % PER, k, p, e, s, y;
      for (k = 0; k < ens.length; k++) {
        e = ens[k]; evalK(e.keys, u, te, 3, 3);
        e.mesh.morphTargetInfluences[0] = te[0]; e.mesh.morphTargetInfluences[1] = te[1]; e.mesh.material.color.setHex(te[2] | 0);
      }
      for (k = 0; k < parts.length; k++) {
        p = parts[k]; evalK(p.keys, u, tp, 5, 5); s = tp[3]; y = tp[1];
        if (_gi >= 0) y += p.keys[_gi][6] * Math.sin(Math.PI * _gf);
        p.mesh.visible = s > 0.02;
        if (p.mesh.visible) {
          p.mesh.position.set(tp[0], y, tp[2]); p.mesh.scale.setScalar(s); p.mesh.material.color.setHex(tp[4] | 0);
          p.mesh.rotation.set(0.3 + 0.2 * Math.sin(t * 0.5 + p.ph), t * 0.4 * p.rot + p.ph, 0);
        }
        if (p.sp) { p.sp.visible = s > 0.12; if (p.sp.visible) { p.sp.position.set(tp[0], y + s + 0.42, tp[2] + 0.2); p.sp.material.opacity = clamp((s - 0.12) / 0.2, 0, 1); } }
      }
      for (k = 0; k < tags.length; k++) { evalK(tags[k].keys, u, tg, 1, 0); tags[k].sp.visible = tg[0] > 0.02; tags[k].sp.material.opacity = tg[0]; }
      for (k = 0; k < fls.length; k++) {
        var fl = fls[k], v = (u - fl.t) / 0.9;
        fl.mesh.visible = v >= 0 && v <= 1;
        if (fl.mesh.visible) { fl.mesh.position.set(fl.p[1], fl.p[2], fl.p[3]); fl.mesh.scale.setScalar(0.8 + 1.0 * v); fl.mesh.material.opacity = 0.36 * (1 - v); }
      }
      for (k = 0; k < bonds.length; k++) { evalK(bonds[k].keys, u, tg, 1, 0); bonds[k].m.visible = tg[0] > 0.02; bonds[k].m.material.opacity = tg[0]; }
    }
    tick(0);
    return { obj: g, r: o.r || 6.4, tick: tick, noSpin: true, fit: o.fit || 2.5 };
  }

  // shared coordinates (enzyme at the origin, scale 1)
  var CS = [AX[0] * 1.22, AX[1] * 1.22, AX[2] * 1.22];           // substrate seat in the active site
  var ENT = [-4.7, 3.6, 0.6], ENT2 = [4.7, 3.7, 0.6], EXIT = [4.7, 3.7, 0.6];
  var TE = [0, -2.45, 0.8];

  function tagsEES(PER, L, tb, te) { // E label, then ES label while bound (tb..te)
    return [
      { txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(tb - 0.3, 1), kt(tb + 0.1, 0), kt(te - 0.1, 0), kt(te + 0.3, 1), kt(PER, 1)] },
      { txt: L.ES || 'ES', pos: TE, keys: [kt(0, 0), kt(tb - 0.3, 0), kt(tb + 0.1, 1), kt(te - 0.1, 1), kt(te + 0.3, 0), kt(PER, 0)] }
    ];
  }
  var ONE = function (keys) { return { pos: [0, 0, 0], sc: 1, keys: keys }; };

  function modeEsP(C, L) {
    var PER = 10;
    var S = [kp(0, ENT, 0), kp(0.8, ENT, 0.5), kp(2.4, CS, 0.5, GOLD, 0.7), kp(3.6, CS, 0.5, GOLD), kp(3.9, CS, 0, GOLD)];
    var P = [kp(0, CS, 0, BLUE), kp(3.6, CS, 0, BLUE), kp(3.95, CS, 0.5, BLUE), kp(4.6, CS, 0.5, BLUE), kp(6.6, EXIT, 0.5, BLUE, 0.5), kp(7.6, EXIT, 0, BLUE)];
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0), ke(1.8, 0, 0), ke(2.6, 0.6, 0), ke(3.6, 0.8, 0), ke(4.8, 0.6, 0), ke(6.2, 0, 0), ke(PER, 0, 0)])],
      parts: [{ keys: S, c: GOLD, lab: L.S || 'S' }, { g: 'oct', keys: P, c: BLUE, lab: L.P || 'P' }],
      flash: [[3.6, CS[0], CS[1], CS[2]]], tags: tagsEES(PER, L, 2.4, 4.4)
    });
  }
  function modeInduced(C, L) {
    var PER = 11, HV = add(CS, AX, 0.65);
    var S = [kp(0, ENT, 0), kp(0.8, ENT, 0.5), kp(2.3, HV, 0.5, GOLD, 0.7), kp(2.9, HV, 0.5), kp(3.9, CS, 0.5, GOLD, 0, 2), kp(5.2, CS, 0.5, GOLD), kp(5.5, CS, 0, GOLD)];
    var P = [kp(0, CS, 0, BLUE), kp(5.2, CS, 0, BLUE), kp(5.55, CS, 0.5, BLUE), kp(6.2, CS, 0.5, BLUE), kp(8.3, EXIT, 0.5, BLUE, 0.5), kp(9.3, EXIT, 0, BLUE)];
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0.75), ke(2.2, 0, 0.75), ke(3.0, 0.45, 0.35), ke(3.9, 1, 0), ke(5.4, 1, 0), ke(7.3, 0, 0.75), ke(PER, 0, 0.75)])],
      parts: [{ keys: S, c: GOLD, lab: L.S || 'S' }, { g: 'oct', keys: P, c: BLUE, lab: L.P || 'P' }],
      flash: [[5.2, CS[0], CS[1], CS[2]]], tags: tagsEES(PER, L, 2.9, 6.6)
    });
  }
  function modeCompetitive(C, L) {
    var PER = 12, IO = [4.8, 3.7, 0.5];
    var S1 = [kp(0, ENT, 0), kp(0.7, ENT, 0.5), kp(2.0, CS, 0.5, GOLD, 0.7), kp(3.2, CS, 0.5, GOLD), kp(3.4, CS, 0, GOLD)];
    var P1 = [kp(0, CS, 0, BLUE), kp(3.2, CS, 0, BLUE), kp(3.5, CS, 0.5, BLUE), kp(3.9, CS, 0.5, BLUE), kp(5.6, EXIT, 0.5, BLUE, 0.5), kp(6.4, EXIT, 0, BLUE)];
    var I = [kp(0, IO, 0, VIOLET), kp(5.0, IO, 0, VIOLET), kp(5.5, IO, 0.5, VIOLET), kp(6.5, CS, 0.5, VIOLET, 0.6), kp(9.5, CS, 0.5, VIOLET), kp(10.7, IO, 0.5, VIOLET, 0.5), kp(11.3, IO, 0, VIOLET)];
    var S2o = [-5.0, 3.5, 0.5], S2 = [kp(0, S2o, 0), kp(6.0, S2o, 0), kp(6.4, S2o, 0.5), kp(7.4, [-0.9, 2.55, 0.9], 0.5, GOLD, 0.5), kp(7.7, [-0.75, 2.4, 0.85], 0.5, GOLD), kp(8.7, [-3.2, 3.9, 0.6], 0.5, GOLD, 0.3), kp(9.5, S2o, 0, GOLD)];
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0), ke(1.6, 0, 0), ke(2.4, 0.6, 0), ke(3.9, 0.8, 0), ke(5.0, 0.6, 0), ke(5.8, 0, 0), ke(6.6, 0.3, 0), ke(9.8, 0.3, 0), ke(10.8, 0, 0), ke(PER, 0, 0)])],
      parts: [{ keys: S1, c: GOLD, lab: L.S || 'S' }, { g: 'oct', keys: P1, c: BLUE, lab: L.P || 'P' }, { g: 'ico', keys: I, c: VIOLET, lab: L.I || 'I' }, { keys: S2, c: GOLD, lab: L.S || 'S' }],
      flash: [[3.2, CS[0], CS[1], CS[2]]],
      tags: [
        { txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(1.7, 1), kt(2.1, 0), kt(4.5, 0), kt(4.9, 1), kt(6.0, 1), kt(6.4, 0), kt(10.4, 0), kt(10.9, 1), kt(PER, 1)] },
        { txt: L.ES || 'ES', pos: TE, keys: [kt(0, 0), kt(1.7, 0), kt(2.1, 1), kt(4.5, 1), kt(4.9, 0), kt(PER, 0)] },
        { txt: L.EI || 'EI', pos: TE, keys: [kt(0, 0), kt(6.0, 0), kt(6.4, 1), kt(10.4, 1), kt(10.9, 0), kt(PER, 0)] }
      ]
    });
  }
  function modeNonComp(C, L) {
    var PER = 12.5, BS = surfAt(BX, 0), IS = [BX[0] * (Math.hypot(BS[0], BS[1], BS[2]) + 0.35), BX[1] * (Math.hypot(BS[0], BS[1], BS[2]) + 0.35), BX[2] * (Math.hypot(BS[0], BS[1], BS[2]) + 0.35)];
    var IO = [-5.0, -1.3, 0.9], CSF = add([0, 0, 0], AX, 1.78);
    var S1 = [kp(0, ENT, 0), kp(0.7, ENT, 0.5), kp(2.0, CS, 0.5, GOLD, 0.7), kp(3.0, CS, 0.5, GOLD), kp(3.2, CS, 0, GOLD)];
    var P = [kp(0, CS, 0, BLUE), kp(3.0, CS, 0, BLUE), kp(3.3, CS, 0.5, BLUE), kp(3.8, CS, 0.5, BLUE), kp(5.6, EXIT, 0.5, BLUE, 0.5), kp(6.4, EXIT, 0, BLUE)];
    var I = [kp(0, IO, 0, VIOLET), kp(4.6, IO, 0, VIOLET), kp(5.1, IO, 0.42, VIOLET), kp(6.4, IS, 0.42, VIOLET, 0.5), kp(11.0, IS, 0.42, VIOLET), kp(12.0, IO, 0.42, VIOLET, 0.4), kp(12.5, IO, 0, VIOLET)];
    var S2o = [-4.6, 3.6, 0.6], S2 = [kp(0, S2o, 0), kp(6.2, S2o, 0), kp(6.7, S2o, 0.5), kp(8.2, CSF, 0.5, GOLD, 0.7), kp(10.3, CSF, 0.5, GOLD), kp(11.8, EXIT, 0.5, GOLD, 0.5), kp(12.5, EXIT, 0, GOLD)];
    var gray = 0x86a398;
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0), ke(1.7, 0, 0), ke(2.4, 0.6, 0), ke(3.6, 0.8, 0), ke(4.8, 0.6, 0), ke(5.6, 0, 0), ke(6.4, 0, 0), ke(7.4, 0, 0.95, gray), ke(10.6, 0, 0.95, gray), ke(11.8, 0, 0, KELLY), ke(PER, 0, 0)])],
      parts: [{ keys: S1, c: GOLD, lab: L.S || 'S' }, { g: 'oct', keys: P, c: BLUE, lab: L.P || 'P' }, { g: 'box', keys: I, c: VIOLET, lab: L.I || 'I' }, { keys: S2, c: GOLD, lab: L.S || 'S' }],
      flash: [[3.0, CS[0], CS[1], CS[2]]],
      tags: [{ txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(1.7, 1), kt(2.1, 0), kt(4.5, 0), kt(4.9, 1), kt(6.6, 1), kt(7.0, 0), kt(11.2, 0), kt(11.8, 1), kt(PER, 1)] },
        { txt: L.ES || 'ES', pos: TE, keys: [kt(0, 0), kt(1.7, 0), kt(2.1, 1), kt(4.5, 1), kt(4.9, 0), kt(PER, 0)] },
        { txt: L.ESI || 'ESI', pos: TE, keys: [kt(0, 0), kt(7.6, 0), kt(8.1, 1), kt(10.2, 1), kt(10.7, 0), kt(PER, 0)] }]
    });
  }
  function modeUncomp(C, L) {
    var PER = 13, IO = [4.8, 3.7, 0.6], RIM = [0.98, 1.95, 0.78];
    var I = [kp(0, IO, 0, VIOLET), kp(0.3, IO, 0.42, VIOLET), kp(1.7, [1.1, 2.9, 1.0], 0.42, VIOLET, 0.5), kp(2.1, [1.0, 2.75, 0.95], 0.42, VIOLET), kp(3.2, IO, 0.42, VIOLET, 0.4), kp(3.7, IO, 0, VIOLET),
      kp(6.0, IO, 0, VIOLET), kp(6.4, IO, 0.42, VIOLET), kp(7.6, RIM, 0.42, VIOLET, 0.5), kp(10.4, RIM, 0.42, VIOLET), kp(11.5, IO, 0.42, VIOLET, 0.4), kp(12.1, IO, 0, VIOLET)];
    var S = [kp(0, ENT, 0), kp(3.4, ENT, 0), kp(3.8, ENT, 0.5), kp(5.2, CS, 0.5, GOLD, 0.7), kp(10.8, CS, 0.5, GOLD), kp(12.1, ENT, 0.5, GOLD, 0.5), kp(12.8, ENT, 0, GOLD)];
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0), ke(4.4, 0, 0), ke(5.4, 0.6, 0), ke(7.4, 0.6, 0), ke(8.0, 1, 0), ke(10.4, 1, 0), ke(11.6, 0.6, 0), ke(12.4, 0, 0), ke(PER, 0, 0)])],
      parts: [{ g: 'ico', keys: I, c: VIOLET, lab: L.I || 'I' }, { keys: S, c: GOLD, lab: L.S || 'S' }],
      tags: [{ txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(4.7, 1), kt(5.2, 0), kt(12.0, 0), kt(12.6, 1), kt(PER, 1)] },
        { txt: L.ES || 'ES', pos: TE, keys: [kt(0, 0), kt(4.7, 0), kt(5.2, 1), kt(7.4, 1), kt(7.9, 0), kt(11.2, 0), kt(11.7, 1), kt(12.2, 0), kt(PER, 0)] },
        { txt: L.ESI || 'ESI', pos: TE, keys: [kt(0, 0), kt(7.4, 0), kt(7.9, 1), kt(10.9, 1), kt(11.4, 0), kt(PER, 0)] }]
    });
  }
  function modeCovalent(C, L) {
    var PER = 12, rd = surfAt([-0.5, AX[1], AX[2]], 0), rl = Math.hypot(rd[0], rd[1], rd[2]), rn = nrm(rd), RP = [rn[0] * (rl + 0.08), rn[1] * (rl + 0.08), rn[2] * (rl + 0.08)];
    var SS = [0.3, CS[1] + 0.02, CS[2] + 0.02], off = [0.6, 0.4, 0.1];
    var S = [kp(0, ENT, 0), kp(0.8, ENT, 0.5), kp(2.3, SS, 0.5, GOLD, 0.7), kp(7.1, SS, 0.5, GOLD), kp(7.4, SS, 0, GOLD)];
    var Qo = add(ENT, off, 1), Qs = add(SS, off, 1), Qx = [-3.6, 3.8, 0.8];
    var Q = [kp(0, Qo, 0, BLUE), kp(0.8, Qo, 0.3, BLUE), kp(2.3, Qs, 0.3, BLUE, 0.7), kp(3.7, Qs, 0.3, BLUE), kp(5.4, Qx, 0.3, BLUE, 0.6), kp(6.2, Qx, 0, BLUE)];
    var Wo = [-4.8, 2.4, 0.7], Wp = [-0.55, 2.15, 1.0];
    var W = [kp(0, Wo, 0, 0x8cc4e0), kp(5.4, Wo, 0, 0x8cc4e0), kp(5.8, Wo, 0.28, 0x8cc4e0), kp(6.7, Wp, 0.28, 0x8cc4e0, 0.5), kp(7.2, Wp, 0.28, 0x8cc4e0), kp(7.5, Wp, 0, 0x8cc4e0)];
    var P2 = [kp(0, SS, 0, 0xe0b73a), kp(7.1, SS, 0, 0xe0b73a), kp(7.45, SS, 0.5, 0xe0b73a), kp(8.0, SS, 0.5, 0xe0b73a), kp(10.0, EXIT, 0.5, 0xe0b73a, 0.5), kp(10.9, EXIT, 0, 0xe0b73a)];
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0), ke(1.8, 0, 0), ke(2.6, 0.6, 0), ke(6.8, 0.6, 0), ke(7.6, 0.4, 0), ke(9.0, 0, 0), ke(PER, 0, 0)])],
      stat: [{ pos: RP, s: 0.2, c: RED }],
      bonds: [{ a: RP, b: SS, c: 0xb8860b, keys: [kt(0, 0), kt(2.4, 0), kt(2.9, 1), kt(6.9, 1), kt(7.2, 0), kt(PER, 0)] }],
      parts: [{ keys: S, c: GOLD, lab: L.S || 'S' }, { keys: Q, c: BLUE, lab: L.P1 || 'P1' }, { keys: W, c: 0x8cc4e0, lab: L.W || 'H2O' }, { g: 'oct', keys: P2, c: 0xe0b73a, lab: L.P2 || 'P2' }],
      flash: [[2.6, SS[0], SS[1], SS[2]], [7.2, SS[0], SS[1], SS[2], 0xcfe8f5]],
      tags: [{ txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(1.8, 1), kt(2.2, 0), kt(8.6, 0), kt(9.2, 1), kt(PER, 1)] },
        { txt: L.ES || 'E–S', pos: TE, keys: [kt(0, 0), kt(1.8, 0), kt(2.2, 1), kt(8.6, 1), kt(9.2, 0), kt(PER, 0)] }]
    });
  }
  function modeTSA(C, L) {
    var PER = 13.5, HV = add(CS, AX, 0.95), IO = [4.8, 3.7, 0.6], S2o = [-4.7, 3.5, 0.6];
    var ORG = 0xe08a3c;
    var S = [kp(0, ENT, 0), kp(0.8, ENT, 0.5), kp(2.3, HV, 0.5, GOLD, 0.7), kp(3.1, HV, 0.5, GOLD), kp(3.5, CS, 0.5, GOLD, 0, 2), kp(3.7, CS, 0, GOLD)];
    var TS = [kp(0, CS, 0, ORG), kp(3.5, CS, 0, ORG), kp(3.9, CS, 0.52, ORG), kp(5.0, CS, 0.52, ORG), kp(5.3, CS, 0, ORG)];
    var P = [kp(0, CS, 0, BLUE), kp(5.0, CS, 0, BLUE), kp(5.4, CS, 0.5, BLUE), kp(5.9, CS, 0.5, BLUE), kp(7.6, EXIT, 0.5, BLUE, 0.5), kp(8.4, EXIT, 0, BLUE)];
    var TSA = [kp(0, IO, 0, VIOLET), kp(8.5, IO, 0, VIOLET), kp(8.9, IO, 0.52, VIOLET), kp(10.0, CS, 0.52, VIOLET, 0.6), kp(12.3, CS, 0.52, VIOLET), kp(13.0, IO, 0.52, VIOLET, 0.5), kp(13.4, IO, 0, VIOLET)];
    var S2 = [kp(0, S2o, 0), kp(10.5, S2o, 0), kp(10.9, S2o, 0.5), kp(11.7, [-0.9, 2.6, 0.9], 0.5, GOLD, 0.5), kp(12.0, [-0.75, 2.45, 0.85], 0.5, GOLD), kp(12.8, [-3.2, 3.9, 0.6], 0.5, GOLD, 0.3), kp(13.4, S2o, 0, GOLD)];
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0), ke(2.8, 0, 0), ke(3.9, 1, 0), ke(5.0, 1, 0), ke(6.3, 0, 0), ke(9.4, 0, 0), ke(10.3, 1, 0), ke(12.3, 1, 0), ke(13.2, 0, 0), ke(PER, 0, 0)])],
      parts: [{ keys: S, c: GOLD, lab: L.S || 'S' }, { g: 'dod', keys: TS, c: ORG, lab: L.TS || 'TS‡' }, { g: 'oct', keys: P, c: BLUE, lab: L.P || 'P' }, { g: 'dod', keys: TSA, c: VIOLET, lab: L.I || 'TSA' }, { keys: S2, c: GOLD, lab: L.S || 'S' }],
      flash: [[3.5, CS[0], CS[1], CS[2], 0xf5c27a], [5.0, CS[0], CS[1], CS[2]]],
      tags: [{ txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(3.0, 1), kt(3.5, 0), kt(6.0, 0), kt(6.5, 1), kt(9.4, 1), kt(9.8, 0), kt(12.6, 0), kt(13.1, 1), kt(PER, 1)] },
        { txt: L.ES || 'E·TS‡', pos: TE, keys: [kt(0, 0), kt(3.4, 0), kt(3.9, 1), kt(5.2, 1), kt(5.6, 0), kt(PER, 0)] },
        { txt: L.EI || 'E·TSA', pos: TE, keys: [kt(0, 0), kt(9.8, 0), kt(10.3, 1), kt(12.3, 1), kt(12.8, 0), kt(PER, 0)] }]
    });
  }

  // two-substrate mechanisms -----------------------------------------------
  var SA = [CS[0] - 0.44, CS[1] - 0.02, CS[2] - 0.03], SB = [CS[0] + 0.44, CS[1] - 0.02, CS[2] - 0.03], RS = 0.38;
  var ENTA = [-4.7, 3.6, 0.6], ENTB = [4.7, 3.7, 0.6], UPL = [-3.9, 3.7, 0.6], UPR = [4.7, 3.8, 0.6];
  // one round of A + B -> P + Q starting at t0 with time scale k; first = 'A'|'B' binds first, relFirst = 'P'|'Q' leaves first
  function bisub(o, t0, k, first, relFirst) {
    var tA = first === 'A' ? 1.9 : 4.0, tB = first === 'A' ? 4.0 : 1.9, sA = first === 'A' ? 0 : 2.3, sB = first === 'A' ? 2.3 : 0;
    function T(x) { return t0 + x * k; }
    o.A.push(kp(T(0), ENTA, 0, GOLD), kp(T(sA), ENTA, 0, GOLD), kp(T(sA + 0.5), ENTA, RS, GOLD), kp(T(tA), SA, RS, GOLD, 0.6), kp(T(5.0), SA, RS, GOLD), kp(T(5.3), SA, 0, GOLD));
    o.B.push(kp(T(0), ENTB, 0, VIOLET), kp(T(sB), ENTB, 0, VIOLET), kp(T(sB + 0.5), ENTB, RS, VIOLET), kp(T(tB), SB, RS, VIOLET, 0.6), kp(T(5.0), SB, RS, VIOLET), kp(T(5.3), SB, 0, VIOLET));
    var pl = relFirst === 'P' ? 5.8 : 7.2, ql = relFirst === 'P' ? 7.2 : 5.8;
    o.P.push(kp(T(0), SA, 0, BLUE), kp(T(5.0), SA, 0, BLUE), kp(T(5.35), SA, RS, BLUE), kp(T(pl), SA, RS, BLUE), kp(T(pl + 1.6), UPL, RS, BLUE, 0.6), kp(T(pl + 2.3), UPL, 0, BLUE));
    o.Q.push(kp(T(0), SB, 0, LIME), kp(T(5.0), SB, 0, LIME), kp(T(5.35), SB, RS, LIME), kp(T(ql), SB, RS, LIME), kp(T(ql + 1.6), UPR, RS, LIME, 0.6), kp(T(ql + 2.3), UPR, 0, LIME));
    o.F.push([T(5.0), CS[0], CS[1], CS[2]]);
    var fe = first === 'A' ? 1.9 : 1.9;
    o.E.push(ke(T(0), 0, 0), ke(T(tA < tB ? tA : tB), 0, 0), ke(T(tA < tB ? tA + 0.8 : tB + 0.8), 0.35, 0), ke(T(Math.max(tA, tB) + 0.9), 0.85, 0), ke(T(5.6), 0.85, 0), ke(T(8.4), 0, 0));
  }
  function modeBisub(C, L, mode) {
    var o = { A: [], B: [], P: [], Q: [], F: [], E: [] }, PER, tg = [], rounds;
    if (mode === 'ordered') { PER = 10.5; bisub(o, 0, 1, 'A', 'P'); }
    else { PER = 14; bisub(o, 0, 0.72, 'A', 'P'); bisub(o, 7, 0.72, 'B', 'Q'); }
    // tidy enzyme keys: strictly increasing times
    var Ek = [], last = -1;
    o.E.forEach(function (key) { if (key[0] <= last) key[0] = last + 0.05; last = key[0]; Ek.push(key); });
    Ek.push(ke(PER, 0, 0));
    var flash = o.F.map(function (f) { return [f[0], f[1], f[2], f[3]]; });
    if (mode === 'ordered') {
      tg = [{ txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(1.5, 1), kt(1.9, 0), kt(8.0, 0), kt(8.6, 1), kt(PER, 1)] },
        { txt: L.EA || 'EA', pos: TE, keys: [kt(0, 0), kt(1.5, 0), kt(2.0, 1), kt(3.6, 1), kt(4.1, 0), kt(PER, 0)] },
        { txt: L.EAB || 'EAB', pos: TE, keys: [kt(0, 0), kt(3.6, 0), kt(4.1, 1), kt(5.9, 1), kt(6.3, 0), kt(PER, 0)] },
        { txt: L.EQ || 'EQ', pos: TE, keys: [kt(0, 0), kt(5.9, 0), kt(6.3, 1), kt(7.8, 1), kt(8.3, 0), kt(PER, 0)] }];
    } else {
      tg = [{ txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(0.9, 1), kt(1.3, 0), kt(5.6, 0), kt(6.0, 1), kt(7.9, 1), kt(8.3, 0), kt(12.4, 0), kt(12.9, 1), kt(PER, 1)] },
        { txt: 'EA', pos: TE, keys: [kt(0, 0), kt(1.0, 0), kt(1.4, 1), kt(2.2, 1), kt(2.6, 0), kt(PER, 0)] },
        { txt: 'EB', pos: TE, keys: [kt(0, 0), kt(8.0, 0), kt(8.4, 1), kt(9.2, 1), kt(9.6, 0), kt(PER, 0)] },
        { txt: L.EAB || 'EAB', pos: TE, keys: [kt(0, 0), kt(2.2, 0), kt(2.6, 1), kt(4.7, 1), kt(5.1, 0), kt(9.2, 0), kt(9.6, 1), kt(11.7, 1), kt(12.1, 0), kt(PER, 0)] }];
    }
    var fin = function (K) { K.push(kp(PER, K[K.length - 1].slice(1, 4), 0, K[K.length - 1][5])); return K; };
    function fixk(K) { var l = -1; K.forEach(function (x) { if (x[0] <= l) x[0] = l + 0.04; l = x[0]; }); return K; }
    return engine(C, {
      PER: PER, enz: [ONE(Ek)],
      parts: [{ keys: fixk(o.A), c: GOLD, lab: L.A || 'A' }, { keys: fixk(o.B), c: VIOLET, lab: L.B || 'B' }, { g: 'oct', keys: fixk(o.P), c: BLUE, lab: L.P || 'P' }, { g: 'oct', keys: fixk(o.Q), c: LIME, lab: L.Q || 'Q' }],
      flash: flash, tags: tg
    });
  }
  function modePingpong(C, L) {
    var PER = 12, GRP = 0xd65a4f, RPOS = [CS[0] - 0.1, CS[1] - 0.25, CS[2] - 0.1], GP = [CS[0] + 0.52, CS[1] + 0.42, CS[2] + 0.15];
    var ENZ2 = mix(KELLY, VIOLET, 0.55);
    var A = [kp(0, ENT, 0), kp(0.6, ENT, 0.46), kp(1.9, CS, 0.46, GOLD, 0.7), kp(2.5, CS, 0.46, GOLD), kp(2.7, CS, 0, GOLD)];
    var Pp = [kp(0, CS, 0, BLUE), kp(2.5, CS, 0, BLUE), kp(2.85, CS, 0.42, BLUE), kp(3.5, CS, 0.42, BLUE), kp(5.0, UPL, 0.42, BLUE, 0.6), kp(5.7, UPL, 0, BLUE)];
    var B = [kp(0, ENT2, 0, VIOLET), kp(5.2, ENT2, 0, VIOLET), kp(5.7, ENT2, 0.46, VIOLET), kp(7.0, CS, 0.46, VIOLET, 0.6), kp(8.2, CS, 0.46, VIOLET), kp(10.0, UPR, 0.46, VIOLET, 0.6), kp(10.8, UPR, 0, VIOLET)];
    // group: rides on A (offset), moves to the enzyme, then to B
    var Go = add(ENT, [0.6, 0.4, 0.1], 1), Ao = add(CS, [0.6, 0.4, 0.1], 1), Bo = add(ENT2, [-0.6, 0.4, 0.1], 1), Bc = add(CS, [-0.6, 0.4, 0.1], 1), Bx = add(UPR, [-0.6, 0.4, 0.1], 1);
    var G = [kp(0, Go, 0, GRP), kp(0.6, Go, 0.2, GRP), kp(1.9, Ao, 0.2, GRP, 0.7), kp(2.4, Ao, 0.2, GRP), kp(3.3, RPOS, 0.2, GRP, 0.2), kp(7.0, RPOS, 0.2, GRP), kp(7.9, Bc, 0.2, GRP, 0.2), kp(8.2, Bc, 0.2, GRP), kp(10.0, Bx, 0.2, GRP, 0.6), kp(10.8, Bx, 0, GRP)];
    var tagK = function (a, b) { return [kt(0, a), kt(b[0], a), kt(b[0] + 0.5, 1 - a), kt(b[1], 1 - a), kt(b[1] + 0.5, a), kt(PER, a)]; };
    return engine(C, {
      PER: PER, enz: [ONE([ke(0, 0, 0), ke(1.9, 0, 0), ke(2.5, 0.45, 0), ke(3.3, 0.3, 0, ENZ2), ke(4.6, 0, 0, ENZ2), ke(7.0, 0.45, 0, ENZ2), ke(7.9, 0.3, 0, KELLY), ke(9.0, 0, 0, KELLY), ke(PER, 0, 0)])],
      stat: [], flash: [[2.5, CS[0], CS[1], CS[2]], [7.9, CS[0], CS[1], CS[2]]],
      parts: [{ keys: A, c: GOLD, lab: L.A || 'A' }, { g: 'oct', keys: Pp, c: BLUE, lab: L.P || 'P' }, { keys: B, c: VIOLET, lab: L.B || 'B' }, { keys: G, c: GRP, lab: null }],
      tags: [{ txt: L.E || 'E', pos: TE, keys: [kt(0, 1), kt(1.8, 1), kt(2.3, 0), kt(7.7, 0), kt(8.2, 1), kt(PER, 1)] },
        { txt: L.EA || 'EA', pos: TE, keys: [kt(0, 0), kt(1.9, 0), kt(2.3, 1), kt(2.9, 1), kt(3.3, 0), kt(PER, 0)] },
        { txt: L.F || 'F', pos: TE, keys: [kt(0, 0), kt(3.2, 0), kt(3.7, 1), kt(6.0, 1), kt(6.5, 0), kt(PER, 0)] },
        { txt: L.FB || 'FB', pos: TE, keys: [kt(0, 0), kt(6.5, 0), kt(7.0, 1), kt(7.6, 1), kt(8.0, 0), kt(PER, 0)] }]
    });
  }

  // tetramer: concerted (MWC) or sequential (KNF) -----------------------------
  function modeTetramer(C, L, seq) {
    var PER = seq ? 13.5 : 12.5, sc = 0.86, SP = 1.95, TCOL = 0x7d95a8;
    var pos = [[-SP, SP, 0], [SP, SP, 0], [SP, -SP, 0], [-SP, -SP, 0]], ang = [135, 45, -45, -135], rz = [], out = [], site = [], deep = [], enz = [], parts = [], i, j;
    for (i = 0; i < 4; i++) {
      var a = ang[i] * Math.PI / 180; rz.push(a - Math.PI / 2); out.push([Math.cos(a), Math.sin(a), 0]);
      var c = Math.cos(rz[i]), s = Math.sin(rz[i]);
      function W(v, k) { return [pos[i][0] + (v[0] * c - v[1] * s) * sc * k, pos[i][1] + (v[0] * s + v[1] * c) * sc * k, pos[i][2] + v[2] * sc * k]; }
      site.push(W(CS, 1)); deep.push(W(AX, 1.9 / 1.0));
    }
    // state curves s_i (0 = T, 1 = R)
    var sk;
    if (!seq) sk = [[kt(0, 0), kt(2.6, 0), kt(3.3, 1), kt(8.0, 1), kt(8.9, 0), kt(PER, 0)]];
    else sk = [
      [kt(0, 0), kt(2.8, 0), kt(3.5, 1), kt(9.6, 1), kt(11.0, 0), kt(PER, 0)],
      [kt(0, 0), kt(3.0, 0), kt(3.8, 0.5), kt(5.2, 0.5), kt(5.9, 1), kt(9.6, 1), kt(11.0, 0), kt(PER, 0)],
      [kt(0, 0), kt(5.3, 0), kt(6.0, 0.5), kt(7.2, 0.5), kt(7.9, 1), kt(9.6, 1), kt(11.0, 0), kt(PER, 0)],
      [kt(0, 0), kt(3.0, 0), kt(3.8, 0.4), kt(8.0, 0.55), kt(8.8, 1), kt(9.6, 1), kt(11.0, 0), kt(PER, 0)]
    ];
    function stateKeys(K) { // build enzyme keys from a state curve
      return K.map(function (k) { var v = k[1]; return [k[0], 0.35 * v, 1 - v, mix(TCOL, KELLY, v), 0, 0]; });
    }
    for (i = 0; i < 4; i++) enz.push({ pos: pos[i], rz: rz[i], sc: sc, keys: stateKeys(seq ? sk[i] : sk[0]) });
    // substrates
    var bt = seq ? [1.4, 3.5, 6.2, 8.0] : [0.8, 3.4, 3.9, 4.4], cv = seq ? 9.6 : 8.0;
    for (i = 0; i < 4; i++) {
      var far = [pos[i][0] + out[i][0] * 3.0, pos[i][1] + out[i][1] * 3.0, 0.7], sh = [pos[i][0] + out[i][0] * 0 + 0, 0, 0];
      var shallow = W2(i, 1.62), t0 = bt[i], flipAt = seq ? [3.5, 5.9, 7.9, 8.8][i] : 3.3, tsite = seq ? t0 + 1.2 : (i === 0 ? t0 + 1.4 : t0 + 1.1);
      var K = [kp(0, far, 0, GOLD), kp(t0, far, 0, GOLD), kp(t0 + 0.5, far, 0.43, GOLD)];
      if (seq || i === 0) { K.push(kp(t0 + 1.6, shallow, 0.43, GOLD, 0.6)); K.push(kp(flipAt + 0.7, site[i], 0.43, GOLD)); }
      else K.push(kp(t0 + 1.4, site[i], 0.43, GOLD, 0.6));
      K.push(kp(cv - 1.2, site[i], 0.43, GOLD), kp(cv - 0.6, site[i], 0.43, BLUE), kp(cv + 0.2, site[i], 0.43, BLUE), kp(cv + 1.6, far, 0.43, BLUE, 0.4), kp(cv + 2.3, far, 0, BLUE));
      for (j = 1; j < K.length; j++) if (K[j][0] <= K[j - 1][0]) K[j][0] = K[j - 1][0] + 0.05;
      parts.push({ keys: K, c: GOLD, lab: i === 0 ? (L.S || 'S') : null });
    }
    function W2(i, k) { var c = Math.cos(rz[i]), s = Math.sin(rz[i]); return [pos[i][0] + (AX[0] * c - AX[1] * s) * sc * k, pos[i][1] + (AX[0] * s + AX[1] * c) * sc * k, pos[i][2] + AX[2] * sc * k]; }
    var TP = [0, 3.9, 0.6];
    var tg = seq ? [
      { txt: 'T', pos: TP, h: 0.7, keys: [kt(0, 1), kt(2.8, 1), kt(3.4, 0), kt(10.6, 0), kt(11.2, 1), kt(PER, 1)] },
      { txt: 'T / R', pos: TP, h: 0.7, keys: [kt(0, 0), kt(2.8, 0), kt(3.4, 1), kt(8.0, 1), kt(8.6, 0), kt(PER, 0)] },
      { txt: 'R', pos: TP, h: 0.7, keys: [kt(0, 0), kt(8.0, 0), kt(8.8, 1), kt(10.6, 1), kt(11.2, 0), kt(PER, 0)] }
    ] : [
      { txt: 'T', pos: TP, h: 0.7, keys: [kt(0, 1), kt(2.8, 1), kt(3.3, 0), kt(8.2, 0), kt(8.8, 1), kt(PER, 1)] },
      { txt: 'R', pos: TP, h: 0.7, keys: [kt(0, 0), kt(2.8, 0), kt(3.3, 1), kt(8.2, 1), kt(8.8, 0), kt(PER, 0)] }
    ];
    return engine(C, { PER: PER, enz: enz, parts: parts, tags: tg, flash: seq ? [] : [[3.1, 0, 0, 0.5, 0xbfe6d0]], oy: 0, r: 6.4, fit: 2.75 });
  }

  /* saturation: fixed number of enzymes, growing [S], a v vs [S] curve with a moving dot --------------- */
  function modeSaturation(C, L) {
    var T = C.T, g = new T.Group(), inner = new T.Group(), i, k, PER = 11;
    g.add(inner); inner.position.set(-2.3, -0.6, 0);
    var GEO = partGeos(C), EG = enzGeo(C), SCL = 0.62, EX = [-3.3, -0.3, 2.7], EY = -1.0, ens = [], pairs = [];
    for (i = 0; i < 3; i++) {
      var mesh = new T.Mesh(EG, C.phong({ color: KELLY, shininess: 22, spec: 0x26302c, morphTargets: true, morphNormals: true }));
      mesh.position.set(EX[i], EY, 0); mesh.scale.setScalar(SCL); inner.add(mesh); ens.push(mesh);
      var sm = new T.Mesh(GEO.sph, C.phong({ color: GOLD, shininess: 70 })), pm = new T.Mesh(GEO.oct, C.phong({ color: BLUE, shininess: 70, flatShading: true }));
      inner.add(sm); inner.add(pm); pairs.push([sm, pm]);
      var tgs = label(C, L.E || 'E', '#00664a', 0.5); tgs.position.set(EX[i], EY - 1.55, 0.6); inner.add(tgs);
    }
    var NS = 40, rnd = U.rng(41), sw = C.spheres(NS, C.phong({ color: 0xffffff, shininess: 70 }), [10, 7]); inner.add(sw);
    var bx = [], by = [], bz = [], fq = [];
    for (i = 0; i < NS; i++) { bx.push(-5.3 + 9.2 * rnd()); by.push(1.7 + 3.3 * rnd()); bz.push(-1.0 + 2.0 * rnd()); fq.push([1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 3), 1 + Math.floor(rnd() * 2), rnd() * TAU, rnd() * TAU]); }
    // plot
    var X0 = 5.7, Y0 = -2.9, WX = 4.2, WY = 5.4, KM = 0.2, vmax = 1;
    function vS(s) { return s / (KM + s) / (1 / (KM + 1)); }
    var ax = C.cyls(2, C.phong({ color: 0xffffff, shininess: 20 }), 6); ax.set(0, X0, Y0, 0, X0, Y0 + WY + 0.5, 0, 0.05, 0x3b4a45); ax.set(1, X0, Y0, 0, X0 + WX + 0.5, Y0, 0, 0.05, 0x3b4a45); ax.done(); inner.add(ax);
    var cv = C.cyls(40, C.phong({ color: 0xffffff, shininess: 30 }), 6), px = X0, py = Y0;
    for (i = 1; i <= 40; i++) { var s2 = i / 40, qx = X0 + WX * s2, qy = Y0 + WY * vS(s2) * 0.93; cv.set(i - 1, px, py, 0, qx, qy, 0, 0.075, KELLY); px = qx; py = qy; }
    cv.done(); inner.add(cv);
    var vm = C.cyls(10, C.basic({ color: 0xffffff, transparent: true, opacity: 0.7 }), 4);
    for (i = 0; i < 10; i++) { var xa = X0 + (WX + 0.4) * i / 10 + 0.02, xb = xa + (WX + 0.4) / 10 * 0.55; vm.set(i, xa, Y0 + WY * 0.93, 0, xb, Y0 + WY * 0.93, 0, 0.03, 0xc9a227); }
    vm.done(); inner.add(vm);
    var lv = label(C, 'v', '#3b4a45', 0.55); lv.position.set(X0 - 0.5, Y0 + WY + 0.5, 0); inner.add(lv);
    var ls = label(C, '[S]', '#3b4a45', 0.55); ls.position.set(X0 + WX + 0.95, Y0 - 0.05, 0); inner.add(ls);
    var lm = label(C, 'Vmax', '#9a7d12', 0.5); lm.position.set(X0 + WX * 0.5, Y0 + WY * 0.93 + 0.5, 0); inner.add(lm);
    var dot = new T.Mesh(GEO.sph, C.phong({ color: GOLD, shininess: 80 })); dot.scale.setScalar(0.24); inner.add(dot);
    var drop = C.cyls(1, C.basic({ color: 0xffffff, transparent: true, opacity: 0.5 }), 4); inner.add(drop);
    var tau = PER / 6, siteL = [CS[0] * SCL, CS[1] * SCL, CS[2] * SCL];
    function hsh(c, e) { return frac(Math.sin(c * 12.9898 + e * 78.233 + 3.1) * 43758.5453); }
    function tick(t) {
      var u = ((t % PER) + PER) % PER, Sx = ss(0.3, 8.0, u) * (1 - ss(9.7, 10.7, u)), e, j, ph, c, p, occ, f = vS(Sx), sub, prd, x0, i0 = 0;
      for (i = 0; i < NS; i++) {
        var vis = ss(i / NS - 0.01, i / NS + 0.03, Sx);
        var w = TAU / PER;
        sw.set(i, bx[i] + 0.3 * Math.sin(w * fq[i][0] * u + fq[i][3]), by[i] + 0.25 * Math.cos(w * fq[i][1] * u + fq[i][4]), bz[i] + 0.25 * Math.sin(w * fq[i][2] * u + fq[i][3]), 0.26 * Math.max(vis, 0.0001), GOLD);
      }
      sw.done();
      for (e = 0; e < 3; e++) {
        ph = u / tau + e * 0.4; c = Math.floor(ph); p = ph - c; c = ((c % 6) + 6) % 6;
        occ = hsh(c, e) < f * 1.0 ? 1 : 0;
        var inf = 0, sA = 0, sB = 0, pos0 = [EX[e] + siteL[0], EY + siteL[1], siteL[2]], st = [EX[e] - 0.6, 3.4, 0.4];
        if (occ) {
          var arr = ss(0.0, 0.3, p), conv = ss(0.56, 0.64, p), lea = ss(0.7, 1.0, p);
          sA = ss(0.0, 0.08, p) * (1 - conv); sB = conv * (1 - ss(0.92, 1.0, p));
          inf = 0.6 * ss(0.2, 0.32, p) * (1 - ss(0.75, 0.95, p));
          sub = pairs[e][0]; prd = pairs[e][1];
          sub.visible = sA > 0.02; prd.visible = sB > 0.02;
          sub.position.set(st[0] + (pos0[0] - st[0]) * arr, st[1] + (pos0[1] - st[1]) * arr + 0.5 * Math.sin(Math.PI * arr), st[2] + (pos0[2] - st[2]) * arr); sub.scale.setScalar(0.5 * SCL * 1.05 * sA);
          prd.position.set(pos0[0] + 1.6 * lea, pos0[1] + 2.0 * lea, pos0[2] + 0.2 * lea); prd.scale.setScalar(0.5 * SCL * 1.05 * sB);
        } else { pairs[e][0].visible = false; pairs[e][1].visible = false; }
        ens[e].morphTargetInfluences[0] = inf; ens[e].morphTargetInfluences[1] = 0;
      }
      var dx = X0 + WX * Sx, dy = Y0 + WY * f * 0.93; dot.position.set(dx, dy, 0.1); dot.visible = Sx > 0.005 || true;
      drop.set(0, dx, Y0, 0, dx, dy, 0, 0.025, 0x3b4a45); drop.done();
    }
    tick(0);
    return { obj: g, r: 8.4, tick: tick, noSpin: true, fit: 2.75 };
  }

  /* energy profile with and without enzyme -------------------------------------------------- */
  function modeEnergy(C, L) {
    var T = C.T, g = new T.Group(), inner = new T.Group(), i, PER = 11.5;
    g.add(inner); inner.position.set(0, -0.7, 0);
    function V(x, H, dip) {
      return -0.9 * (1 + Math.tanh(x * 0.9)) + H * Math.exp(-Math.pow(x / 0.95, 2)) - dip * Math.exp(-Math.pow((x + 2.0) / 0.62, 2));
    }
    var HU = 3.6, HC = 1.7, X = 56, LX = 5.2;
    function curve(H, dip, z, col, rad) {
      var cy = C.cyls(X, C.phong({ color: 0xffffff, shininess: 40 }), 6), px = -LX, py = V(-LX, H, dip);
      for (var q = 1; q <= X; q++) { var x = -LX + 2 * LX * q / X, y = V(x, H, dip); cy.set(q - 1, px, py, z, x, y, z, rad, col); px = x; py = y; }
      cy.done(); inner.add(cy);
    }
    curve(HU, 0, -0.3, 0x8d9b95, 0.085); curve(HC, 0.45, 0.3, KELLY, 0.1);
    var ax = C.cyls(2, C.phong({ color: 0xffffff, shininess: 20 }), 6);
    ax.set(0, -LX - 0.7, -2.7, 0, -LX - 0.7, 4.6, 0, 0.05, 0x3b4a45); ax.set(1, -LX - 0.7, -2.7, 0, LX + 0.9, -2.7, 0, 0.05, 0x3b4a45); ax.done(); inner.add(ax);
    var tip1 = new T.Mesh(C.g(new T.ConeGeometry(0.17, 0.4, 8)), C.phong({ color: 0x3b4a45 })); tip1.position.set(-LX - 0.7, 4.75, 0); inner.add(tip1);
    var tip2 = new T.Mesh(tip1.geometry, tip1.material); tip2.position.set(LX + 1.05, -2.7, 0); tip2.rotation.z = -Math.PI / 2; inner.add(tip2);
    function tag(txt, x, y, col, h) { var s = label(C, txt, col, h || 0.6); s.position.set(x, y, 0.6); inner.add(s); }
    tag(L.S || 'S', -4.3, 1.25, '#3b4a45', 0.62); tag(L.P || 'P', 4.3, -0.55, '#3b4a45', 0.62);
    tag(L.no || 'no enzyme', -0.1, HU + 0.7, '#6f7f78', 0.5); tag(L.yes || 'with enzyme', 3.1, HC - 0.1, '#00664a', 0.5);
    var tag2 = label(C, L.E || 'ES', '#00664a', 0.45); tag2.position.set(-2.0, V(-2.0, HC, 0.45) - 0.6, 0.6); inner.add(tag2);
    var GEO = partGeos(C);
    var bu = new T.Mesh(GEO.sph, C.phong({ color: 0x6f7f78, shininess: 80 })), bc = new T.Mesh(GEO.sph, C.phong({ color: GOLD, shininess: 80 }));
    bu.scale.setScalar(0.3); bc.scale.setScalar(0.3); inner.add(bu); inner.add(bc);
    function ball(K, H, dip, z, mesh) {
      return function (u) {
        var o = [0, 0]; evalK(K, u, o, 2, 0);
        var x = o[0], y = V(x, H, dip), x2 = x + 0.05, y2 = V(x2, H, dip), nx = -(y2 - y), ny = (x2 - x), l = Math.hypot(nx, ny) || 1;
        mesh.position.set(x + nx / l * 0.34, y + ny / l * 0.34, z); mesh.scale.setScalar(0.3 * Math.max(o[1], 0.0001)); mesh.visible = o[1] > 0.02;
      };
    }
    function kb(t, x, s, e) { return [t, x, s, 0, 0, e || 0]; }
    var KU = [kb(0, -4.3, 0), kb(0.6, -4.3, 1), kb(3.0, -0.75, 1, 2), kb(3.2, -0.75, 1), kb(5.0, -3.4, 1, 3), kb(5.6, -3.4, 1), kb(7.9, -0.15, 1, 2), kb(8.3, 0.05, 1, 1), kb(8.9, 0.6, 1, 1), kb(10.5, 3.7, 1, 3), kb(10.9, 3.7, 0)];
    var KC = [kb(0, -4.3, 0), kb(0.5, -4.3, 1), kb(1.5, -4.3, 1), kb(2.6, -2.0, 1, 1), kb(3.2, -0.3, 1, 1), kb(4.4, 3.7, 1, 3), kb(4.8, 3.7, 0), kb(5.4, -4.3, 0), kb(5.9, -4.3, 1), kb(6.8, -4.3, 1), kb(7.8, -2.0, 1, 1), kb(8.4, -0.3, 1, 1), kb(9.6, 3.7, 1, 3), kb(10.0, 3.7, 0), kb(PER, -4.3, 0)];
    var fu = ball(KU, HU, 0, -0.3, bu), fc = ball(KC, HC, 0.45, 0.3, bc);
    function tick(t) { var u = ((t % PER) + PER) % PER; fu(u); fc(u); }
    tick(0);
    return { obj: g, r: 7.3, tick: tick, noSpin: true, fit: 2.75 };
  }

  var ALIAS = { ping_pong: 'pingpong', allosteric: 'allosteric_mwc', mwc: 'allosteric_mwc', knf: 'allosteric_knf', energy: 'energy_with_without', michaelis: 'es_p', lock_key: 'es_p', sequential: 'ordered', bisubstrate: 'ordered' };
  LV3D.add('enzyme_cycle', function (C, m) {
    var mode = ALIAS[m.mode] || m.mode, L = m.labels || {};
    switch (mode) {
      case 'induced_fit': return modeInduced(C, L);
      case 'competitive': return modeCompetitive(C, L);
      case 'noncompetitive': return modeNonComp(C, L);
      case 'uncompetitive': return modeUncomp(C, L);
      case 'covalent': return modeCovalent(C, L);
      case 'tsa': return modeTSA(C, L);
      case 'saturation': return modeSaturation(C, L);
      case 'ordered': return modeBisub(C, L, 'ordered');
      case 'random': return modeBisub(C, L, 'random');
      case 'pingpong': return modePingpong(C, L);
      case 'allosteric_mwc': return modeTetramer(C, L, false);
      case 'allosteric_knf': return modeTetramer(C, L, true);
      case 'energy_with_without': return modeEnergy(C, L);
      default: return modeEsP(C, L);
    }
  });
})();
/* e.js: membrane_process, rotary_motor, filament_motor (Biochemistry II scene kinds 3 to 5). */
(function () {
  var U = LV3D.util, TAU = Math.PI * 2;
  var GOLD = 0xc9a227, EGOLD = 0xe9bb2e, RED = 0xd65a4f, BLUE = 0x4f86a8, VIO = 0x8e6cc6, FOREST = 0x00664a, KELLY = 0x2f9e6e, TEAL = 0x3a9a98, SLATE = 0x3b4a45;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) {
    var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return (((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t));
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function eio(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function seg(u, a, b) { return eio((u - a) / (b - a)); }
  function pmod(x, p) { return ((x % p) + p) % p; }
  function win(u, a, b, c, d) { return seg(u, a, b) * (1 - seg(u, c, d)); }
  var _ls = null;
  // small text sprite (white halo so it reads over any colour); size k scales it
  function lab(C, txt, k, col) {
    var T = C.T, cv = document.createElement('canvas'), cx = cv.getContext('2d'), fs = 56, w, h = 84;
    cx.font = '700 ' + fs + 'px sans-serif'; w = Math.ceil(cx.measureText(txt).width) + 30; cv.width = w; cv.height = h;
    cx = cv.getContext('2d'); cx.font = '700 ' + fs + 'px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
    cx.lineWidth = 13; cx.strokeStyle = 'rgba(255,255,255,0.93)'; cx.strokeText(txt, w / 2, h / 2 + 3);
    cx.fillStyle = col || '#2e3b36'; cx.fillText(txt, w / 2, h / 2 + 3);
    var tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    C.m({ dispose: function () { tex.dispose(); } });
    var mat = C.m(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    var sp = new T.Sprite(mat); sp.renderOrder = 30; var kk = 0.0072 * (k || 1); sp.scale.set(w * kk, h * kk, 1); sp.userData.w = w * kk; return sp;
  }
  function ball(C, hex, op, seg_, ro) {
    var T = C.T, mesh = new T.Mesh(C.g(new T.SphereGeometry(1, seg_ || 14, seg_ ? seg_ - 4 : 10)), C.basic({ color: hex, transparent: true, opacity: op, depthWrite: false }));
    mesh.renderOrder = ro || 0; mesh.visible = false; return mesh;
  }
  // ellipsoid blob
  function blob(C, hex, rx, ry, rz, x, y, z, op) {
    var T = C.T, o = { color: hex, shininess: 55, emissive: 0x000000 };
    if (op && op < 1) { o.transparent = true; o.opacity = op; o.depthWrite = false; }
    var mt = C.phong(o), mesh = new T.Mesh(C.g(new T.SphereGeometry(1, 20, 14)), mt);
    mesh.scale.set(rx, ry, rz); mesh.position.set(x || 0, y || 0, z || 0); return mesh;
  }
  function glow(mesh, amt) { mesh.material.emissive.setHex(0xc9a227); mesh.material.emissive.multiplyScalar(0.3 * amt); }

  // bilayer cross-section patch: heads on both leaflets, single tail each, mint slab; holes = [{x, rx, rz}]
  function lipids(C, parent, x0, x1, yc, holes, seed, rows) {
    var T = C.T, rnd = U.rng(seed || 3), sp = 0.74, rz = rows || [-0.8, 0, 0.8], P = [], i, r, s, x, nx = Math.floor((x1 - x0) / sp), j, hole, n;
    for (s = -1; s <= 1; s += 2) for (r = 0; r < rz.length; r++) for (i = 0; i < nx; i++) {
      x = x0 + (i + 0.5) * sp + (r % 2 ? sp * 0.3 : -sp * 0.1) + (rnd() - 0.5) * 0.12; hole = false;
      for (j = 0; holes && j < holes.length; j++) if (Math.abs(x - holes[j].x) < holes[j].rx + 0.12 && Math.abs(rz[r]) < (holes[j].rz || 1.3)) hole = true;
      if (!hole) P.push([x, s, rz[r] + (rnd() - 0.5) * 0.1, rnd() < 0.5 ? 0x9bbccb : 0x86adbf]);
    }
    n = P.length;
    var hd = C.spheres(n, C.phong({ color: 0xffffff, shininess: 60, spec: 0x666666 }), [6, 4]), tl = C.cyls(n, C.phong({ color: 0xffffff, shininess: 20 }), 4);
    for (i = 0; i < n; i++) { var p = P[i]; hd.set(i, p[0], yc + p[1] * 0.8, p[2], 0.31, p[3]); tl.set(i, p[0], yc + p[1] * 0.55, p[2], p[0], yc + p[1] * 0.04, p[2], 0.1, 0xe8d79a); }
    hd.done(); tl.done(); parent.add(tl); parent.add(hd);
    var slab = new T.Mesh(C.g(new T.BoxGeometry(x1 - x0, 1.1, 2.6)), C.m(new T.MeshPhongMaterial({ color: 0xe6f2ed, transparent: true, opacity: 0.3, depthWrite: false })));
    slab.position.set((x0 + x1) / 2, yc, 0); parent.add(slab);
  }
  function sides(C, g, top, bot, y, x) {
    var a = lab(C, top, 0.82, '#5d7b72'); a.position.set(x, y, 0.5); g.add(a);
    var b = lab(C, bot, 0.82, '#5d7b72'); b.position.set(x, -y, 0.5); g.add(b);
  }
  function dotRow(arr, i) { return arr[i % arr.length]; }

  /* ============================================================ membrane_process: etc */
  var SPEC = { I: [1.45, 1.9, FOREST], II: [0.95, 1.5, TEAL], III: [1.25, 1.9, KELLY], IV: [1.05, 1.75, FOREST], PSII: [1.4, 1.9, KELLY], 'cyt b6f': [1.2, 1.8, TEAL], PSI: [1.3, 1.8, FOREST] };
  var SPC = [FOREST, KELLY, TEAL, VIO];
  var HDEF = { I: 4, III: 4, IV: 2, 'cyt b6f': 4, PSII: 2 };
  var SRC = { I: 'NADH', II: 'FADH2', PSII: 'H2O' };
  function etcScene(C, m) {
    var T = C.T, g = new T.Group(), i, k, h, thy = !!(m.thylakoid || m.variant === 'thylakoid');
    var def = thy ? ['PSII', 'PQ', 'cyt b6f', 'PC', 'PSI', 'Fd', 'NADP+'] : ['I', 'Q', 'III', 'cyt c', 'IV', 'O2'];
    var names = (m.complexes && m.complexes.length) ? m.complexes : (m.carriers && m.carriers.length ? m.carriers : def);
    function isAcc(n) { return /^(O2|NADP\+?|NAD\+?)$/i.test(n); }
    function carLoc(n) { if (/^(Q|PQ|UQ|CoQ|QH2|PQH2)$/i.test(n)) return 'mem'; if (/^(Fd|ferredoxin)/i.test(n)) return 'bot'; if (/^(cyt|PC|plastocyanin)/i.test(n)) return 'top'; return null; }
    var cxn = [], car = [], acc = null, pend = null, finalCar = null;
    names.forEach(function (n) {
      if (isAcc(n)) acc = n; else if (carLoc(n)) pend = n; else { if (cxn.length) car.push(pend); pend = null; cxn.push(n); }
    });
    finalCar = pend;
    if (!cxn.length) { cxn = ['I', 'III', 'IV']; car = ['Q', 'cyt c']; }
    var n = cxn.length, gap = n <= 3 ? 4.6 : 3.5, xs = [], sz = [], blobs = [], holes = [], hp = m.h_per_pair || {};
    acc = acc || (thy ? 'NADP+' : 'O2');
    for (i = 0; i < n; i++) {
      xs[i] = (i - (n - 1) / 2) * gap; var s = SPEC[cxn[i]] || [1.1, 1.8, SPC[i % 4]]; sz[i] = s;
      var b = blob(C, s[2], s[0], s[1], 1.0, xs[i], 0, 0, 0.96); g.add(b); blobs.push(b); holes.push({ x: xs[i], rx: s[0], rz: 1.4 });
      var lb = lab(C, cxn[i], 1.0, '#1f2b27'); lb.position.set(xs[i], -0.05, 1.3); g.add(lb);
    }
    lipids(C, g, -7.7, 7.7, 0, holes, 5);
    sides(C, g, m.label_out || (thy ? 'lumen' : 'IMS'), m.label_in || (thy ? 'stroma' : 'matrix'), 4.4, 0);
    // timing
    var DW = 1.0, tt = 0.9, A = [], RS = [], RE = [];
    for (i = 0; i < n; i++) { A[i] = tt; tt += DW; if (i < n - 1) { RS[i] = tt; var R = car[i] ? 1.8 : 1.0; RE[i] = tt + R; tt += R; } }
    var EX = tt, D = tt + 0.9, PER = Math.max(10, Math.ceil(D + 1.8));
    var srcTop = thy && cxn[0] === 'PSII';
    var ps = [xs[0] - 1.9, srcTop ? 3.0 : -3.0], pa = [xs[n - 1] + 1.9, -3.0];
    var srcL = m.source || SRC[cxn[0]]; if (srcL) { var sl = lab(C, srcL, 0.9, '#2e3b36'); sl.position.set(ps[0] - 0.4, ps[1] + (srcTop ? 0.65 : -0.65), 0.6); g.add(sl); }
    var al = lab(C, acc + (thy ? '' : ''), 0.9, '#2e3b36'); al.position.set(pa[0] + 0.2, pa[1] - 0.65, 0.6); g.add(al);
    // carriers
    var CN = 2, carM = C.spheres(CN * (n - 1), C.phong({ color: 0xffffff, shininess: 80, spec: 0x777777 }), [12, 8]); g.add(carM);
    var cinfo = [];
    for (i = 0; i < n - 1; i++) {
      var loc = car[i] ? carLoc(car[i]) : null, ya, yb, A0, B0;
      if (loc === 'mem') { ya = 0.05; yb = 0.05; A0 = [xs[i] + sz[i][0] + 0.45, ya]; B0 = [xs[i + 1] - sz[i + 1][0] - 0.45, yb]; }
      else if (loc === 'bot') { A0 = [xs[i] + sz[i][0] * 0.6, -1.6]; B0 = [xs[i + 1] - sz[i + 1][0] * 0.6, -1.6]; }
      else { A0 = [xs[i] + sz[i][0] * 0.6, 1.62]; B0 = [xs[i + 1] - sz[i + 1][0] * 0.6, 1.62]; }
      cinfo.push({ loc: loc, A: A0, B: B0, col: loc === 'mem' ? VIO : BLUE, r: loc === 'mem' ? 0.34 : 0.4 });
      if (car[i]) { var cl = lab(C, car[i], 0.8, '#2e3b36'); g.add(cl); cinfo[i].sp = cl; }
    }
    if (finalCar) { var fl = lab(C, finalCar, 0.8, '#2e3b36'); fl.position.set(xs[n - 1] + 1.0, -2.25, 0.8); g.add(fl); var fm = ball(C, BLUE, 1, 12, 2); fm.visible = true; fm.scale.setScalar(0.34); fm.position.set(xs[n - 1] + 1.0, -1.85, 0.5); fm.material.depthTest = false; g.add(fm); }
    // electrons
    var el = C.spheres(2, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]), eh = C.spheres(2, C.basic({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false }), [10, 8]);
    el.renderOrder = 8; eh.renderOrder = 7; g.add(el); g.add(eh);
    var elab = lab(C, 'e-', 0.9, '#7a5c00'); g.add(elab);
    // protons
    var showP = m.show !== 'electrons', slots = [], cnt = 0;
    for (k = 0; k < 2; k++) for (i = 0; i < n; i++) { var H = hp[cxn[i]] !== undefined ? hp[cxn[i]] : (HDEF[cxn[i]] || 0); for (h = 0; h < H; h++) slots.push({ k: k, i: i, h: h, H: H }); }
    var rnd = U.rng(11), NS = slots.length;
    for (i = 0; i < NS; i++) { var sl2 = slots[i]; sl2.dx = (rnd() - 0.5) * 14; sl2.dy = 1.5 + rnd() * 1.7; sl2.dz = (rnd() - 0.5) * 1.5; sl2.ph = rnd() * TAU; sl2.te = A[sl2.i] + 0.25 + sl2.h * 0.16; sl2.water = thy && cxn[sl2.i] === 'PSII'; }
    var NA = 10, NB = 3, AM = [];
    for (i = 0; i < NA + NB; i++) AM.push([(rnd() - 0.5) * 14, i < NA ? 1.5 + rnd() * 1.8 : -1.5 - rnd() * 1.6, (rnd() - 0.5) * 1.6, rnd() * TAU]);
    var pr = C.spheres(NS + NA + NB, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]); pr.renderOrder = 6; g.add(pr);
    var hl = []; for (i = 0; i < 3; i++) { var hs = lab(C, 'H+', 0.8, '#a3372d'); hs.visible = false; g.add(hs); hl.push(hs); }
    var hsl = [Math.floor(NS * 0.2), Math.floor(NS * 0.55), Math.floor(NS * 0.8)];
    var ep = [0, 0, 0], tmp = [0, 0, 0];
    function carPos(ci, tau, out) { // returns carrier position; also ride progress in out[2]
      var c = cinfo[ci], s, r, f, a = c.A, b = c.B, arc = c.loc === 'mem' ? 0 : (c.loc === 'bot' ? -0.45 : 0.45);
      if (tau < RS[ci]) { out[0] = a[0]; out[1] = a[1]; out[2] = -1; return; }
      if (tau < RE[ci]) { s = (tau - RS[ci]) / (RE[ci] - RS[ci]); f = seg(s, 0.15, 0.85); out[0] = lerp(a[0], b[0], f); out[1] = lerp(a[1], b[1], f) + arc * Math.sin(Math.PI * f); out[2] = s; return; }
      r = seg(tau, RE[ci] + 0.4, RE[ci] + 2.4); out[0] = lerp(b[0], a[0], r); out[1] = lerp(b[1], a[1], r) + arc * 0.7 * Math.sin(Math.PI * r); out[2] = 2;
    }
    function ePos(tau, o) { // electron position and visibility into o[0..3]
      var s, i2, vis = seg(tau, 0, 0.3) * (1 - seg(tau, D - 0.3, D));
      o[3] = vis;
      if (tau < A[0]) { s = eio(tau / A[0]); o[0] = lerp(ps[0], xs[0], s); o[1] = lerp(ps[1], 0.2, s); o[2] = 0.9; return; }
      for (i2 = 0; i2 < n; i2++) {
        if (tau < A[i2] + DW) { o[0] = xs[i2] + 0.12 * Math.sin(5 * tau); o[1] = 0.2 + 0.1 * Math.cos(5 * tau); o[2] = 0.9; return; }
        if (i2 < n - 1 && tau < RE[i2]) {
          s = (tau - RS[i2]) / (RE[i2] - RS[i2]);
          if (car[i2]) {
            carPos(i2, tau, tmp);
            if (s < 0.15) { f2(o, xs[i2], 0.2, tmp[0], tmp[1], eio(s / 0.15)); } else if (s > 0.85) { f2(o, tmp[0], tmp[1], xs[i2 + 1], 0.2, eio((s - 0.85) / 0.15)); } else { o[0] = tmp[0]; o[1] = tmp[1]; }
          } else { var f = eio(s); o[0] = lerp(xs[i2], xs[i2 + 1], f); o[1] = 0.2 + 0.0 * f; }
          o[2] = 0.9; return;
        }
      }
      s = eio((tau - EX) / 0.9); o[0] = lerp(xs[n - 1], pa[0], s); o[1] = lerp(0.2, pa[1], s); o[2] = 0.9;
    }
    function f2(o, x0, y0, x1, y1, f) { o[0] = lerp(x0, x1, f); o[1] = lerp(y0, y1, f); }
    var gl = []; for (i = 0; i < n; i++) gl.push(0);
    function tick(t) {
      var tau, kk, v, j, u, s, sl3, x, y, z, rr, pu;
      for (i = 0; i < n; i++) gl[i] = 0;
      for (kk = 0; kk < 2; kk++) {
        tau = pmod(t + kk * PER / 2, PER); ePos(tau, ep); v = ep[3];
        el.set(kk, ep[0], ep[1], ep[2], 0.19 * Math.max(v, 0.001), EGOLD); eh.set(kk, ep[0], ep[1], ep[2], 0.42 * Math.max(v, 0.001) * (1 + 0.12 * Math.sin(7 * t + kk)), 0xffe28a);
        if (kk === 0) { elab.position.set(ep[0] + 0.55, ep[1] + 0.55, 1.0); elab.visible = v > 0.05; }
        for (i = 0; i < n; i++) gl[i] = Math.max(gl[i], seg(tau, A[i] - 0.1, A[i] + 0.2) * (1 - seg(tau, A[i] + DW, A[i] + DW + 0.6)));
        for (i = 0; i < n - 1; i++) {
          carPos(i, tau, tmp); carM.set(kk * (n - 1) + i, tmp[0], tmp[1], 0.3, cinfo[i].r, cinfo[i].col);
          if (kk === 0 && cinfo[i].sp) { cinfo[i].sp.position.set(tmp[0], tmp[1] + (cinfo[i].loc === 'bot' ? -0.75 : 0.75), 0.9); }
        }
      }
      el.done(); eh.done(); carM.done();
      for (i = 0; i < n; i++) glow(blobs[i], gl[i]);
      // protons
      for (j = 0; j < NS; j++) {
        sl3 = slots[j]; u = pmod(t + sl3.k * PER / 2 - sl3.te, PER);
        var xc = xs[sl3.i] + (sl3.h - (sl3.H - 1) / 2) * 0.3, size = 0.2 * seg(u, 0, 0.15) * (1 - seg(u, PER - 1.4, PER - 0.2));
        if (!showP) size = 0;
        if (u < 0.95) {
          s = u / 0.95; if (sl3.water) { x = xc; y = lerp(3.0, 1.7, eio(s)); } else { x = lerp(xc, xc + 0.15, s); y = lerp(-1.9, 1.9, eio(s)); }
          z = 0.2;
        } else {
          s = seg(u, 0.95, 2.8); var sx = sl3.water ? xc : xc + 0.15, sy = sl3.water ? 1.7 : 1.9;
          x = lerp(sx, sl3.dx, s) + 0.14 * Math.sin(1.3 * t + sl3.ph) * s; y = lerp(sy, sl3.dy, s) + 0.12 * Math.sin(1.7 * t + sl3.ph * 2) * s; z = sl3.dz * s;
        }
        pr.set(j, x, y, z, Math.max(size, 0.001), RED);
        for (k = 0; k < 3; k++) if (hsl[k] === j) { hl[k].visible = size > 0.12 && u > 0.6; hl[k].position.set(x + 0.1, y + 0.62, 0.9); }
      }
      for (j = 0; j < NA + NB; j++) { var a = AM[j]; pr.set(NS + j, a[0] + 0.15 * Math.sin(0.9 * t + a[3]), a[1] + 0.12 * Math.sin(1.1 * t + a[3] * 2), a[2], showP ? 0.16 : 0.001, RED); }
      pr.done();
    }
    tick(0);
    return { obj: g, r: 8.6, tick: tick, noSpin: true, fit: 2.85 };
  }

  /* ============================================================ membrane_process: proton_gradient */
  function gradScene(C, m) {
    var T = C.T, g = new T.Group(), i, j, unc = !!(m.uncoupler || m.show === 'uncoupler'), PER = 10, NP = 30, xp = -4.4, xc = 4.2, XK = [-1.4, 0.2, 1.8];
    var holes = [{ x: xp, rx: 1.4, rz: 1.4 }, { x: xc, rx: 1.65, rz: 1.4 }];
    lipids(C, g, -7.7, 7.7, 0, holes, 9);
    sides(C, g, m.label_out || 'IMS', m.label_in || 'matrix', 4.6, 0);
    var pump = blob(C, FOREST, 1.3, 1.9, 1.0, xp, 0, 0, 0.96); g.add(pump);
    var pl = lab(C, m.pump_label || 'ETC', 1.0, '#1f2b27'); pl.position.set(xp, -0.05, 1.3); g.add(pl);
    var f0a = blob(C, KELLY, 0.6, 1.45, 0.95, xc - 0.85, 0, 0, 0.96), f0b = blob(C, KELLY, 0.6, 1.45, 0.95, xc + 0.85, 0, 0, 0.96); g.add(f0a); g.add(f0b);
    var stalk = new T.Mesh(C.g(new T.CylinderGeometry(0.2, 0.2, 1.5, 10)), C.phong({ color: 0x6f8179, shininess: 50 })); stalk.position.set(xc, -2.1, 0); g.add(stalk);
    var f1 = blob(C, 0x5fae8f, 1.35, 1.05, 1.0, xc, -3.3, 0, 0.97); g.add(f1);
    var fl = lab(C, 'ATP synthase', 0.82, '#2e3b36'); fl.position.set(xc, -4.85, 0.6); g.add(fl);
    // protons
    var rnd = U.rng(23), H = [], B = [], cr = []; // top homes, bottom homes
    for (i = 0; i < NP; i++) { H.push([(rnd() - 0.5) * 13, 1.4 + rnd() * 1.9, (rnd() - 0.5) * 1.6, rnd() * TAU]); B.push([-6.4 + rnd() * 8.0, -1.5 - rnd() * 1.6, (rnd() - 0.5) * 1.4, rnd() * TAU]); }
    var pr = C.spheres(NP, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]); pr.renderOrder = 6; g.add(pr);
    var shell = C.spheres(NP, C.basic({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false }), [10, 8]); shell.renderOrder = 5; g.add(shell);
    var hl = [], hsl = [3, 11, 19]; for (i = 0; i < 3; i++) { var hs = lab(C, 'H+', 0.8, '#a3372d'); g.add(hs); hl.push(hs); }
    var ul = unc ? lab(C, m.carrier || 'weak acid', 0.82, '#5d4a8e') : null; if (ul) g.add(ul);
    var atp = C.spheres(1, C.basic({ color: 0xffffff, depthTest: false }), [12, 8]); atp.renderOrder = 7; g.add(atp);
    var al = lab(C, 'ATP', 0.9, '#7a5c00'); g.add(al);
    function P(a, b, f, o) { o[0] = lerp(a[0], b[0], f); o[1] = lerp(a[1], b[1], f); o[2] = lerp(a[2], b[2], f); }
    var o = [0, 0, 0], pE = [xp + 0.2, 1.9, 0.1], pB = [xp, -1.9, 0.1], ent = [0, 1.9, 0.1], ext = [0, -1.9, 0.1], tmp = [0, 0, 0], hom = [0, 0, 0], bo = [0, 0, 0];
    function tick(t) {
      var j2, psi, x, y, z, sc, sh, k, jt;
      for (j2 = 0; j2 < NP; j2++) {
        psi = pmod(t / PER + j2 / NP, 1); jt = H[j2][3];
        var cx2 = unc ? XK[j2 % 3] : xc; ent[0] = cx2; ext[0] = cx2;
        hom[0] = H[j2][0] + 0.18 * Math.sin(1.1 * t + jt); hom[1] = H[j2][1] + 0.14 * Math.sin(1.4 * t + jt * 2); hom[2] = H[j2][2];
        bo[0] = B[j2][0] + 0.15 * Math.sin(1.0 * t + jt); bo[1] = B[j2][1] + 0.12 * Math.sin(1.3 * t + jt * 2); bo[2] = B[j2][2];
        sh = 0;
        if (psi < 0.12) P(pE, hom, eio(psi / 0.12), o);
        else if (psi < 0.64) { o[0] = hom[0]; o[1] = hom[1]; o[2] = hom[2]; }
        else if (psi < 0.72) P(hom, ent, eio((psi - 0.64) / 0.08), o);
        else if (psi < 0.8) { P(ent, ext, eio((psi - 0.72) / 0.08), o); }
        else if (psi < 0.85) P(ext, bo, eio((psi - 0.8) / 0.05), o);
        else if (psi < 0.89) { o[0] = bo[0]; o[1] = bo[1]; o[2] = bo[2]; }
        else if (psi < 0.93) P(bo, pB, eio((psi - 0.89) / 0.04), o);
        else P(pB, pE, eio((psi - 0.93) / 0.07), o);
        pr.set(j2, o[0], o[1], o[2], 0.2, RED);
        for (k = 0; k < 3; k++) if (hsl[k] === j2) { hl[k].position.set(o[0] + 0.1, o[1] + 0.62, 0.9); }
        if (unc) {
          var vis = win(psi, 0.62, 0.68, 0.9, 0.94), sx, sy;
          if (psi < 0.8) { sx = o[0]; sy = o[1]; } else { var f = eio((psi - 0.8) / 0.1); sx = ext[0]; sy = lerp(ext[1], ent[1], f); }
          shell.set(j2, sx, sy, o[2], 0.5 * Math.max(vis, 0.001), 0xcdb8ee);
          if (j2 === 3) { ul.visible = vis > 0.3; ul.position.set(sx + 1.0, sy + (psi < 0.8 ? 0.9 : -0.8), 0.9); }
        } else shell.set(j2, 0, 0, 0, 0.001, 0xcdb8ee);
      }
      pr.done(); shell.done();
      var ua = pmod(t, PER / 3), av = unc ? 0 : win(ua, 0, 0.5, 2.4, 3.2);
      atp.set(0, xc + 1.0 + 1.5 * seg(ua, 0, 3.2), -3.3 - 0.35 * seg(ua, 0, 3.2), 0.4, 0.3 * Math.max(av, 0.001), EGOLD); atp.done();
      al.visible = av > 0.2; al.position.set(xc + 1.0 + 1.5 * seg(ua, 0, 3.2), -3.3 - 0.35 * seg(ua, 0, 3.2) + 0.7, 0.9);
      f1.scale.set(1.35, 1.05 + 0.03 * Math.sin(TAU * ua / (PER / 3)), 1.0);
    }
    tick(0);
    return { obj: g, r: 8.4, tick: tick, noSpin: true, fit: 2.85 };
  }

  /* ============================================================ membrane_process: q_cycle */
  function qScene(C, m) {
    var T = C.T, g = new T.Group(), i, k, PER = 12, HF = 6, RX = 2.9, RY = 2.1, RZ = 1.0;
    lipids(C, g, -7.2, 7.2, 0, [{ x: 0, rx: RX, rz: 1.4 }], 13);
    sides(C, g, m.label_out || 'IMS', m.label_in || 'matrix', 4.6, 0);
    var cb = blob(C, KELLY, RX, RY, RZ, 0, 0, 0, 0.93); g.add(cb);
    var cl = lab(C, 'III', 1.1, '#1f2b27'); cl.position.set(0.9, -1.3, 1.2); g.add(cl);
    function zs(x, y) { var q = 1 - (x / RX) * (x / RX) - (y / RY) * (y / RY); return RZ * Math.sqrt(Math.max(q, 0.02)) + 0.06; }
    var sites = { Qo: [-1.5, 0.95], Qi: [-1.5, -0.95], bL: [-0.7, 0.3], bH: [-0.7, -0.35], FeS: [0.45, 0.95], c1: [1.5, 0.7] };
    var key = {}, nm;
    for (nm in sites) {
      var s = sites[nm], isQ = nm === 'Qo' || nm === 'Qi', mesh = new T.Mesh(C.g(new T.SphereGeometry(1, 12, 8)), C.phong({ color: isQ ? 0x23403a : (nm === 'FeS' ? 0xd4a04a : 0x9b3d33), shininess: 50 }));
      mesh.scale.set(isQ ? 0.46 : 0.26, isQ ? 0.46 : 0.26, 0.16); mesh.position.set(s[0], s[1], zs(s[0], s[1]) - 0.02); g.add(mesh);
      key[nm] = [s[0], s[1], zs(s[0], s[1]) + 0.25];
    }
    var lo = lab(C, 'Qo', 0.85, '#1f2b27'); lo.position.set(-3.45, 1.45, 1.2); g.add(lo);
    var li = lab(C, 'Qi', 0.85, '#1f2b27'); li.position.set(-3.45, -1.45, 1.2); g.add(li);
    // quinones: Qa at Qo, Qb at Qi, one cyt c, electrons, protons
    var qa = ball(C, VIO, 1, 14, 3), qb = ball(C, VIO, 1, 14, 3), cc = ball(C, BLUE, 1, 14, 3);
    [qa, qb, cc].forEach(function (b) { b.material.depthTest = false; b.visible = true; g.add(b); });
    var ql = lab(C, 'QH2', 0.85, '#4a3a78'), q0 = lab(C, 'Q', 0.85, '#4a3a78'), cl2 = lab(C, 'cyt c', 0.85, '#25506b'), el = lab(C, 'e-', 0.9, '#7a5c00');
    g.add(ql); g.add(q0); g.add(cl2); g.add(el);
    var es = C.spheres(2, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]), eh = C.spheres(2, C.basic({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false }), [10, 8]);
    es.renderOrder = 8; eh.renderOrder = 7; g.add(es); g.add(eh);
    var NH = 4 + 2 + 6 + 3, rnd = U.rng(31), AM = [], j;
    var pr = C.spheres(NH, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]); pr.renderOrder = 6; g.add(pr);
    for (j = 0; j < 9; j++) AM.push([(rnd() - 0.5) * 12, j < 6 ? 1.6 + rnd() * 1.6 : -1.6 - rnd() * 1.5, (rnd() - 0.5) * 1.4, rnd() * TAU]);
    var hl = lab(C, 'H+', 0.8, '#a3372d'); g.add(hl);
    var POOL = [-4.4, 0.0], CP = [3.3, 2.1], CFAR = [6.0, 2.9];
    function L2(a, b, f, o) { o[0] = lerp(a[0], b[0], f); o[1] = lerp(a[1], b[1], f); }
    function tick(t) {
      var T12 = pmod(t, PER), r = Math.floor(T12 / HF), tr = T12 - r * HF, x, y, v, tmp = [0, 0];
      // Qa (at Qo): arrives with QH2, oxidised, leaves as Q
      var pa = [0, 0], qaState = 0, qv;
      if (tr < 0.9) { L2([-4.6, 0.6], key.Qo, eio(tr / 0.9), pa); qv = seg(tr, 0, 0.25); }
      else if (tr < 3.0) { pa = [key.Qo[0], key.Qo[1]]; qv = 1; } else if (tr < 4.4) { L2(key.Qo, [-4.6, 0.6], eio((tr - 3.0) / 1.4), pa); qv = 1 - seg(tr, 3.9, 4.4); } else { pa = [-4.6, 0.6]; qv = 0; }
      qaState = tr < 2.4 ? 0 : 1; // 0 = QH2, 1 = Q
      qa.position.set(pa[0], pa[1], 0.5); qa.scale.setScalar(0.4 * Math.max(qv, 0.001)); qa.material.color.setHex(qaState ? 0xb8a4e0 : 0x6d4fb0);
      ql.visible = qv > 0.5 && qaState === 0; q0.visible = qv > 0.5 && qaState === 1; ql.position.set(pa[0] - 0.4, pa[1] + 0.75, 1.2); q0.position.set(pa[0] - 0.4, pa[1] + 0.75, 1.2);
      // Qb (at Qi): present from round 0 start; oxidised Q, then semiquinone, then QH2; leaves in round 1
      var pb = [0, 0], qbv = 0, qbc;
      if (r === 0) { if (tr < 1.0) { L2([-4.6, -0.8], key.Qi, eio(tr / 1.0), pb); qbv = seg(tr, 0, 0.25); } else { pb = [key.Qi[0], key.Qi[1]]; qbv = 1; } qbc = tr < 3.4 ? 0xb8a4e0 : 0x9a80d2; }
      else { if (tr < 5.0) { pb = [key.Qi[0], key.Qi[1]]; qbv = 1; } else if (tr < 5.9) { L2(key.Qi, [-4.6, -0.8], eio((tr - 5.0) / 0.9), pb); qbv = 1 - seg(tr, 5.4, 5.9); } else { pb = [-4.6, -0.8]; qbv = 0; } qbc = tr < 4.4 ? 0x9a80d2 : 0x6d4fb0; }
      qb.position.set(pb[0], pb[1], 0.5); qb.scale.setScalar(0.4 * Math.max(qbv, 0.001)); qb.material.color.setHex(qbc);
      // cyt c: arrives empty, takes electron A, leaves
      var pc = [0, 0], cv;
      if (tr < 1.0) { L2(CFAR, CP, eio(tr / 1.0), pc); cv = seg(tr, 0, 0.3); } else if (tr < 3.6) { pc = [CP[0], CP[1]]; cv = 1; } else if (tr < 5.4) { L2(CP, CFAR, eio((tr - 3.6) / 1.8), pc); cv = 1 - seg(tr, 4.8, 5.4); } else { pc = CFAR; cv = 0; }
      cc.position.set(pc[0], pc[1], 0.5); cc.scale.setScalar(0.42 * Math.max(cv, 0.001)); cc.material.color.setHex(tr > 3.0 ? 0x2d6f9c : 0x6fa6cc);
      cl2.visible = cv > 0.5; cl2.position.set(pc[0], pc[1] + 0.8, 1.2);
      // electron A (high-potential path)
      var ea = [0, 0], av = 0;
      if (tr < 1.5) { av = 0; ea = key.Qo; } else if (tr < 2.0) { L2(key.Qo, key.FeS, eio((tr - 1.5) / 0.5), ea); av = 1; } else if (tr < 2.5) { L2(key.FeS, key.c1, eio((tr - 2.0) / 0.5), ea); av = 1; } else if (tr < 3.3) { L2(key.c1, [CP[0], CP[1]], eio((tr - 2.5) / 0.8), ea); av = 1; } else if (tr < 5.4) { ea = pc; av = 1 - seg(tr, 4.9, 5.4); } else { av = 0; ea = pc; }
      av *= seg(tr, 1.4, 1.6);
      // electron B (low-potential path)
      var eb = [0, 0], bv = 0;
      if (tr < 1.5) { bv = 0; eb = key.Qo; } else if (tr < 2.1) { L2(key.Qo, key.bL, eio((tr - 1.5) / 0.6), eb); bv = 1; } else if (tr < 2.7) { L2(key.bL, key.bH, eio((tr - 2.1) / 0.6), eb); bv = 1; } else if (tr < 3.4) { L2(key.bH, key.Qi, eio((tr - 2.7) / 0.7), eb); bv = 1; } else { eb = key.Qi; bv = 0; }
      bv *= seg(tr, 1.4, 1.6);
      es.set(0, ea[0], ea[1], 0.9, 0.19 * Math.max(av, 0.001), EGOLD); es.set(1, eb[0], eb[1], 0.9, 0.19 * Math.max(bv, 0.001), EGOLD);
      eh.set(0, ea[0], ea[1], 0.9, 0.42 * Math.max(av, 0.001), 0xffe28a); eh.set(1, eb[0], eb[1], 0.9, 0.42 * Math.max(bv, 0.001), 0xffe28a);
      es.done(); eh.done();
      el.visible = av > 0.3; el.position.set(ea[0] + 0.55, ea[1] + 0.55, 1.3);
      // protons: 2 released to IMS per half; 2 taken up at Qi in the second half
      var hlv = false;
      for (j = 0; j < 4; j++) {
        var rr = j >> 1, hh = j & 1, u = pmod(t - (rr * HF + 1.0 + hh * 0.3), PER), px, py, sz;
        var dst = [-2.6 + j * 1.6, 2.3 + (j % 2) * 0.8];
        if (u < 7) { var s2 = seg(u, 0, 1.6); px = lerp(key.Qo[0], dst[0], s2) + 0.12 * Math.sin(t * 1.3 + j) * s2; py = lerp(key.Qo[1], dst[1], s2) + 0.1 * Math.sin(t * 1.6 + j * 2) * s2; sz = 0.2 * seg(u, 0, 0.3) * (1 - seg(u, 6.0, 7.0)); }
        else { px = 0; py = 0; sz = 0; }
        pr.set(j, px, py, 0.4, Math.max(sz, 0.001), RED);
        if (j === 0) { hl.visible = sz > 0.1; hl.position.set(px + 0.1, py + 0.62, 1.0); }
      }
      for (j = 0; j < 2; j++) {
        var u2 = pmod(t - (HF + 3.6 + j * 0.3), PER), sz2 = 0, qx = 0, qy = 0;
        if (u2 < 1.2) { var s3 = eio(u2 / 1.2); qx = lerp(-3.0 + j * 1.5, key.Qi[0], s3); qy = lerp(-3.4, key.Qi[1] - 0.1, s3); sz2 = 0.2 * seg(u2, 0, 0.2) * (1 - seg(u2, 1.0, 1.2)); }
        pr.set(4 + j, qx, qy, 0.4, Math.max(sz2, 0.001), RED);
      }
      for (j = 0; j < 9; j++) { var a = AM[j]; pr.set(6 + j, a[0] + 0.15 * Math.sin(0.9 * t + a[3]), a[1] + 0.12 * Math.sin(1.1 * t + a[3] * 2), a[2], 0.16, RED); }
      pr.done();
    }
    tick(0);
    return { obj: g, r: 8.2, tick: tick, noSpin: true, fit: 2.75 };
  }

  /* ============================================================ membrane_process: transporter and shuttle */
  function transScene(C, m, shuttle) {
    var T = C.T, g = new T.Group(), i, PER = 10, ty = m.type === 'symporter' || m.transport === 'symporter' ? 'sym' : 'anti';
    var out = m.dir === 'out', s0 = out ? -1 : 1, YF = 3.9, XF = 2.8;
    var cargo = m.cargo; if (typeof cargo === 'string') cargo = [cargo]; if (!cargo || !cargo.length) cargo = shuttle ? ['substrate', 'product'] : (ty === 'sym' ? ['H+', 'Pyr'] : ['ADP', 'ATP']);
    var nC = cargo.length, pre, X, dst, counter = m.counter || (shuttle ? null : cargo[1] || 'B');
    if (shuttle) {
      if (nC === 1) { pre = [cargo[0]]; X = cargo[0]; dst = [cargo[0]]; }
      else if (nC === 2) { pre = [cargo[0]]; X = cargo[0]; dst = [cargo[1]]; }
      else { var mid = Math.floor(nC / 2); pre = cargo.slice(0, mid); X = cargo[mid]; dst = cargo.slice(mid + 1); if (!dst.length) dst = [X]; }
    } else { pre = [cargo[0]]; X = cargo[0]; dst = [cargo[0]]; }
    lipids(C, g, -7.7, 7.7, 0, [{ x: 0, rx: 1.45, rz: 1.4 }], 17);
    sides(C, g, m.label_out || (m.outside ? String(m.outside).replace('intermembrane space', 'IMS') : (shuttle ? 'cytosol' : 'out')), m.label_in || (m.inside || (shuttle ? 'matrix' : 'in')), 4.6, -6.0);
    var lobeL = blob(C, KELLY, 0.62, 1.55, 0.95, -0.78, 0, 0, 0.92), lobeR = blob(C, KELLY, 0.62, 1.55, 0.95, 0.78, 0, 0, 0.92); g.add(lobeL); g.add(lobeR);
    var cl = m.carrier || (shuttle ? null : (ty === 'sym' ? 'symporter' : 'antiporter'));
    if (cl) { var cs = lab(C, cl, 0.85, '#2e3b36'); cs.position.set(2.7, -1.35, 1.2); g.add(cs); }
    // tokens: A crosses with the main direction, B the other way
    var cA = shuttle ? 0xe0a73a : 0xe0a73a, cB = VIO;
    function mkTok(col) { var b = ball(C, col, 1, 16, 4); b.material.depthTest = false; b.visible = true; b.scale.setScalar(0.001); g.add(b); return b; }
    var tA = mkTok(cA), tB = mkTok(cB), tB2 = ty === 'sym' && !shuttle ? mkTok(cB) : null;
    var flash = ball(C, 0xffffff, 0.5, 14, 5); g.add(flash);
    var sprites = {}, curLab = {};
    function spr(txt) { if (!sprites[txt]) { var sp = lab(C, txt, 0.82, '#2e3b36'); sp.visible = false; g.add(sp); sprites[txt] = sp; } return sprites[txt]; }
    var allL = pre.concat([X], dst); allL.forEach(spr); if (counter) spr(counter);
    var cof = m.cofactors && m.cofactors.length > 1 ? m.cofactors : null, cofs = cof ? [spr(cof[0]), spr(cof[1])] : null;
    function show(txt, x, y) { var k; for (k in sprites) sprites[k].visible = false; return 0; }
    var seatA = [0, 0], A_far = [-2.6, YF * s0], A_dst = [2.6, -YF * s0], B_far = [2.6, -YF * s0], B_dst = [-2.6, YF * s0];
    var o = [0, 0], oo = 1;
    function openAmt(u) { if (u < 0.6) return lerp(1, 0, eio(u / 0.6)); if (u < 1.8) return lerp(0, -1, eio((u - 0.6) / 1.2)); if (u < 4.6) return -1; if (u < 5.2) return lerp(-1, 0, eio((u - 4.6) / 0.6)); if (u < 6.4) return lerp(0, 1, eio((u - 5.2) / 1.2)); return 1; }
    // position of A along its journey (u: seconds in cycle, the approach spans 8.4 to 10)
    function posA(u, off, outp) {
      var uu = pmod(u, PER), v = 0;
      if (uu >= 8.4) { var f = eio((uu - 8.4) / 1.6); outp[0] = lerp(A_far[0], seatA[0], f); outp[1] = lerp(A_far[1], seatA[1] + off, f); outp[2] = seg(uu, 8.4, 8.9); outp[3] = (uu - 8.4) / 1.6; return; }
      if (uu < 1.8) { outp[0] = seatA[0]; outp[1] = seatA[1] + off; outp[2] = 1; outp[3] = 1 + uu; return; }
      if (uu < 3.4) { var f2 = eio((uu - 1.8) / 1.6); outp[0] = lerp(seatA[0], A_dst[0], f2); outp[1] = lerp(seatA[1] + off, A_dst[1], f2); outp[2] = 1 - seg(uu, 2.9, 3.4); outp[3] = 4 + (uu - 1.8); return; }
      outp[2] = 0; outp[3] = 9;
    }
    function posB(u, outp) {
      var uu = pmod(u, PER);
      if (uu >= 3.0 && uu < 4.6) { var f = eio((uu - 3.0) / 1.6); outp[0] = lerp(B_far[0], 0, f); outp[1] = lerp(B_far[1], 0, f); outp[2] = seg(uu, 3.0, 3.5); return; }
      if (uu >= 4.6 && uu < 6.4) { outp[0] = 0; outp[1] = 0; outp[2] = 1; return; }
      if (uu >= 6.4 && uu < 8.0) { var f2 = eio((uu - 6.4) / 1.6); outp[0] = lerp(0, B_dst[0], f2); outp[1] = lerp(0, B_dst[1], f2); outp[2] = 1 - seg(uu, 7.5, 8.0); return; }
      outp[2] = 0;
    }
    var pa = [0, 0, 0, 0], pb = [0, 0, 0], pb2 = [0, 0, 0];
    function curA(ph) { // label for the A token given journey phase ph (0..1 approach, 1..4 in membrane, 4..5.6 exit)
      if (ph < 1) { var idx = Math.min(pre.length - 1, Math.floor(ph * pre.length / 0.7)); return pre[Math.max(0, idx)]; }
      if (ph < 5.1) return X; return dst[Math.min(dst.length - 1, Math.floor((ph - 5.1) * dst.length / 0.5))];
    }
    function tick(t) {
      var u = pmod(t, PER), k, lb, ph, fl = 0, fx = 0, fy = 0;
      oo = openAmt(u); var a = 0.3 * oo;
      lobeL.rotation.z = a; lobeR.rotation.z = -a;
      if (ty === 'sym' && !shuttle) { posA(u, -0.38, pa); posA(u - 0.6, 0.4, pb2); } else posA(u, 0, pa);
      tA.position.set(pa[0], pa[1], 0.6); tA.scale.setScalar(0.5 * Math.max(pa[2], 0.001));
      for (k in sprites) sprites[k].visible = false;
      if (pa[2] > 0.05) { lb = shuttle ? curA(pa[3] <= 1 ? pa[3] : (pa[3] < 4 ? pa[3] : (pa[3] >= 4 ? pa[3] + 1.1 : pa[3]))) : cargo[0]; var sp = sprites[lb]; sp.visible = true; sp.position.set(pa[0], pa[1] + 0.95 * (out ? -1 : 1) * 0 + 0.95, 1.3); }
      if (ty === 'sym' && !shuttle) {
        tB.position.set(pb2[0], pb2[1], 0.6); tB.scale.setScalar(0.42 * Math.max(pb2[2], 0.001)); tB.material.color.setHex(cB);
        if (pb2[2] > 0.05) { var s2 = sprites[cargo[1]]; s2.visible = true; s2.position.set(pb2[0], pb2[1] + 0.95, 1.3); }
        tB2.visible = false;
      } else {
        posB(u, pb); tB.position.set(pb[0], pb[1], 0.6); tB.scale.setScalar(0.5 * Math.max(pb[2], 0.001));
        if (counter && pb[2] > 0.05) { var s3 = sprites[counter]; s3.visible = true; s3.position.set(pb[0], pb[1] + (out ? 0.95 : 0.95), 1.3); }
      }
      // reaction flashes at the label changes (shuttle)
      if (shuttle) {
        var ev = 0;
        if (pre.length > 1) ev = Math.max(ev, win(pmod(u - 9.0, PER), 0, 0.15, 0.2, 0.9) * 1);
        var dd = pmod(u - 3.2, PER), evd = win(dd, 0, 0.15, 0.25, 1.0);
        if (dst.length > 0 && (dst[0] !== X)) { fl = evd; fx = A_dst[0]; fy = A_dst[1]; } else fl = 0;
        if (pre.length > 1) { var eo = win(pmod(u - 9.0, PER), 0, 0.15, 0.2, 0.9); if (eo > fl) { fl = eo; fx = lerp(A_far[0], seatA[0], 0.3); fy = lerp(A_far[1], 0, 0.3); } }
        flash.visible = fl > 0.02; flash.position.set(fx, fy, 0.6); flash.scale.setScalar(0.5 + 0.9 * (1 - fl)); flash.material.opacity = 0.55 * fl; flash.material.color.setHex(0xfff0b0);
        if (cofs) { var cv = Math.max(win(pmod(u - 3.2, PER), 0, 0.2, 0.9, 1.4), 0); cofs[0].visible = false; cofs[1].visible = false; }
      } else flash.visible = false;
    }
    tick(0);
    return { obj: g, r: 8.2, tick: tick, noSpin: true, fit: 2.35 };
  }

  /* ============================================================ membrane_process: vesicle */
  function vesicleScene(C, m) {
    var T = C.T, g = new T.Group(), i, PER = 10, md = String(m.mode2 || m.variant || m.vmode || 'budding'), kind = /endo|receptor/.test(md) ? 'endo' : (/exo|insert/.test(md) ? 'exo' : 'bud');
    if (m.vesicle_type) md = m.vesicle_type;
    var NH = 42, fib = [];
    for (i = 0; i < NH; i++) { var yy = 1 - 2 * (i + 0.5) / NH, rr = Math.sqrt(1 - yy * yy), th = i * 2.399963; fib.push([rr * Math.cos(th), yy, rr * Math.sin(th)]); }
    var shell = new T.Mesh(C.g(new T.SphereGeometry(1, 20, 14)), C.m(new T.MeshPhongMaterial({ color: 0xcfe6df, transparent: true, opacity: 0.42, depthWrite: false, shininess: 60 })));
    var hd = C.spheres(NH, C.phong({ color: 0x9bbccb, shininess: 60 }), [6, 4]); g.add(shell); g.add(hd);
    function setV(x, y, s, vis) {
      var k, R = 1.15 * s, v = Math.max(vis === undefined ? 1 : vis, 0.001);
      shell.position.set(x, y, 0); shell.scale.setScalar(Math.max(R * 0.94, 0.001) * (v > 0.002 ? 1 : 0.001));
      for (k = 0; k < NH; k++) hd.set(k, x + fib[k][0] * R, y + fib[k][1] * R, fib[k][2] * R, 0.23 * Math.max(s, 0.001) * v, 0x9bbccb);
      hd.done();
    }
    var cargo = C.spheres(5, C.phong({ color: 0xffffff, shininess: 70 }), [10, 8]); g.add(cargo);
    var blobsM = []; function mkB(col, r) { var b = blob(C, col, r, r * 1.2, r, 0, 0, 0, 1); b.material.depthTest = false; b.renderOrder = 4; g.add(b); blobsM.push(b); return b; }
    var tick, R = 8.2, fit = 2.2;
    if (kind === 'bud') {
      lipids(C, g, -8, -1.6, -2.6, [], 41); lipids(C, g, 1.6, 8, -2.6, [], 43);
      var A = [-4.8, -1.55], B = [4.8, -1.55], fl = ball(C, 0xfff0b0, 0.5, 14, 5); g.add(fl);
      var neck = C.cyls(1, C.phong({ color: 0x9bbccb }), 6); g.add(neck);
      var dl = lab(C, m.donor || 'donor', 0.82, '#5d7b72'); dl.position.set(-6.2, -4.6, 0.5); g.add(dl);
      var tl = lab(C, m.target || 'target', 0.82, '#5d7b72'); tl.position.set(6.2, -4.6, 0.5); g.add(tl);
      tick = function (t) {
        var u = pmod(t, PER), x, y, s, vis = 1, f;
        if (u < 2.2) { f = eio(u / 2.2); s = lerp(0.25, 1, f); x = A[0]; y = lerp(-2.2, A[1], f); }
        else if (u < 6.2) { f = eio((u - 2.2) / 4); x = lerp(A[0], B[0], f); y = A[1] + 1.4 * Math.sin(Math.PI * f); s = 1; }
        else if (u < 7.8) { f = eio((u - 6.2) / 1.6); x = B[0]; y = lerp(B[1], -2.45, f); s = lerp(1, 0.35, f); vis = 1 - seg(u, 7.2, 7.8); }
        else { x = B[0]; y = -2.45; s = 0.35; vis = 0; }
        if (u > 9.4) { vis = 0; }
        setV(x, y, s, vis);
        var k; for (k = 0; k < 5; k++) cargo.set(k, x + 0.4 * Math.cos(k * 1.9 + 0.5 * t) * s, y + 0.4 * Math.sin(k * 2.3 + 0.4 * t) * s, 0.2 * Math.sin(k * 3), 0.13 * s * Math.max(vis, 0.001), 0xe0a73a); cargo.done();
        neck.visible = u < 2.2; if (neck.visible) neck.set(0, A[0], -2.2, 0, A[0], lerp(-2.2, A[1] - 0.9, eio(u / 2.2)), 0, 0.12 * (1 - seg(u, 1.4, 2.2)) + 0.001, 0x9bbccb); neck.done();
        var ff = win(u, 6.6, 7.0, 7.2, 8.2); fl.visible = ff > 0.02; fl.position.set(B[0], -2.0, 0.6); fl.scale.setScalar(1.0 + 1.2 * (1 - ff)); fl.material.opacity = 0.5 * ff;
      };
    } else if (kind === 'exo') {
      lipids(C, g, -7.2, 7.2, 2.5, [], 47);
      var P0 = [-5, -2.6], P1 = [3.0, 0.75], gx = [2.2, 3.8];
      var bl = [mkB(KELLY, 0.42), mkB(KELLY, 0.42)];
      var gl = C.spheres(3, C.phong({ color: 0xffffff, shininess: 80 }), [10, 8]); g.add(gl);
      var glab = lab(C, 'glucose', 0.85, '#2e3b36'); g.add(glab);
      var pl = lab(C, m.pm_label || 'plasma membrane', 0.82, '#5d7b72'); pl.position.set(-4.6, 4.4, 0.5); g.add(pl);
      tick = function (t) {
        var u = pmod(t, PER), x, y, s, vis = 1, f, k, bf;
        if (u < 4.2) { f = eio(u / 4.2); x = lerp(P0[0], P1[0], f); y = lerp(P0[1], P1[1], f) + 0.6 * Math.sin(Math.PI * f); s = 1; bf = 0; }
        else if (u < 5.8) { f = eio((u - 4.2) / 1.6); x = P1[0]; y = lerp(P1[1], 2.1, f); s = lerp(1, 0.4, f); vis = 1 - seg(u, 5.1, 5.8); bf = f; }
        else { x = P1[0]; y = 2.1; s = 0.4; vis = 0; bf = 1; }
        var fadeOut = 1 - seg(u, 9.3, 9.9); if (u < 0.5) fadeOut = seg(u, 0, 0.5);
        setV(x, y, s, vis);
        for (k = 0; k < 2; k++) {
          var ang = k * 2.4 + 0.9 + 0.2 * Math.sin(t), vx = x + Math.sin(ang) * 1.15 * s * 0.9 + 0.0, vy = y + Math.cos(ang) * 1.15 * s;
          if (u < 4.2) { vx = x + Math.cos(ang) * 1.1; vy = y + Math.sin(ang) * 1.1; }
          var px = lerp(vx, gx[k], bf), py = lerp(vy, 2.5, bf);
          bl[k].position.set(px, py, 0.5); bl[k].scale.setScalar(0.4 * Math.max(fadeOut * (u < 4.2 ? vis : 1), 0.001)); bl[k].scale.y *= 1.5;
        }
        for (k = 0; k < 3; k++) cargo.set(k, x + 0.35 * Math.cos(k * 2 + 0.5 * t) * s, y + 0.3 * Math.sin(k * 2.3) * s, 0.2, 0.11 * s * Math.max(vis, 0.001), 0x8e6cc6); cargo.done();
        // glucose passes through the inserted transporters
        for (k = 0; k < 3; k++) {
          var gu = pmod(u - 6.0 - k * 0.9, PER), gvis = (gu < 2.2 && u > 5.8) ? win(gu, 0, 0.25, 1.9, 2.2) : 0, gxk = gx[k % 2];
          gl.set(k, gxk, lerp(4.4, 0.4, eio(gu / 2.2)), 0.6, 0.26 * Math.max(gvis, 0.001), 0xe0a73a);
          if (k === 0) { glab.visible = gvis > 0.3; glab.position.set(gxk + 0.9, lerp(4.4, 0.4, eio(gu / 2.2)), 1.2); }
        }
        gl.done();
      };
      fit = 2.25;
    } else {
      lipids(C, g, -8, 8, 2.8, [], 51);
      var ly = new T.Mesh(C.g(new T.SphereGeometry(1, 24, 16)), C.m(new T.MeshPhongMaterial({ color: VIO, transparent: true, opacity: 0.22, depthWrite: false, shininess: 50 }))); ly.position.set(4.6, -2.6, 0); ly.scale.setScalar(2.0); g.add(ly);
      var lyl = lab(C, 'lysosome', 0.85, '#5b4a8a'); lyl.position.set(4.6, -5.1, 0.5); g.add(lyl);
      var ldl = ball(C, 0xe0a73a, 1, 16, 4); ldl.material.depthTest = false; ldl.visible = true; g.add(ldl);
      var ll = lab(C, m.ligand || 'LDL', 0.9, '#2e3b36'); g.add(ll);
      var rl = lab(C, 'receptor', 0.8, '#1d5a41'); g.add(rl);
      var rec = [mkB(KELLY, 0.3), mkB(KELLY, 0.3)];
      var dots = C.spheres(6, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]); g.add(dots);
      var D0 = [0, 3.9], PIT = [0, 1.3], LY = [4.6, -2.6], rx = [-0.45, 0.45];
      tick = function (t) {
        var u = pmod(t, PER), x, y, s, vis = 1, f, k, lx, ly2, lv, ldv = 1;
        // ligand descends and binds
        if (u < 1.6) { f = eio(u / 1.6); lx = lerp(-1.8, 0, f); ly2 = lerp(D0[1] + 0.7, 3.5, f); lv = seg(u, 0, 0.4); }
        else if (u < 3.6) { f = eio((u - 1.6) / 2.0); lx = 0; ly2 = lerp(3.5, PIT[1], f); lv = 1; }
        else if (u < 7.0) { f = eio((u - 3.6) / 3.4); lx = lerp(0, LY[0], f); ly2 = lerp(PIT[1], LY[1] + 0.4, f); lv = 1; }
        else { lx = LY[0]; ly2 = LY[1] + 0.4; lv = 1 - seg(u, 7.0, 7.6); }
        if (u < 3.6) { f = seg(u, 1.6, 3.6); s = lerp(0.2, 1, f) * (u > 1.6 ? 1 : 0); x = 0; y = lerp(2.2, PIT[1], f); vis = u > 1.6 ? 1 : 0; }
        else if (u < 7.0) { f = eio((u - 3.6) / 3.4); s = 1; x = lerp(0, LY[0], f); y = lerp(PIT[1], LY[1] + 0.3, f); }
        else { f = eio((u - 7.0) / 1.4); x = LY[0]; y = LY[1] + 0.3; s = lerp(1, 0.2, f); vis = 1 - seg(u, 7.6, 8.4); }
        setV(x, y, s, vis);
        ldl.position.set(lx, ly2, 0.6); ldl.scale.setScalar(0.5 * Math.max(lv * (u < 7 ? 1 : 1), 0.001) * (u >= 3.6 && u < 7 ? 0.8 : 1)); ll.visible = lv > 0.5 && u < 5; ll.position.set(lx, ly2 + 0.95, 1.4);
        // receptors: on the membrane, riding the pit, then recycled back
        for (k = 0; k < 2; k++) {
          var px, py, bw = 1;
          if (u < 1.6) { px = rx[k] * 1.4; py = 2.75; }
          else if (u < 5.0) { px = lerp(rx[k] * 1.4, x + rx[k] * 1.2, seg(u, 1.6, 3.6)); py = lerp(2.75, y + 0.8, seg(u, 1.6, 3.6)); }
          else if (u < 8.8) { var fr = eio((u - 5.0) / 3.8); var bx = lerp(0, LY[0], eio(clamp((5.0 - 3.6) / 3.4, 0, 1))), by = lerp(PIT[1], LY[1] + 0.3, eio(clamp(1.4 / 3.4, 0, 1))) + 0.8; px = lerp(bx + rx[k], rx[k] * 1.4 + (k ? 1.6 : -1.6), fr); py = lerp(by, 2.75, fr); }
          else { px = rx[k] * 1.4; py = 2.75; }
          if (u > 9.0 && k === 0) bw = 1;
          rec[k].position.set(px, py, 0.5); rec[k].scale.set(0.3, 0.42, 0.3);
          if (k === 0) { rl.visible = u > 5.2 && u < 8.4; rl.position.set(px + 0.2, py + 0.7, 1.4); }
        }
        for (k = 0; k < 6; k++) { var dv = seg(u, 7.2, 8.0) * (1 - seg(u, 9.4, 9.9)); dots.set(k, LY[0] + 0.9 * Math.cos(k * 1.1 + 0.6 * t), LY[1] + 0.9 * Math.sin(k * 1.7 + 0.5 * t) * 0.9, 0.2 * Math.sin(k), 0.14 * Math.max(dv, 0.001), k % 2 ? 0xe0a73a : 0x7fd6b0); } dots.done();
        cargo.set(0, 0, 0, 0, 0.001, 0); for (k = 1; k < 5; k++) cargo.set(k, 0, 0, 0, 0.001, 0); cargo.done();
      };
      fit = 2.35; R = 8.4;
    }
    tick(0);
    return { obj: g, r: R, tick: tick, noSpin: true, fit: fit };
  }

  /* ============================================================ rotary_motor */
  function atpScene(C, m) {
    var T = C.T, g = new T.Group(), i, k, N = clamp(Math.round(+m.c_ring || 10), 8, 15), PER = 9, W = TAU / PER;
    var showSt = !!(m.states || m.mode === 'binding_change' || m.binding_change);
    lipids(C, g, -6.2, 6.2, 0, [{ x: 0, rx: 1.75, rz: 1.8 }], 61);
    sides(C, g, m.label_out || (m.direction ? 'lumen' : 'IMS'), m.label_in || (m.direction ? 'stroma' : 'matrix'), 3.6, -5.2);
    var RC = 1.15, cr = C.cyls(N, C.phong({ color: 0xffffff, shininess: 60 }), 8); g.add(cr);
    var cap = C.spheres(N * 2, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]); g.add(cap);
    var stat = blob(C, FOREST, 0.75, 1.6, 0.85, 2.15, 0, 0, 0.97); g.add(stat);
    var al = lab(C, 'a', 0.9, '#ffffff'); al.visible = false;
    var stalk = C.cyls(1, C.phong({ color: 0x6f8179, shininess: 40 }), 8); g.add(stalk);
    var gam = C.cyls(2, C.phong({ color: 0xc9a227, shininess: 70 }), 8); g.add(gam);
    var bst = new T.Mesh(C.g(new T.CylinderGeometry(0.2, 0.2, 2.8, 8)), C.phong({ color: 0x6f8179 })); bst.position.set(2.3, -2.0, 0); bst.rotation.z = 0.12; g.add(bst);
    // F1 hexamer
    var YF = -3.9, RF = 1.0, bet = [], alp = [], bc = [0x7cc3a2, 0x00664a, 0xb9d8cb];
    for (i = 0; i < 3; i++) {
      var tb = Math.PI / 2 + i * TAU / 3, ta = tb + Math.PI / 3;
      var b = blob(C, 0x2f9e6e, 0.8, 1.3, 0.8, RF * Math.cos(tb), YF, RF * Math.sin(tb), 0.97); b.userData.a = tb; g.add(b); bet.push(b);
      var a = blob(C, 0x9fb7ad, 0.8, 1.3, 0.8, RF * Math.cos(ta), YF, RF * Math.sin(ta), 0.97); g.add(a); alp.push(a);
    }
    var cls = [], ltr = ['L', 'T', 'O'];
    if (showSt) for (i = 0; i < 3; i++) { var a3 = []; for (k = 0; k < 3; k++) { var s = lab(C, ltr[k], 0.95, '#1f2b27'); s.visible = false; g.add(s); a3.push(s); } cls.push(a3); }
    var pr = C.spheres(N, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]); pr.renderOrder = 6; g.add(pr);
    var hl = lab(C, 'H+', 0.85, '#a3372d'); g.add(hl);
    var tok = C.spheres(6, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]); tok.renderOrder = 7; g.add(tok);
    var adpL = lab(C, 'ADP + Pi', 0.8, '#2e3b36'), atpL = lab(C, 'ATP', 0.9, '#7a5c00'); g.add(adpL); g.add(atpL);
    var l1 = lab(C, 'F1', 1.1, '#2e3b36'); l1.position.set(-2.6, YF - 0.3, 1.0); g.add(l1);
    var l0 = lab(C, 'F0', 1.1, '#2e3b36'); l0.position.set(-2.9, 1.1, 1.0); g.add(l0);
    stalk.set(0, 2.1, -1.5, 0, 1.3, YF + 0.8, 0.2, 0.0, 0xffffff); // placeholder, replaced below
    function stateColor(q) { // q in [0,3): 0 L,1 T,2 O -> colour with eased switching in the last part of each step
      var ix = Math.floor(q), f = seg(q - ix, 0.55, 1.0), A = [0, 1, 2][ix % 3], Bn = (ix + 1) % 3;
      return mix(bc[A], bc[Bn], f);
    }
    var rb = [0, 0, 0];
    function tick(t) {
      var th = W * t, j, ang, p, y, sz, x, z;
      for (j = 0; j < N; j++) {
        ang = TAU * j / N + th; x = RC * Math.cos(ang); z = RC * Math.sin(ang);
        cr.set(j, x, -0.8, z, x, 0.8, z, 0.27, j % 2 ? 0x7fcfae : 0x9fd9c0);
        cap.set(2 * j, x, 0.8, z, 0.27, j % 2 ? 0x7fcfae : 0x9fd9c0); cap.set(2 * j + 1, x, -0.8, z, 0.27, j % 2 ? 0x7fcfae : 0x9fd9c0);
        p = pmod(ang, TAU); sz = 0.2;
        if (p < 0.7) { y = lerp(2.9, 1.05, eio(p / 0.7)); sz = 0.2 * seg(p, 0, 0.25); }
        else if (p < TAU - 0.7) y = 1.05;
        else { var f = eio((p - (TAU - 0.7)) / 0.7); y = lerp(1.05, -2.9, f); sz = 0.2 * (1 - seg(f, 0.7, 1)); }
        pr.set(j, x, y, z + 0.1, Math.max(sz, 0.001), RED);
        if (j === 0) { hl.position.set(x + 0.3, y + 0.65, z + 1.0); hl.visible = sz > 0.1; }
      }
      cr.done(); cap.done(); pr.done();
      // gamma: crank with eccentric lower end
      var ex = 0.2 * Math.cos(th), ez = 0.2 * Math.sin(th);
      gam.set(0, 0, -0.8, 0, ex, YF + 0.9, ez, 0.2, 0xc9a227); gam.set(1, ex, YF + 0.9, ez, ex * 1.0, YF - 0.6, ez, 0.2, 0xe0b84a); gam.done();
      stalk.set(0, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff); stalk.done();
      // beta states (synthesis: L -> T -> O)
      var gq = th / (TAU / 3);
      for (j = 0; j < 3; j++) {
        var q = pmod(gq + j, 3), ix = Math.floor(q), fr = q - ix, st = ix % 3, b = bet[j], rad = 0;
        b.material.color.setHex(stateColor(q));
        // open subunit leans outward, tight one is compact
        var open = (st === 2 ? 1 - seg(fr, 0.55, 1) : 0) + (st === 1 ? seg(fr, 0.55, 1) : 0), tight = (st === 1 ? 1 - seg(fr, 0.55, 1) : 0) + (st === 0 ? seg(fr, 0.55, 1) : 0);
        rad = 0.14 * open - 0.05 * tight; b.position.set((RF + rad) * Math.cos(b.userData.a), YF, (RF + rad) * Math.sin(b.userData.a)); b.scale.set(0.8, 1.3 - 0.05 * tight, 0.8);
        if (showSt) { var cur = (fr > 0.75 ? (st + 1) % 3 : st); for (k = 0; k < 3; k++) { cls[j][k].visible = k === cur; cls[j][k].position.set(b.position.x * 1.05, YF + 1.9, b.position.z + 0.6); } }
      }
      // substrate in (O -> L) and product out (T -> O), at the front beta
      var ev, ph;
      for (k = 0; k < 6; k++) tok.set(k, 0, 0, 0, 0.001, 0);
      var inV = 0, outV = 0, ix2, jj;
      for (j = 0; j < 3; j++) {
        q = pmod(gq + j, 3); ix2 = Math.floor(q); fr = q - ix2;
        var bx = bet[j].position.x, bz = bet[j].position.z, ba = bet[j].userData.a;
        if (ix2 === 2) { // arriving ADP + Pi towards L at the end of the O step
          var fi = seg(fr, 0.1, 0.7); var rr = lerp(3.0, RF + 0.4, fi); tok.set(j, rr * Math.cos(ba), YF, rr * Math.sin(ba) + 0.3, 0.2 * seg(fr, 0.05, 0.2) * (1 - seg(fr, 0.8, 0.95)), 0x8e6cc6);
          if (Math.sin(ba) > 0.3 && fi > 0.05 && fi < 0.95) { adpL.visible = true; adpL.position.set(rr * Math.cos(ba), YF - 1.7, rr * Math.sin(ba) + 1.0); inV = 1; }
        }
        if (ix2 === 1 && fr > 0.5 || (ix2 === 0 && fr < 0.02)) { }
        if (ix2 === 0) { // ATP leaves right after the T -> O switch (start of the next O step uses q index 2 start; here: product leaves during early L? no, during first part of O)
        }
        if (ix2 === 2 && false) { }
      }
      // product leaving: the beta that just became O (q in [2, 2.6))
      for (j = 0; j < 3; j++) {
        q = pmod(gq + j, 3); ix2 = Math.floor(q); fr = q - ix2;
        if (ix2 === 2 && fr < 0.7) { var ba2 = bet[j].userData.a, fo = seg(fr, 0.0, 0.7), r2 = lerp(RF + 0.3, 3.1, fo); tok.set(3 + j, r2 * Math.cos(ba2), YF, r2 * Math.sin(ba2) + 0.3, 0.24 * win(fr, 0, 0.1, 0.55, 0.7), EGOLD); if (Math.sin(ba2) > 0.3) { atpL.visible = true; atpL.position.set(r2 * Math.cos(ba2), YF + 0.9, r2 * Math.sin(ba2) + 1.0); outV = 1; } }
      }
      if (!outV) atpL.visible = false; if (!inV) adpL.visible = false;
      tok.done();
    }
    tick(0);
    g.position.y = 0.8;
    return { obj: g, r: 7.2, tick: tick, noSpin: true, fit: 2.75 };
  }
  LV3D.add('rotary_motor', function (C, m) { return (m.mode === 'flagellum') ? flagScene(C, m) : atpScene(C, m); });

  function flagScene(C, m) {
    var T = C.T, g = new T.Group(), inner = new T.Group(), i, k, PER = 8, W = TAU / PER; inner.position.set(-0.3, -1.3, 0); g.add(inner);
    lipids(C, inner, -4.3, 4.3, -1.7, [{ x: 0, rx: 1.0, rz: 1.4 }], 71);
    lipids(C, inner, -4.3, 4.3, 0.9, [{ x: 0, rx: 0.8, rz: 1.4 }], 73);
    var pg = C.line([-4.3, -0.4, 0, -0.9, -0.4, 0, 0.9, -0.4, 0, 4.3, -0.4, 0], 0xbfa75a, 0.0); // none
    sides(C, inner, m.label_out || 'outside', m.label_in || 'cytoplasm', 5.6, -3.6); inner.children[inner.children.length - 2].position.y = 5.4; inner.children[inner.children.length - 1].position.y = -4.4;
    // rotor rings and stators
    var crg = new T.Mesh(C.g(new T.TorusGeometry(1.45, 0.34, 8, 28)), C.phong({ color: KELLY, shininess: 50 })); crg.rotation.x = Math.PI / 2; crg.position.y = -2.9; inner.add(crg);
    var ms = new T.Mesh(C.g(new T.TorusGeometry(0.85, 0.3, 8, 24)), C.phong({ color: FOREST, shininess: 50 })); ms.rotation.x = Math.PI / 2; ms.position.y = -1.7; inner.add(ms);
    var lp = new T.Mesh(C.g(new T.TorusGeometry(0.65, 0.22, 8, 22)), C.phong({ color: 0x3a9a98, shininess: 50 })); lp.rotation.x = Math.PI / 2; lp.position.y = 0.9; inner.add(lp);
    var rod = new T.Mesh(C.g(new T.CylinderGeometry(0.2, 0.2, 5.0, 10)), C.phong({ color: 0x6f8179, shininess: 60 })); rod.position.y = -0.2; inner.add(rod);
    var dots = C.spheres(12, C.phong({ color: 0xffffff, shininess: 70 }), [8, 6]); inner.add(dots);
    var rb = C.spheres(8, C.phong({ color: 0xffffff, shininess: 70 }), [8, 6]); inner.add(rb);
    var st = []; for (i = 0; i < 4; i++) { var a = 0.8 + i * Math.PI / 2, sb = blob(C, FOREST, 0.3, 0.75, 0.3, 1.95 * Math.cos(a), -1.75, 1.95 * Math.sin(a), 0.97); inner.add(sb); st.push(sb); }
    var pr = C.spheres(4, C.basic({ color: 0xffffff, depthTest: false }), [10, 8]); pr.renderOrder = 6; inner.add(pr);
    var hl = lab(C, 'H+', 0.85, '#a3372d'); inner.add(hl);
    // hook and filament centre line
    var NS = 42, SL = 0.14, d = [0.62, 0.78], ax = [], ay = [], s, ang0 = Math.PI / 2, cx = 0, cy = 0.9;
    var hookL = 1.4, dir = [0, 1];
    for (i = 0; i <= NS; i++) {
      s = i * SL; var f = clamp(s / hookL, 0, 1), an = lerp(Math.PI / 2, Math.atan2(d[1], d[0]), eio(f)); dir = [Math.cos(an), Math.sin(an)];
      if (i > 0) { cx += dir[0] * SL; cy += dir[1] * SL; } ax.push([cx, cy, dir[0], dir[1]]);
    }
    var fil = C.cyls(NS, C.phong({ color: 0xffffff, shininess: 60 }), 6); inner.add(fil);
    var fl = lab(C, m.filament_label || 'flagellum', 0.9, '#2e3b36'); inner.add(fl);
    var pos = []; for (i = 0; i <= NS; i++) pos.push([0, 0, 0]);
    function tick(t) {
      var ph = W * t, j, x, z, a2, r, nx, ny, off, e1x, e1y;
      crg.rotation.z = -ph; for (j = 0; j < 12; j++) { a2 = TAU * j / 12 + ph; dots.set(j, 1.45 * Math.cos(a2), -2.9, 1.45 * Math.sin(a2), 0.2, j % 3 === 0 ? 0xe0a73a : 0x9fd9c0); } dots.done();
      for (j = 0; j < 8; j++) { a2 = TAU * j / 8 + ph; rb.set(j, 0.28 * Math.cos(a2), -2.2 + j * 0.62 - 0.0, 0.28 * Math.sin(a2), 0.11, 0xe0a73a); } rb.done();
      for (i = 0; i <= NS; i++) {
        s = i * SL; r = 0.34 * seg(s, hookL * 0.9, hookL + 1.4); e1x = -ax[i][3]; e1y = ax[i][2];
        off = r * Math.cos(2.2 * s - ph * 1.6); var oz = r * Math.sin(2.2 * s - ph * 1.6);
        pos[i][0] = ax[i][0] + e1x * off; pos[i][1] = ax[i][1] + e1y * off; pos[i][2] = oz;
      }
      for (i = 0; i < NS; i++) fil.set(i, pos[i][0], pos[i][1], pos[i][2], pos[i + 1][0], pos[i + 1][1], pos[i + 1][2], i * SL < hookL ? 0.24 : 0.15, i % 2 ? 0x2f9e6e : 0x00664a);
      fil.done();
      fl.position.set(pos[NS - 6][0] + 0.9, pos[NS - 6][1] + 0.7, 1.2);
      for (j = 0; j < 4; j++) {
        var u = pmod(t / 2 + j * 0.25, 1), sj = st[j === 0 ? 0 : j]; var px = st[j].position.x, pz = st[j].position.z, f3 = eio(u);
        var yy = u < 0.45 ? lerp(3.0, -1.2, eio(u / 0.45)) : lerp(-1.2, -3.6, eio((u - 0.45) / 0.55)); pr.set(j, px, yy, pz + 0.45, 0.2 * seg(u, 0, 0.1) * (1 - seg(u, 0.9, 1)), RED);
        if (j === 0) { hl.position.set(px + 0.3, yy + 0.65, pz + 1.0); }
      }
      pr.done();
    }
    tick(0);
    return { obj: g, r: 7.0, tick: tick, noSpin: true, fit: 3.3 };
  }

  /* ============================================================ filament_motor */
  // kinesin (plus-end, rightwards) and dynein (minus-end, leftwards) walking on a microtubule that scrolls past the fixed motor
  function walkScene(C, m, dyn) {
    var T = C.T, g = new T.Group(), i, r, S = dyn ? 2.0 : 1.5, D = 1.1, sg = dyn ? -1 : 1, RM = 1.15;
    var rows = [-40, 0, 40, 80, 120], NC = 36, tub = C.spheres(rows.length * NC, C.phong({ color: 0xffffff, shininess: 55 }), [6, 4]); g.add(tub);
    var core = new T.Mesh(C.g(new T.CylinderGeometry(RM * 0.82, RM * 0.82, 24, 20, 1, true)), C.m(new T.MeshPhongMaterial({ color: 0xe6f2ed, transparent: true, opacity: 0.35, depthWrite: false, side: T.DoubleSide }))); core.rotation.z = Math.PI / 2; g.add(core);
    var hdM = [0, 1].map(function (k) { var mt = C.phong({ color: dyn ? VIO : (k ? FOREST : KELLY), shininess: 70 }), b = new T.Mesh(C.g(new T.SphereGeometry(1, 18, 12)), mt); b.scale.set(dyn ? 0.75 : 0.55, dyn ? 0.62 : 0.5, 0.5); g.add(b); return b; });
    var lk = C.cyls(3, C.phong({ color: 0x6f8179, shininess: 40 }), 6); g.add(lk);
    var ln = dyn ? C.cyls(2, C.phong({ color: 0xe0a030, shininess: 50 }), 6) : null; if (ln) g.add(ln);
    var lnL = dyn ? lab(C, 'linker', 0.7, '#8a5a00') : null; if (lnL) g.add(lnL);
    var JY = 3.3, cargo = new T.Mesh(C.g(new T.SphereGeometry(1.15, 20, 14)), C.m(new T.MeshPhongMaterial({ color: 0xe0b34e, transparent: true, opacity: 0.62, depthWrite: false, shininess: 60 }))); cargo.position.set(0, JY + 2.0, 0); g.add(cargo);
    var cl = lab(C, m.cargo_label || 'cargo', 0.85, '#2e3b36'); cl.position.set(0, JY + 3.4, 0.6); g.add(cl);
    var mlab = lab(C, dyn ? 'dynein' : 'kinesin', 0.95, '#1f2b27'); g.add(mlab);
    var atpL = lab(C, 'ATP', 0.85, '#7a5c00'), adpL = lab(C, 'ADP', 0.85, '#2e3b36'); g.add(atpL); g.add(adpL);
    // + end on the right: kinesin walks right (to +), dynein walks left (to \u2212)
    var ends = [lab(C, '+', 3.2, '#a3372d'), lab(C, '\u2212', 3.2, '#4f86a8')]; ends[0].position.set(6.6, -2.2, 0.6); ends[1].position.set(-6.6, -2.2, 0.6); g.add(ends[0]); g.add(ends[1]);
    var tl = lab(C, 'microtubule', 0.8, '#5d7b72'); tl.position.set(0, -2.9, 0.6); g.add(tl);
    var o = [0, 0];
    function tick(t) {
      var n = Math.floor(t / S), s = t / S - n, cb = (n - 0.5 + s) * D, sh = pmod(sg * cb, 2 * D), j, x, a, k, ev = n % 2, hp = [[0, 0], [0, 0]];
      for (r = 0; r < rows.length; r++) for (j = 0; j < NC; j++) {
        x = (j - NC / 2) * 0.55 - sh; a = rows[r] * Math.PI / 180;
        tub.set(r * NC + j, x, RM * Math.cos(a), RM * Math.sin(a), 0.27, (j % 2) ? 0x4f86a8 : 0x86b4d0);
      }
      tub.done();
      for (k = 0; k < 2; k++) {
        var stepping = (k === ev), xlat, lift = 0;
        if (stepping) { xlat = lerp((n - 1) * D, (n + 1) * D, eio(s)); lift = Math.sin(Math.PI * s) * 0.9; } else xlat = n * D;
        hp[k][0] = sg * (xlat - cb); hp[k][1] = RM + 0.5 + lift;
        hdM[k].position.set(hp[k][0], hp[k][1], 0.1); hdM[k].rotation.z = -0.3 * sg * (stepping ? Math.sin(Math.PI * s) : 0);
      }
      var mx = (hp[0][0] + hp[1][0]) / 2;
      for (k = 0; k < 2; k++) lk.set(k, hp[k][0], hp[k][1] + 0.3, 0.1, mx * 0.5, JY, 0.1, 0.09, 0x7f9189);
      lk.set(2, mx * 0.5, JY, 0.1, 0, JY + 1.0, 0, 0.14, 0x6f8179); lk.done();
      var lead = hp[1 - ev];
      atpL.visible = s < 0.55; atpL.position.set(lead[0] + 0.7 * sg, lead[1] + 0.8, 1.0);
      adpL.visible = s < 0.45; adpL.position.set(hp[ev][0] - 0.6 * sg, hp[ev][1] + 0.9, 1.0);
      mlab.position.set(3.4, JY + 0.6, 0.6);
      if (dyn) { // linker domain: primed (bent back) -> power stroke (swings toward the minus end) on the bound head; the stepping head resets it
        for (k = 0; k < 2; k++) {
          var phi = (k === ev) ? lerp(0.95, -0.95, eio(s)) : lerp(-0.95, 0.95, eio(s)); // angle from vertical, positive = toward the walking direction
          var lx = hp[k][0] + sg * Math.sin(phi) * 1.15, ly = hp[k][1] + Math.cos(phi) * 1.15;
          ln.set(k, hp[k][0], hp[k][1] + 0.1, 0.35, lx, ly, 0.35, 0.1, 0xe0a030);
          if (k !== ev) lnL.position.set(lx - sg * 0.5, ly + 0.55, 1.0);
        }
        ln.done();
      }
    }
    tick(0);
    g.position.y = -2.3;
    return { obj: g, r: 7.4, tick: tick, noSpin: true, fit: 2.85 };
  }

  function actinBeads(C, g, n, sp) { var b = C.spheres(n, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]); g.add(b); return b; }

  /* myosin cross-bridge cycle on an actin filament; one head cycles, the thin filament slides one stroke per cycle */
  function myoScene(C, m) {
    var T = C.T, g = new T.Group(), i, PER = 10, L = 2.4, HY = 1.0, HX = 0, HJ = HY + Math.sqrt(L * L - 1.2 * 1.2);
    var thick = new T.Mesh(C.g(new T.CylinderGeometry(0.7, 0.7, 17, 20)), C.phong({ color: 0xcfe0d8, shininess: 30, transparent: true, opacity: 0.9 })); thick.rotation.z = Math.PI / 2; thick.position.y = HJ + 2.2; g.add(thick);
    var NB = 28, ac = actinBeads(C, g, NB * 2); var idle = C.spheres(10, C.phong({ color: 0xffffff, shininess: 40 }), [8, 6]); g.add(idle);
    for (i = 0; i < 10; i++) { var ix = -7 + i * 1.55; if (Math.abs(ix) < 1.7) ix += 3.6 * (ix < 0 ? -1 : 1); idle.set(i, ix, HJ + 1.3, 0.35, 0.3, 0x8fb1a4); } idle.done();
    var hd = blob(C, FOREST, 0.62, 0.52, 0.5, 0, 0, 0, 1), lv = C.cyls(3, C.phong({ color: 0xffffff, shininess: 60 }), 8); g.add(hd); g.add(lv);
    var lc = C.spheres(1, C.phong({ color: 0xffffff, shininess: 70 }), [10, 8]); g.add(lc);
    var l1 = lab(C, 'ATP', 0.95, '#7a5c00'), l2 = lab(C, 'ADP + Pi', 0.85, '#2e3b36'), l3 = lab(C, 'Pi', 0.9, '#2e3b36'), l4 = lab(C, 'ADP', 0.9, '#2e3b36');
    [l1, l2, l3, l4].forEach(function (s) { g.add(s); });
    var ml = lab(C, 'myosin', 0.95, '#1f2b27'); ml.position.set(-6.2, HJ + 2.2, 1.2); g.add(ml);
    var al = lab(C, 'actin', 0.95, '#1f2b27'); al.position.set(6.4, -1.1, 0.8); g.add(al);
    function tick(t) {
      var u = pmod(t, PER), sh = -L * seg(u, 4.6, 8.0), j, x, ph, k, xh, lift = 0, st;
      for (j = 0; j < NB; j++) for (k = 0; k < 2; k++) {
        x = (j - NB / 2) * 0.6 + (k ? 0.3 : 0) + sh; ph = TAU * x / L + k * Math.PI; ac.set(j * 2 + k, x, 0.26 * Math.cos(ph), 0.26 * Math.sin(ph), 0.36, k ? 0xe3b94a : 0xd9a63a);
      }
      ac.done();
      if (u < 0.8) { xh = -1.2; lift = 0; } else if (u < 1.4) { xh = -1.2; lift = 0.9 * seg(u, 0.8, 1.4); }
      else if (u < 3.2) { xh = lerp(-1.2, 1.2, eio((u - 1.4) / 1.8)); lift = 0.9; } else if (u < 4.2) { xh = 1.2; lift = 0.9 * (1 - seg(u, 3.2, 4.2)); }
      else if (u < 4.6) { xh = 1.2; lift = 0; } else if (u < 8.0) { xh = lerp(1.2, -1.2, eio((u - 4.6) / 3.4)); lift = 0; } else { xh = -1.2; lift = 0; }
      var hy = HY + 0.18 + lift, hx = xh, hjy = HJ;
      hd.position.set(hx, hy, 0.1); hd.material.color.setHex(u > 1.4 && u < 4.4 ? 0x2f9e6e : FOREST);
      lv.set(0, hx, hy, 0.1, 0, hjy, 0.1, 0.17, 0x2f9e6e); lv.set(1, 0, hjy, 0.1, 0, hjy + 1.9, 0.2, 0.13, 0x6f8179); lv.set(2, 0, hjy + 1.9, 0.2, 0, hjy + 1.9, 0.2, 0.001, 0x6f8179); lv.done();
      lc.set(0, hx * 0.5, hy + (hjy - hy) * 0.5, 0.45, 0.26, 0x8e6cc6); lc.done();
      l1.visible = u < 1.1 || u > 9.6; l1.position.set(hx + 0.9, hy + 0.7, 1.2);
      l2.visible = u > 1.9 && u < 3.4; l2.position.set(hx + 0.2, hy + 0.9, 1.2);
      l3.visible = u > 4.2 && u < 5.4; l3.position.set(hx + 0.9, hy + 0.5, 1.2);
      l4.visible = u > 8.0 && u < 9.4; l4.position.set(hx + 0.9, hy + 0.7, 1.2);
    }
    tick(0);
    g.position.y = -2.4;
    return { obj: g, r: 8.2, tick: tick, noSpin: true, fit: 3.0 };
  }

  /* sarcomere: thick and thin filaments sliding, Z-discs approach the M-line */
  function slideScene(C, m) {
    var T = C.T, g = new T.Group(), i, PER = 9, LT = 3.5, TH = 3.3;
    var thin = C.cyls(6, C.phong({ color: 0xffffff, shininess: 50 }), 8), thick = C.cyls(2, C.phong({ color: 0xffffff, shininess: 40 }), 10);
    g.add(thin); g.add(thick);
    var ty = [-1.0, 1.0], thy = [-2.0, 0.0, 2.0], zd = [0, 1].map(function () { var z = new T.Mesh(C.g(new T.BoxGeometry(0.34, 5.6, 0.9)), C.phong({ color: 0xb99a2e, shininess: 50 })); g.add(z); return z; });
    var NHD = 2 * 2 * 7, hd = C.spheres(NHD, C.phong({ color: 0xffffff, shininess: 60 }), [6, 4]), hs = C.cyls(NHD, C.phong({ color: 0xffffff, shininess: 30 }), 4); g.add(hd); g.add(hs);
    for (i = 0; i < 2; i++) { thick.set(i, -TH, ty[i], 0, TH, ty[i], 0, 0.38, 0x00664a); } thick.done();
    var mb = C.cyls(1, C.basic({ color: 0x6f8179, transparent: true, opacity: 0.5 }), 4); mb.set(0, 0, -3.3, -0.4, 0, 3.3, -0.4, 0.03, 0xffffff); mb.done(); g.add(mb);
    var zl = [lab(C, 'Z', 1.0, '#6b5600'), lab(C, 'Z', 1.0, '#6b5600')]; g.add(zl[0]); g.add(zl[1]);
    var tl = lab(C, 'thick', 0.9, '#00664a'); tl.position.set(0, -3.1, 0.8); g.add(tl);
    var nl = lab(C, 'thin', 0.9, '#8a6a10'); g.add(nl);
    var ml = lab(C, 'M', 0.95, '#5d7b72'); ml.position.set(0, 3.7, 0.4); g.add(ml);
    function tick(t) {
      var u = pmod(t, PER), c = seg(u, 0.4, 4.4) * (1 - seg(u, 5.0, 8.6)), Z = lerp(5.0, 3.55, c), j, k, s, n, side, x, yt, tx, ty2, ph;
      for (s = 0; s < 2; s++) { var sg = s ? 1 : -1; zd[s].position.set(sg * Z, 0, 0); zl[s].position.set(sg * Z, 3.4, 0.6);
        for (j = 0; j < 3; j++) thin.set(s * 3 + j, sg * Z, thy[j], 0, sg * (Z - LT), thy[j], 0, 0.15, 0xe0a73a); }
      thin.done(); nl.position.set(-Z + 1.5, 2.55, 0.8);
      n = 0;
      for (k = 0; k < 2; k++) for (side = -1; side <= 1; side += 2) for (j = 0; j < 7; j++) {
        x = side * (0.9 + j * 0.34); ph = TAU * (j * 0.15 + k * 0.5) + t * 2.6; var sw = Math.sin(ph), yt0 = ty[k], tgt = k === 0 ? thy[1] : thy[1];
        var dir = k === 0 ? 1 : -1; // head reaches toward the thin filament at y = 0
        tx = x - side * (0.28 * sw) * (0.4 + 0.6 * c); ty2 = yt0 + dir * 0.95;
        hs.set(n, x, yt0 + dir * 0.3, 0, tx, ty2, 0, 0.055, 0x6f9c8c); hd.set(n, tx, ty2, 0.05, 0.15, 0x2f9e6e); n++;
      }
      hd.done(); hs.done();
    }
    tick(0);
    return { obj: g, r: 7.2, tick: tick, noSpin: true, fit: 2.35 };
  }

  /* treadmilling: subunits join at the plus end, leave at the minus end, the filament keeps its length */
  function treadScene(C, m) {
    if (m.filament === 'microtubule') return treadMT(C, m);
    var T = C.T, g = new T.Group(), i, PER = 6, NB = 16, SP = 0.6, LW = 2.4, X0 = -4.2;
    var N = (NB + 4) * 2, bd = actinBeads(C, g, N);
    var fr = C.spheres(5, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]); g.add(fr);
    var pl = lab(C, '+', 3.2, '#a3372d'); pl.position.set(5.9, -1.3, 0.6); g.add(pl); var mn = lab(C, '-', 3.2, '#4f86a8'); mn.position.set(-5.9, -1.3, 0.6); g.add(mn);
    var a1 = lab(C, 'ATP-actin', 0.9, '#7a5c00'); a1.position.set(4.9, 3.6, 0.8); g.add(a1);
    var a2 = lab(C, 'ADP-actin', 0.9, '#2e3b36'); a2.position.set(-4.6, -2.4, 0.8); g.add(a2);
    var LIGHT = 0xf0cf72, DARK = 0xa87c24, rnd = U.rng(7), FP = [];
    for (i = 0; i < 5; i++) FP.push([4.6 + rnd() * 2.0, 1.2 + rnd() * 2.2, (rnd() - 0.5) * 1.2, rnd() * TAU]);
    function tick(t) {
      var u = pmod(t, PER), sh = LW * u / PER, j, k, slot, x, ph, vis, rank, col, X, Y, Z, sc, tj, n = 0, f, endX = X0 + (NB - 1) * SP + LW * 0;
      for (slot = 0; slot < NB + 4; slot++) for (k = 0; k < 2; k++) {
        x = X0 + slot * SP + (k ? 0.3 : 0) + sh; ph = TAU * x / LW + k * Math.PI; Y = 0.28 * Math.cos(ph); Z = 0.28 * Math.sin(ph); sc = 0.36;
        rank = slot - 4 * u / PER; col = mix(DARK, LIGHT, clamp(rank / (NB - 1), 0, 1));
        if (slot < 4) { tj = (slot + 0.5) * PER / 4; f = seg(u, tj - 0.1, tj + 1.3); X = x - 0.8 * f; Y = Y - 1.0 * f; sc *= 1 - f; col = mix(col, 0x8a6a2a, f); }
        else if (slot >= NB) { tj = (slot - NB) * PER / 4; f = seg(u, tj, tj + 1.1); var sx = 5.2 + (slot - NB) * 0.3, sy = 2.2; X = lerp(sx, x, f); Y = lerp(sy, Y, f); Z = Z * f; sc *= seg(u, tj - 0.0, tj + 0.2) ; if (u < tj) sc = 0.001; }
        else X = x;
        bd.set(slot * 2 + k, X, Y, Z, Math.max(sc, 0.001), col);
      }
      bd.done();
      for (j = 0; j < 5; j++) fr.set(j, FP[j][0] + 0.25 * Math.sin(0.8 * t + FP[j][3]), FP[j][1] + 0.2 * Math.sin(1.1 * t + FP[j][3] * 2), FP[j][2], j < 2 ? 0 : 0.3, LIGHT);
      fr.set(0, 0, 0, 0, 0.001, LIGHT); fr.set(1, 0, 0, 0, 0.001, LIGHT);
      for (j = 2; j < 5; j++) fr.set(j, FP[j][0] + 0.25 * Math.sin(0.8 * t + FP[j][3]), FP[j][1] + 0.2 * Math.sin(1.1 * t + FP[j][3] * 2), FP[j][2], 0.3, LIGHT);
      fr.done();
    }
    tick(0);
    return { obj: g, r: 7.4, tick: tick, noSpin: true, fit: 2.9 };
  }


  /* microtubule treadmilling: GTP-tubulin dimers add at the plus end (GTP cap), GDP-tubulin peels off the minus end */
  function treadMT(C, m) {
    var T = C.T, g = new T.Group(), i, PER = 6, NB = 16, SP = 0.6, LW = 2.4, X0 = -4.2, RW = 7, RM = 0.95, NS = NB + 4;
    var bd = C.spheres(NS * RW, C.phong({ color: 0xffffff, shininess: 60 }), [10, 8]); g.add(bd);
    var core = new T.Mesh(C.g(new T.CylinderGeometry(RM * 0.8, RM * 0.8, 11, 18, 1, true)), C.m(new T.MeshPhongMaterial({ color: 0xe6f2ed, transparent: true, opacity: 0.18, depthWrite: false, side: T.DoubleSide }))); core.rotation.z = Math.PI / 2; core.position.x = 0.2; g.add(core);
    var fr = C.spheres(3, C.phong({ color: 0xffffff, shininess: 60 }), [10, 8]); g.add(fr);
    var gd = C.spheres(3, C.phong({ color: 0xffffff, shininess: 60 }), [10, 8]); g.add(gd);
    var pl = lab(C, '+', 3.4, '#a3372d'); pl.position.set(5.9, -1.9, 0.8); g.add(pl); var mn = lab(C, '−', 3.4, '#4f86a8'); mn.position.set(-5.9, -1.9, 0.8); g.add(mn);
    var a1 = lab(C, 'GTP-tubulin', 0.9, '#7a5c00'); a1.position.set(5.0, 3.7, 0.8); g.add(a1);
    var a2 = lab(C, 'GDP-tubulin', 0.9, '#2e3b36'); a2.position.set(-4.6, -3.0, 0.8); g.add(a2);
    var cap = lab(C, 'GTP cap', 0.8, '#7a5c00'); cap.position.set(3.3, 1.9, 0.8); g.add(cap);
    var GTPC = 0xf0cf72, GDPC = 0x4f86a8, GDPD = 0x86b4d0, rnd = U.rng(7), FP = [], GP = [];
    for (i = 0; i < 3; i++) FP.push([4.7 + rnd() * 1.6, 1.6 + rnd() * 1.8, (rnd() - 0.5) * 1.2, rnd() * TAU]);
    for (i = 0; i < 3; i++) GP.push([-4.6 + rnd() * 1.4, -1.8 - rnd() * 1.0, (rnd() - 0.5) * 1.0, rnd() * TAU]);
    function tick(t) {
      var u = pmod(t, PER), sh = LW * u / PER, j, k, slot, x, Y, Z, a, rank, col, X, sc, tj, f, ox, oy, oz, ex, ey;
      for (slot = 0; slot < NS; slot++) for (k = 0; k < RW; k++) {
        a = k * TAU / RW + 0.3; ox = Math.cos(a); oy = Math.sin(a); oz = 0;
        x = X0 + slot * SP + k * 0.086 + sh; Y = RM * ox; Z = RM * oy; sc = 0.3;
        rank = slot - 4 * u / PER;
        col = rank > NB - 4.5 ? mix(GDPC, GTPC, clamp((rank - (NB - 4.5)) / 1.2, 0, 1)) : ((slot & 1) ? GDPC : GDPD);
        if (slot < 4) { tj = (slot + 0.5) * PER / 4 + k * 0.12; f = seg(u, tj - 0.1, tj + 1.3); X = x - 0.8 * f; Y = Y + ox * 1.1 * f; Z = Z + oy * 1.1 * f; sc *= 1 - 0.8 * f; col = mix(col, 0x9db5c4, f); }
        else if (slot >= NB) { tj = (slot - NB) * PER / 4 + k * 0.12; f = seg(u, tj, tj + 1.1); var sx = 5.0 + (slot - NB) * 0.35 + k * 0.1, sy = 2.4 + k * 0.15; X = lerp(sx, x, f); Y = lerp(sy, Y, f); Z = lerp(0.4, Z, f); sc *= seg(u, tj, tj + 0.2); if (u < tj) sc = 0.001; col = GTPC; }
        else X = x;
        bd.set(slot * RW + k, X, Y, Z, Math.max(sc, 0.001), col);
      }
      bd.done();
      for (j = 0; j < 3; j++) {
        fr.set(j, FP[j][0] + 0.25 * Math.sin(0.8 * t + FP[j][3]), FP[j][1] + 0.2 * Math.sin(1.1 * t + FP[j][3] * 2), FP[j][2], 0.3, GTPC);
        gd.set(j, GP[j][0] + 0.25 * Math.sin(0.7 * t + GP[j][3]), GP[j][1] + 0.2 * Math.sin(1.0 * t + GP[j][3] * 2), GP[j][2], 0.3, GDPD);
      }
      fr.done(); gd.done();
    }
    tick(0);
    return { obj: g, r: 7.4, tick: tick, noSpin: true, fit: 2.9 };
  }

  /* sickle hemoglobin tetramers stacking into a fibre: the beta Val6 knob enters the pocket of the next tetramer */
  function hbsScene(C, m) {
    var T = C.T, g = new T.Group(), i, k, n = clamp(Math.round(+m.tetramers || 6), 3, 9), PER = 10, SPC = 1.75, X0 = -(n - 1) * SPC / 2;
    var per = 10, sp = C.spheres(n * per, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]); g.add(sp);
    var pk = C.spheres(n, C.phong({ color: 0xffffff, shininess: 20, transparent: true, opacity: 0.5 }), [8, 6]); g.add(pk);
    var fl = C.spheres(1, C.basic({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), [10, 8]); g.add(fl);
    var offs = [[-0.42, 0.3, 0.1, 0x9fb7ad], [0.42, 0.3, -0.1, 0x9fb7ad], [-0.42, -0.34, -0.1, 0x2f9e6e], [0.42, -0.34, 0.1, 0x2f9e6e]];
    var rnd = U.rng(5), ST = [];
    for (i = 0; i < n; i++) ST.push([X0 + i * SPC + (rnd() - 0.5) * 2.2, (i % 2 ? 1 : -1) * (2.2 + rnd() * 0.7), (rnd() - 0.5) * 1.5, rnd() * TAU]);
    var vl = lab(C, 'Val6', 0.9, '#a3372d'), hl = lab(C, 'HbS', 1.0, '#1f2b27'); g.add(vl); g.add(hl);
    var bl = lab(C, 'beta', 0.8, '#1d5a41'), al = lab(C, 'alpha', 0.8, '#5d7b72'); g.add(bl); g.add(al);
    function tick(t) {
      var u = pmod(t, PER), j, a, s, x, y, z, vis, t0, f, cx, cy, cz, fx = 0, fy = 0, fa = 0, vx = 0, vy = 0, vv = 0;
      for (j = 0; j < n; j++) {
        t0 = 0.6 + j * 0.95; f = eio((u - t0) / 1.1);
        cx = lerp(ST[j][0] + 0.3 * Math.sin(0.9 * t + ST[j][3]), X0 + j * SPC, f); cy = lerp(ST[j][1] + 0.25 * Math.sin(1.2 * t + ST[j][3]), (j % 2 ? 0.28 : -0.28) * 1.0, f); cz = lerp(ST[j][2], 0, f);
        vis = seg(u, -0.01, 0.01) * 0 + 1; vis = (u < 9.0 ? 1 : 1 - seg(u, 9.0, 9.7)) * (u < 0.5 ? seg(u, 0, 0.5) : 1);
        var rot = (1 - f) * (t * 0.7 + ST[j][3]), cr = Math.cos(rot), sr = Math.sin(rot);
        for (a = 0; a < 4; a++) { var ox = offs[a][0] * cr - offs[a][2] * sr, oz = offs[a][0] * sr + offs[a][2] * cr; sp.set(j * per + a, cx + ox, cy + offs[a][1], cz + oz, 0.52 * Math.max(vis, 0.001), offs[a][3]); }
        // hemes
        for (a = 0; a < 4; a++) { var ox2 = offs[a][0] * 1.2 * cr - offs[a][2] * 1.2 * sr, oz2 = offs[a][0] * 1.2 * sr + offs[a][2] * 1.2 * cr; sp.set(j * per + 4 + a, cx + ox2, cy + offs[a][1] * 1.15, cz + oz2 + 0.3, 0.12 * Math.max(vis, 0.001), 0xd4a04a); }
        // Val6 knob on the left beta, pocket on the right alpha
        sp.set(j * per + 8, cx - 0.9 * cr, cy - 0.34, cz - 0.9 * sr + 0.1, 0.2 * Math.max(vis, 0.001), 0xd65a4f);
        pk.set(j, cx + 0.92 * cr, cy + 0.3, cz + 0.92 * sr, 0.27 * Math.max(vis, 0.001), 0x23403a);
        sp.set(j * per + 9, 0, 0, 0, 0.001, 0xffffff);
        if (j > 0 && f > 0.95 && u < 9.0) { var ff = win(u, t0 + 1.0, t0 + 1.15, t0 + 1.2, t0 + 2.0); if (ff > fa) { fa = ff; fx = cx - SPC * 0.5; fy = cy; } }
        if (j === 1) { vx = cx - 0.9; vy = cy - 0.34; vv = f > 0.5 ? 1 : 0; }
        if (j === 0) { al.position.set(cx - 0.4, cy + 1.15, 1.0); bl.position.set(cx + 0.4, cy - 1.2, 1.0); }
      }
      sp.done(); pk.done();
      fl.set(0, fx, fy, 0.5, 0.9 * Math.max(fa, 0.001), 0xfff0b0); fl.done();
      vl.visible = vv > 0 && u < 8.8; vl.position.set(vx - 0.3, vy - 0.95, 1.0); hl.position.set(0, 3.4, 0.5);
      hl.visible = true;
    }
    tick(0);
    return { obj: g, r: 6.4 + n * 0.0, tick: tick, noSpin: true, fit: 3.2 };
  }

  LV3D.add('membrane_process', function (C, m) {
    var mode = m.mode || 'etc';
    if (mode === 'proton_gradient') return gradScene(C, m);
    if (mode === 'q_cycle') return qScene(C, m);
    if (mode === 'transporter') return transScene(C, m, false);
    if (mode === 'shuttle') return transScene(C, m, true);
    if (mode === 'vesicle') return vesicleScene(C, m);
    return etcScene(C, m);
  });
  LV3D.add('filament_motor', function (C, m) {
    var mode = m.mode || 'kinesin_walk';
    if (mode === 'dynein') return walkScene(C, m, true);
    if (mode === 'myosin_cross_bridge') return typeof myoScene === 'function' ? myoScene(C, m) : walkScene(C, m, false);
    if (mode === 'sliding_filament') return typeof slideScene === 'function' ? slideScene(C, m) : walkScene(C, m, false);
    if (mode === 'treadmilling') return typeof treadScene === 'function' ? treadScene(C, m) : walkScene(C, m, false);
    if (mode === 'hbs_filament') return typeof hbsScene === 'function' ? hbsScene(C, m) : walkScene(C, m, false);
    return walkScene(C, m, false);
  });
})();
/* Biochemistry II scenes, file f: polymer_assembly (6), nucleic_machine (7), photosynthesis (8). Three.js r128, plain ES5. */
(function () {
  var U = LV3D.util, TAU = Math.PI * 2;
  var FOREST = 0x00664a, KELLY = 0x2f9e6e, MINT = 0xe6f2ed, GOLD = 0xc9a227, SLATE = 0x3b4a45, BLUE = 0x4f86a8, RED = 0xd65a4f, VIOLET = 0x8e6cc6, GRAY = 0xa3aeaa;
  var BASEC = { A: BLUE, U: RED, T: RED, G: KELLY, C: GOLD };
  var M6 = {}, M7 = {}, M8 = {};

  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, t) {
    var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return (((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t));
  }
  function hx(s) { return typeof s === 'string' ? parseInt(s.replace('#', ''), 16) : s; }
  function sm(a, b, x) { return U.sstep(a, b, x); }
  function bump(u, a, b, c, d) { return U.sstep(a, b, u) * (1 - U.sstep(c, d, u)); }
  function wrap(t, P) { return ((t % P) + P) % P; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function rot(d, k, a) {
    var c = Math.cos(a), s = Math.sin(a), dot = k[0] * d[0] + k[1] * d[1] + k[2] * d[2], cr = [k[1] * d[2] - k[2] * d[1], k[2] * d[0] - k[0] * d[2], k[0] * d[1] - k[1] * d[0]];
    return [d[0] * c + cr[0] * s + k[0] * dot * (1 - c), d[1] * c + cr[1] * s + k[1] * dot * (1 - c), d[2] * c + cr[2] * s + k[2] * dot * (1 - c)];
  }

  // small text sprite (always drawn on top); h = world height
  function lab(C, txt, h, color) {
    var T = C.T, cv = document.createElement('canvas'), w = Math.max(96, 44 + txt.length * 30); cv.width = w; cv.height = 80;
    var cx = cv.getContext('2d'); cx.font = 'bold 44px sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.lineJoin = 'round'; cx.lineWidth = 10; cx.strokeStyle = 'rgba(255,255,255,0.93)'; cx.strokeText(txt, w / 2, 42);
    cx.fillStyle = color || '#3b4a45'; cx.fillText(txt, w / 2, 42);
    var tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    C.m({ dispose: function () { tex.dispose(); } });
    var mat = C.m(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    var s = new T.Sprite(mat); s.scale.set(h * w / 80, h, 1); s.renderOrder = 10; return s;
  }
  // static label with position and optional fade control
  function labAt(C, g, txt, x, y, z, h, color) { var s = lab(C, txt, h, color); s.position.set(x, y, z); g.add(s); return s; }
  function sph(C) { return C.g(new C.T.SphereGeometry(1, 14, 10)); }
  // token: sphere plus label, place(x,y,z,scale,alpha)
  function tok(C, g, geo, label, hex, r, lh) {
    var T = C.T, mat = C.phong({ color: hex, transparent: true, opacity: 1, shininess: 70 }), m = new T.Mesh(geo, mat); g.add(m);
    var sp = label ? lab(C, label, lh || 0.46) : null; if (sp) g.add(sp);
    var o = { m: m, sp: sp, r: r, mat: mat, place: function (x, y, z, s, a) {
      var v = a > 0.02 && s > 0.01; m.visible = v; if (sp) sp.visible = v; if (!v) return;
      m.position.set(x, y, z); m.scale.setScalar(r * s); mat.opacity = a;
      if (sp) { sp.position.set(x, y + r * s + 0.3 + (lh || 0.46) * 0.35, z); sp.material.opacity = a; } } };
    o.place(0, 0, 0, 0, 0); return o;
  }
  function halo(C, g, geo, hex, op) {
    var m = new C.T.Mesh(geo, C.basic({ color: hex, transparent: true, opacity: op, depthWrite: false })); m.visible = false; g.add(m); return m;
  }
  // translucent shell (enzyme / ribosome body)
  function shell(C, g, geo, hex, op) {
    var m = new C.T.Mesh(geo, C.phong({ color: hex, transparent: true, opacity: op, depthWrite: false, shininess: 60, side: C.T.DoubleSide })); g.add(m); return m;
  }
  // wavy light ray (photon) built from instanced cylinders; travels along unit (dx,dy)
  function setWave(mesh, n, ox, oy, oz, dx, dy, s0, len, amp, k, ph, rad, smin) {
    var px = -dy, py = dx, i, s, env, off, x, y, ax = 0, ay = 0;
    for (i = 0; i <= n; i++) {
      s = s0 + len * i / n; env = Math.sin(Math.PI * i / n); off = amp * env * Math.sin(k * s - ph);
      x = ox + dx * s + px * off; y = oy + dy * s + py * off;
      if (i > 0) mesh.set(i - 1, ax, ay, oz, x, y, oz, s < smin ? 0.0001 : rad, 0xffffff);
      ax = x; ay = y;
    }
    mesh.done();
  }
  // quadratic bezier point
  function bez(a, c, b, t) { var q = 1 - t; return [q * q * a[0] + 2 * q * t * c[0] + t * t * b[0], q * q * a[1] + 2 * q * t * c[1] + t * t * b[1], q * q * a[2] + 2 * q * t * c[2] + t * t * b[2]]; }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function rcol(hexa) { return hexa; }

  /* ================================================================ 6a. branching polymer (glycogen / amylopectin) */
  M6.branching = function (C, m) {
    var T = C.T, g = new T.Group(), rnd = U.rng(7), act = m.action || 'extend', PER = 10, STEP = 0.36, GL = [4, 4, 4], i, j, k;
    var Un = [], chains = [];
    function grow(p0, d0, gen, par, br) {
      var cid = chains.length, ch = { gen: gen, u: [], par: par }; chains.push(ch);
      var p = p0.slice(), d = d0.slice(), prev = par, ii;
      for (ii = 0; ii < GL[gen]; ii++) {
        var r = nrm(p); d = nrm([d[0] + 0.12 * r[0] + (rnd() - 0.5) * 0.3, d[1] + 0.12 * r[1] + (rnd() - 0.5) * 0.3, d[2] + 0.12 * r[2] + (rnd() - 0.5) * 0.3]);
        p = [p[0] + d[0] * STEP, p[1] + d[1] * STEP, p[2] + d[2] * STEP];
        var id = Un.length; Un.push({ p: p.slice(), d: d.slice(), gen: gen, ci: ii, ch: cid, prev: prev, br: (ii === 0 && br), tip: ii === GL[gen] - 1 }); ch.u.push(id); prev = id;
        if (gen < 2 && (ii === 1 || ii === 2)) {
          var v = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], ax = nrm([d[1] * v[2] - d[2] * v[1], d[2] * v[0] - d[0] * v[2], d[0] * v[1] - d[1] * v[0]]);
          grow(p, rot(d, ax, (ii === 1 ? 1 : -1) * 1.0), gen + 1, id, true);
        }
      }
    }
    var roots = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    for (i = 0; i < 4; i++) { var rd = nrm(roots[i]); grow([rd[0] * 0.5, rd[1] * 0.5, rd[2] * 0.5], rd, 0, -1, false); }
    var N = Un.length, G2 = [];
    for (i = 0; i < chains.length; i++) if (chains[i].gen === 2) G2.push(i);
    // order gen-2 chains by angle so the growth sweeps around
    G2.sort(function (a, b) { var A = Un[chains[a].u[0]].p, B = Un[chains[b].u[0]].p; return Math.atan2(A[1], A[0]) - Math.atan2(B[1], B[0]); });
    var rank = {}; for (i = 0; i < G2.length; i++) rank[G2[i]] = i;
    var GC = [0x2f9e6e, 0x56b78b, 0x8ccdb0, 0xb4e0cb];
    var us = C.spheres(N, C.phong({ color: 0xffffff, shininess: 60, spec: 0x445550 }), [8, 6]); g.add(us);
    var core = new T.Mesh(C.g(new T.SphereGeometry(0.5, 14, 10)), C.phong({ color: FOREST, shininess: 60 })); g.add(core);
    var bd = C.cyls(N, C.phong({ color: 0xffffff, shininess: 30 }), 5); g.add(bd);
    var tkN = 0, tkI = []; for (i = 0; i < N; i++) { tkI[i] = chains[Un[i].ch].gen === 2 && (act === 'extend' || act === 'degrade') ? tkN++ : -1; }
    var tk = C.spheres(Math.max(tkN, 1), C.basic({ color: 0xffffff }), [6, 4]); g.add(tk); if (!tkN) tk.visible = false;
    var geo = sph(C);
    var lead = [tok(C, g, geo, 'Glc', GOLD, 0.16, 0.36), tok(C, g, geo, null, GOLD, 0.14), tok(C, g, geo, null, GOLD, 0.14)];
    var enzName = m.enzyme && m.enzyme.length < 22 ? m.enzyme : ({ extend: 'Glycogen synthase', degrade: 'Phosphorylase', branch: 'Branching enzyme', endo_cleave: 'α-Amylase', debranch: 'Debranching enzyme' }[act] || '');
    var enz = new T.Mesh(geo, C.phong({ color: VIOLET, transparent: true, opacity: 0.55, depthWrite: false })); enz.visible = false; g.add(enz);
    var enzL = enzName ? lab(C, enzName, 0.5) : null; if (enzL) { enzL.visible = false; g.add(enzL); }
    if (act === 'extend') lead[0].mat.color.setHex(GOLD);
    if (act === 'degrade') { lead[0].mat.color.setHex(RED); lead[1].mat.color.setHex(RED); lead[2].mat.color.setHex(RED); }
    // per-unit timing
    var a = [], out = [], X = [], Y = [], Z = [], S = [], Col = [], PV = [], BS = [];
    for (i = 0; i < N; i++) {
      var c2 = chains[Un[i].ch]; out[i] = nrm(Un[i].p);
      a[i] = c2.gen === 2 ? 0.06 + 0.4 * rank[Un[i].ch] / (G2.length - 1) + 0.03 * Un[i].ci : 0;
    }
    // special selections
    var Xc = G2[3], Xu = chains[Xc].u, Yc = -1, best = 1e9, Zc = -1;
    if (act === 'branch') {
      var fp = Un[Xu[0]].p;
      for (i = 0; i < chains.length; i++) if (chains[i].gen === 1 && i !== chains[Xc].par && Un[chains[i].u[0]].prev !== Xu[0]) {
        var q = Un[chains[i].u[2]].p, dd = Math.hypot(q[0] - fp[0], q[1] - fp[1], q[2] - fp[2]); if (dd < best && dd > 1.0) { best = dd; Yc = i; }
      }
    }
    var ALT = [];
    if (act === 'branch') {
      var y2 = Un[chains[Yc].u[2]], dn = nrm([out[chains[Yc].u[2]][0] * 1.0 + 0.4, out[chains[Yc].u[2]][1] + 0.5, out[chains[Yc].u[2]][2] - 0.3]);
      for (j = 0; j < 4; j++) ALT[j] = [y2.p[0] + dn[0] * STEP * (j + 1), y2.p[1] + dn[1] * STEP * (j + 1), y2.p[2] + dn[2] * STEP * (j + 1)];
    }
    var Zt = null;
    if (act === 'debranch') {
      best = 1e9; var p3 = Un[Xu[3]].p;
      for (i = 0; i < G2.length; i++) if (G2[i] !== Xc) {
        var tp = Un[chains[G2[i]].u[3]], dz = Math.hypot(tp.p[0] - p3[0], tp.p[1] - p3[1], tp.p[2] - p3[2]); if (dz < best && dz > 0.6) { best = dz; Zc = G2[i]; }
      }
      Zt = Un[chains[Zc].u[3]];
      for (j = 0; j < 3; j++) ALT[j] = [Zt.p[0] + Zt.d[0] * STEP * (j + 1), Zt.p[1] + Zt.d[1] * STEP * (j + 1), Zt.p[2] + Zt.d[2] * STEP * (j + 1)];
    }
    var CUT = [1, 6, 10, 14], isCut = {}, cutT = [];
    for (k = 0; k < 4; k++) { cutT[k] = 0.16 + 0.15 * k; var cc = G2[CUT[k]]; isCut[cc] = k; }
    var LAB = [G2[1], G2[7], G2[12]];

    function tick(t) {
      var u = wrap(t, PER) / PER, e, e2, f, fo, en = false, ex = 0, ey = 0, ez = 0, lv;
      for (i = 0; i < N; i++) {
        var U0 = Un[i], ch = chains[U0.ch];
        X[i] = U0.p[0]; Y[i] = U0.p[1]; Z[i] = U0.p[2]; S[i] = 1; PV[i] = U0.prev; BS[i] = 1;
        Col[i] = U0.tip && act !== 'extend' && act !== 'degrade' ? mix(GC[U0.gen], GOLD, 0.45) : GC[U0.gen];
      }
      for (k = 0; k < 3; k++) lead[k].place(0, 0, 0, 0, 0);
      for (i = 0; i < tkN; i++) tk.set(i, 0, 0, 0, 0.0001, GOLD);
      if (act === 'extend' || act === 'degrade') {
        for (i = 0; i < N; i++) {
          if (chains[Un[i].ch].gen !== 2) continue;
          var ai = a[i];
          if (act === 'extend') {
            S[i] = ease(sm(ai, ai + 0.07, u)) * (1 - sm(0.9, 0.96, u));
            Col[i] = mix(GOLD, GC[2], sm(ai + 0.05, ai + 0.2, u));
            f = (u - (ai - 0.09)) / 0.09;
            if (f > 0 && f < 1) tk.set(tkI[i], X[i] + out[i][0] * 1.4 * (1 - ease(f)), Y[i] + out[i][1] * 1.4 * (1 - ease(f)), Z[i] + out[i][2] * 1.4 * (1 - ease(f)), 0.1, GOLD);
          } else {
            var ad = 0.06 + 0.4 * (1 - rank[Un[i].ch] / (G2.length - 1)) + 0.03 * (3 - Un[i].ci);
            S[i] = u < 0.86 ? 1 - ease(sm(ad, ad + 0.07, u)) : ease(sm(0.89, 0.97, u));
            Col[i] = mix(GC[2], GOLD, sm(ad - 0.05, ad, u) * 0.8);
            f = (u - ad) / 0.14;
            if (f > 0 && f < 1) tk.set(tkI[i], X[i] + out[i][0] * (0.3 + 1.5 * f), Y[i] + out[i][1] * (0.3 + 1.5 * f), Z[i] + out[i][2] * (0.3 + 1.5 * f), 0.11 * (1 - f * 0.6), RED);
          }
        }
        for (k = 0; k < 3; k++) {
          var cl = chains[LAB[k]], ui = cl.u[act === 'extend' ? 1 : 2], au = act === 'extend' ? a[ui] : 0.06 + 0.4 * (1 - rank[LAB[k]] / (G2.length - 1)) + 0.03 * (3 - 2);
          f = act === 'extend' ? (u - (au - 0.1)) / 0.1 : (u - au) / 0.16;
          if (f > 0 && f < 1) {
            if (act === 'extend') lead[k].place(X[ui] + out[ui][0] * 1.7 * (1 - ease(f)), Y[ui] + out[ui][1] * 1.7 * (1 - ease(f)), Z[ui] + out[ui][2] * 1.7 * (1 - ease(f)), 1, Math.min(1, f * 4) * (1 - sm(0.8, 1, f) * 0.0));
            else lead[k].place(X[ui] + out[ui][0] * (0.3 + 1.8 * f), Y[ui] + out[ui][1] * (0.3 + 1.8 * f), Z[ui] + out[ui][2] * (0.3 + 1.8 * f), 1, 1 - f * 0.7);
          }
          if (k > 0 && lead[k].sp) lead[k].sp.visible = false;
        }
      } else if (act === 'endo_cleave') {
        for (var q = 0; q < 4; q++) {
          var cu = chains[G2[CUT[q]]].u, ct = cutT[q], dr = ease(sm(ct, ct + 0.28, u)), fa = 1 - sm(ct + 0.18, ct + 0.36, u);
          var rs = u > 0.88 ? ease(sm(0.9, 0.98, u)) : fa;
          for (j = 2; j < 4; j++) {
            var id = cu[j], oo = out[id];
            if (u <= 0.88) { X[id] += oo[0] * 2.4 * dr + 0.25 * Math.sin(5 * dr + j) * dr; Y[id] += oo[1] * 2.4 * dr + 0.2 * Math.cos(4 * dr + j) * dr; Z[id] += oo[2] * 2.4 * dr; }
            S[id] = rs; if (j === 2) BS[id] = u < ct ? 1 : 0;
            Col[id] = mix(GC[2], GOLD, 0.5 * bump(u, ct - 0.05, ct, ct + 0.1, ct + 0.2));
          }
          if (q === 0 && u > ct + 0.02 && u < ct + 0.34) { var id0 = cu[2]; lead[0].mat.color.setHex(GC[2]); lead[0].place(X[id0] + 0.1, Y[id0], Z[id0], 1.3, 1 - sm(ct + 0.24, ct + 0.34, u)); }
          var ec = U0c(cu[1]), ee = bump(u, ct - 0.08, ct - 0.02, ct + 0.04, ct + 0.1);
          if (ee > 0.02 && !en) { en = true; ex = ec[0] + out[cu[1]][0] * 0.7; ey = ec[1] + out[cu[1]][1] * 0.7; ez = ec[2] + out[cu[1]][2] * 0.7; lv = ee; }
        }
        if (en) { enz.visible = true; enz.position.set(ex, ey, ez); enz.scale.setScalar(0.5 * lv + 0.001); if (enzL) { enzL.visible = true; enzL.position.set(ex, ey + 0.8, ez); enzL.material.opacity = lv; } } else { enz.visible = false; if (enzL) enzL.visible = false; }
      } else if (act === 'branch' || act === 'debranch') {
        var nU = act === 'branch' ? 4 : 3, off = act === 'branch' ? 0 : 1;
        e = ease(sm(0.3, 0.55, u)); e2 = ease(sm(0.55, 0.65, u));
        var vis = u < 0.86 ? 1 : ease(sm(0.9, 0.98, u)), vo = u < 0.86 ? 1 : 0, ref = u >= 0.88;
        if (u >= 0.86 && u < 0.9) vis = 1 - ease(sm(0.86, 0.9, u));
        var ee2 = u >= 0.9 ? 0 : e;
        for (j = 0; j < nU; j++) {
          var id = Xu[j + off], P0 = Un[id].p, P1 = ALT[j], ee3 = ee2;
          X[id] = lerp(P0[0], P1[0], ee3); Y[id] = lerp(P0[1], P1[1], ee3) + 0.9 * Math.sin(Math.PI * ee3); Z[id] = lerp(P0[2], P1[2], ee3);
          S[id] = vis; Col[id] = mix(GC[2], GOLD, 0.8 * bump(u, 0.1, 0.22, 0.58, 0.72));
          if (j === 0) {
            if (act === 'branch') { PV[id] = e > 0.5 ? chains[Yc].u[2] : Un[id].prev; BS[id] = (e > 0.02 && e < 0.98) ? 0 : 1; }
            else { PV[id] = e > 0.5 ? chains[Zc].u[3] : Xu[0]; BS[id] = (e > 0.02 && e < 0.98) ? 0 : 1; }
          }
        }
        if (act === 'debranch') {
          var i0 = Xu[0], dr2 = ease(sm(0.62, 0.86, u)), vv = u < 0.86 ? 1 - sm(0.76, 0.86, u) : ease(sm(0.92, 0.99, u));
          X[i0] += out[i0][0] * 2.2 * dr2 * (u < 0.9 ? 1 : 0); Y[i0] += out[i0][1] * 2.2 * dr2 * (u < 0.9 ? 1 : 0); Z[i0] += out[i0][2] * 2.2 * dr2 * (u < 0.9 ? 1 : 0);
          S[i0] = vv; Col[i0] = mix(GC[2], RED, 0.8 * sm(0.6, 0.7, u));
          if (u > 0.62 && u < 0.86) { lead[0].mat.color.setHex(RED); lead[0].place(X[i0], Y[i0], Z[i0], 1.1, 1 - sm(0.78, 0.86, u)); }
        }
        var tgt = act === 'branch' ? ALT[0] : Un[Xu[1]].p, ec2 = act === 'branch' ? Un[Xu[0]].p : Un[Xu[0]].p, tev = bump(u, 0.08, 0.16, 0.6, 0.68);
        var epos = act === 'branch' ? (e < 0.5 ? Un[Xu[0]].p : ALT[0]) : (e < 0.5 ? Un[Xu[0]].p : ALT[0]);
        if (tev > 0.02) { enz.visible = true; enz.position.set(epos[0] + out[Xu[0]][0] * 0.6, epos[1] + out[Xu[0]][1] * 0.6, epos[2] + out[Xu[0]][2] * 0.6); enz.scale.setScalar(0.55 * tev + 0.001); if (enzL) { enzL.visible = true; enzL.position.set(enz.position.x, enz.position.y + 0.85, enz.position.z); enzL.material.opacity = tev; } } else { enz.visible = false; if (enzL) enzL.visible = false; }
      }
      for (i = 0; i < N; i++) {
        us.set(i, X[i], Y[i], Z[i], 0.2 * Math.max(S[i], 0.0001), Col[i]);
        var pi = PV[i], bx, by, bz, ps;
        if (pi === -1) { bx = 0; by = 0; bz = 0; ps = 1; } else { bx = X[pi]; by = Y[pi]; bz = Z[pi]; ps = S[pi]; }
        var bs = Math.min(S[i], ps) * BS[i];
        bd.set(i, bx, by, bz, X[i], Y[i], Z[i], 0.06 * Math.max(bs, 0.0001) * (Un[i].br ? 1.5 : 1), Un[i].br ? VIOLET : 0x7d928a);
      }
      us.done(); bd.done(); if (tkN) tk.done();
    }
    function U0c(id) { return [X[id], Y[id], Z[id]]; }
    tick(0);
    var RR = 0; for (i = 0; i < N; i++) RR = Math.max(RR, Math.hypot(Un[i].p[0], Un[i].p[1], Un[i].p[2]));
    return { obj: g, r: RR + 1.0, tick: tick, noSpin: false, fit: 2.75 };
  };

  /* ================================================================ 6b. ring assembly (subunit ring or atom-by-atom heterocycle) */
  var SRC = { Asp: RED, Gln: BLUE, Gly: KELLY, CO2: 0x8a9792, THF: GOLD, CP: VIOLET };
  function srcShort(s) { s = '' + s; if (/carbamoyl/i.test(s)) return 'CP'; if (/CO2|HCO3/i.test(s)) return 'CO2'; return s.split(/[\s(]/)[0].slice(0, 5); }
  M6.ring = function (C, m) {
    var T = C.T, g = new T.Group(), PER = 9, i, k, geo = sph(C);
    if (m.ring === 'purine' || m.ring === 'pyrimidine') {
      var b = 1.15, P = {}, bonds, order, h6 = { C5: 30, C6: 90, N1: 150, C2: 210, N3: 270, C4: 330 };
      for (k in h6) P[k] = [b * Math.cos(h6[k] * Math.PI / 180), b * Math.sin(h6[k] * Math.PI / 180)];
      var x0 = P.C5[0];
      if (m.ring === 'purine') {
        P.N7 = [x0 + 0.951 * b, 0.809 * b]; P.N9 = [x0 + 0.951 * b, -0.809 * b]; P.C8 = [x0 + 1.539 * b, 0];
        bonds = [['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C4', 'C5'], ['C5', 'C6'], ['C6', 'N1'], ['C4', 'N9'], ['N9', 'C8'], ['C8', 'N7'], ['N7', 'C5']];
        order = ['N9', 'C4', 'C5', 'N7', 'C8', 'N3', 'C6', 'N1', 'C2'];
      } else {
        bonds = [['N1', 'C2'], ['C2', 'N3'], ['N3', 'C4'], ['C4', 'C5'], ['C5', 'C6'], ['C6', 'N1']];
        order = ['C2', 'N3', 'C4', 'C5', 'C6', 'N1'];
      }
      var def = m.ring === 'purine' ? { N1: 'Asp', C2: 'THF', N3: 'Gln', C4: 'Gly', C5: 'Gly', C6: 'CO2', N7: 'Gly', C8: 'THF', N9: 'Gln' } : { N1: 'Asp', C2: 'CP', N3: 'CP', C4: 'Asp', C5: 'Asp', C6: 'Asp' };
      var src = {}, srcN = {}, mid = [0, 0], cnt = 0;
      for (k in P) { src[k] = srcShort(m.atom_sources && m.atom_sources[k] ? m.atom_sources[k] : def[k]); srcN[k] = k; mid[0] += P[k][0]; mid[1] += P[k][1]; cnt++; }
      mid[0] /= cnt; mid[1] /= cnt;
      if (m.base_on || m.then) { if (m.ring === 'purine') { mid[0] += 0.9; mid[1] -= 0.9; } else mid[0] -= 1.0; }
      var A = order.length, at = C.spheres(A, C.phong({ color: 0xffffff, shininess: 80, spec: 0x555555 }), [16, 12]); g.add(at);
      var bd = C.cyls(bonds.length, C.phong({ color: 0xffffff, shininess: 30 }), 6); g.add(bd);
      var tm = {}, fly = [], labs = [];
      for (i = 0; i < A; i++) {
        var nm = order[i], ang = Math.atan2(P[nm][1] - mid[1], P[nm][0] - mid[0]) + 0.4;
        fly[i] = [Math.cos(ang), Math.sin(ang)]; tm[nm] = 0.1 + 0.08 * i;
        var l = lab(C, nm + ' · ' + src[nm], 0.34); g.add(l); labs.push(l);
      }
      var rib = null;
      if (m.base_on || m.then) {
        var rp = [], cx = P.N9 ? P.N9[0] : P.N1[0], cy = P.N9 ? P.N9[1] : P.N1[1], dir = m.ring === 'purine' ? [0.6, -0.8] : [-0.9, 0.0];
        var rcx = cx + dir[0] * 2.0 - mid[0], rcy = cy + dir[1] * 2.0 - mid[1];
        rib = C.spheres(6, C.phong({ color: 0xffffff, shininess: 60 }), [12, 8]); g.add(rib);
        var rb = C.cyls(7, C.phong({ color: 0xcfd9d5, shininess: 20 }), 6); g.add(rb);
        var base0 = Math.atan2(cy - mid[1] - rcy, cx - mid[0] - rcx);
        for (i = 0; i < 5; i++) rp.push([rcx + 0.8 * Math.cos(base0 + i * TAU / 5), rcy + 0.8 * Math.sin(base0 + i * TAU / 5)]);
        var pl = lab(C, 'P', 0.34); g.add(pl);
        var rt = m.then && !m.base_on ? 0.78 : 0.03;
      }
      var tokg = tok(C, g, geo, null, GOLD, 0.01);
      var rr = 0;
      function tick(t) {
        var u = wrap(t, PER) / PER, fo = 1 - sm(0.9, 0.97, u), pl2;
        for (i = 0; i < A; i++) {
          var nm2 = order[i], f = ease((u - tm[nm2]) / 0.1), pp = P[nm2], far = 1 - f, col = SRC[src[nm2]] || GRAY;
          at.set(i, pp[0] - mid[0] + fly[i][0] * 5 * far, pp[1] - mid[1] + fly[i][1] * 5 * far, 0.8 * far, 0.4 * Math.max(f * fo, 0.0001), col);
          labs[i].visible = f > 0.5 && fo > 0.05; labs[i].material.opacity = clamp((f - 0.5) * 2, 0, 1) * fo;
          var o = nrm([pp[0] - mid[0], pp[1] - mid[1], 0]); if (rib && nm2 === 'N9') o = nrm([-0.2, -1, 0]); labs[i].position.set(pp[0] - mid[0] + o[0] * 0.95, pp[1] - mid[1] + o[1] * 0.95, 0.5);
        }
        at.done();
        for (i = 0; i < bonds.length; i++) {
          var a1 = bonds[i][0], a2 = bonds[i][1];
          if (tm[a1] === undefined || tm[a2] === undefined) { bd.set(i, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff); continue; }
          var bs = ease((u - Math.max(tm[a1], tm[a2]) - 0.08) / 0.06) * fo;
          bd.set(i, P[a1][0] - mid[0], P[a1][1] - mid[1], 0, P[a2][0] - mid[0], P[a2][1] - mid[1], 0, 0.085 * Math.max(bs, 0.0001), 0x7d928a);
        }
        bd.done();
        if (rib) {
          var rs = ease((u - (m.then && !m.base_on ? 0.78 : 0.03)) / 0.1) * fo;
          for (i = 0; i < 5; i++) { rib.set(i, rp[i][0], rp[i][1], 0, (i === 0 ? 0.3 : 0.26) * Math.max(rs, 0.0001), i === 0 ? RED : 0xb9c4bf); rb.set(i, rp[i][0], rp[i][1], 0, rp[(i + 1) % 5][0], rp[(i + 1) % 5][1], 0, 0.07 * Math.max(rs, 0.0001), 0x9aa8a2); }
          var px = rp[2][0] + (rp[2][0] - rcx) * 0.9, py = rp[2][1] + (rp[2][1] - rcy) * 0.9;
          rib.set(5, px, py, 0, 0.32 * Math.max(rs, 0.0001), 0xe58a2f); rb.set(5, rp[2][0], rp[2][1], 0, px, py, 0, 0.07 * Math.max(rs, 0.0001), 0x9aa8a2); rb.set(6, cx - mid[0], cy - mid[1], 0, rp[0][0], rp[0][1], 0, 0.085 * Math.max(rs, 0.0001), 0x7d928a); rib.done(); rb.done();
          pl.position.set(px, py + 0.6, 0.5); pl.visible = rs > 0.4; pl.material.opacity = rs;
        }
      }
      tick(0);
      return { obj: g, r: rib ? 4.9 : 4.3, tick: tick, noSpin: true, fit: 2.7 };
    }
    // generic ring of n subunits
    var n = clamp(Math.round(m.n || m.subunits || 6), 3, 12), R = 2.3, rs0 = Math.min(0.85, R * Math.sin(Math.PI / n) * 0.93);
    var us = C.spheres(n, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), [20, 14]); g.add(us);
    var cb = C.cyls(n, C.basic({ color: GOLD, transparent: true, opacity: 0.8 }), 6); g.add(cb);
    var gl = halo(C, g, geo, 0xbfe8d2, 0.2), lb = m.unit_label ? lab(C, '' + m.unit_label, 0.55) : null; if (lb) { lb.position.set(0, R + 1.5, 0.5); g.add(lb); }
    var th = [], ta = [];
    for (i = 0; i < n; i++) { th[i] = TAU * i / n + 0.35; ta[i] = 0.05 + 0.5 * i / n; }
    function tick2(t) {
      var u = wrap(t, PER) / PER, fo = 1 - sm(0.9, 0.97, u), spin = 0.5 * ease((u - 0.6) / 0.3), done = ease((u - (ta[n - 1] + 0.14)) / 0.1);
      for (i = 0; i < n; i++) {
        var f = ease((u - ta[i]) / 0.14), far = 1 - f, a = th[i] + spin * 0.4, rad = R + 5 * far;
        us.set(i, Math.cos(a) * rad, Math.sin(a) * rad, 1.5 * far, rs0 * Math.max(f * fo, 0.0001), mix(i % 2 ? KELLY : 0x1f8f68, 0xbfe8d2, 0.25 * far + 0.12 * Math.sin(TAU * (u * 2 - i / n))));
        var j = (i + 1) % n, a2 = th[j] + spin * 0.4, f2 = ease((u - ta[j]) / 0.14), cs = ((i === n - 1) ? ease((u - ta[n - 1] - 0.1) / 0.06) : ease((u - ta[j] - 0.05) / 0.06)) * fo * (f > 0.9 && f2 > 0.9 ? 1 : 0);
        var am = a + ((a2 - a + TAU * 3) % TAU) * 0.5, rm = R * Math.cos(Math.PI / n);
        cb.set(i, Math.cos(am) * rm * 0.97, Math.sin(am) * rm * 0.97, 0, Math.cos(am) * rm * 1.03, Math.sin(am) * rm * 1.03, 0, 0.16 * Math.max(cs, 0.0001), GOLD);
      }
      us.done(); cb.done();
      gl.visible = done > 0.02; if (gl.visible) { gl.position.set(0, 0, -0.2); gl.scale.setScalar(R * 0.62); gl.material.opacity = 0.2 * done * fo * (0.8 + 0.2 * Math.sin(TAU * 2 * u)); }
      if (lb) { lb.visible = done > 0.2; lb.material.opacity = done * fo; }
    }
    tick2(0);
    return { obj: g, r: R + 2.4, tick: tick2, noSpin: true, fit: 2.9 };
  };

  /* ================================================================ 6c. lipoprotein particle */
  var LPC = { chylomicron: { R: 3.0, n: 64, core: 0xe3b53a, ap: 'apoB-48' }, vldl: { R: 2.6, n: 56, core: 0xe3b53a, ap: 'apoB-100' }, idl: { R: 2.3, n: 46, core: 0xd9b24a, ap: 'apoB-100' },
    ldl: { R: 2.05, n: 40, core: 0xefb36a, ap: 'apoB-100' }, hdl: { R: 1.5, n: 18, core: 0xefb36a, ap: 'apoA-I' } };
  M6.lipoprotein = function (C, m) {
    var T = C.T, g = new T.Group(), PER = 10, i, k, geo = sph(C), rnd = U.rng(31);
    var key = ('' + (m.cls || m['class'] || 'LDL')).toLowerCase(), cls = LPC[key] || LPC.ldl, act = m.action || (m.mode2 || 'static');
    var seq = (m.sequence || []).map(function (s) { return LPC[('' + s).toLowerCase()] || LPC.ldl; });
    if (act === 'lipolysis' && seq.length < 2) seq = [LPC.vldl, LPC.idl, LPC.ldl];
    var R0 = act === 'lipolysis' ? seq[0].R : cls.R, R1 = act === 'lipolysis' ? seq[seq.length - 1].R : cls.R;
    var NS = 110, NC = Math.round(act === 'lipolysis' ? seq[0].n : cls.n), NA = 40, ga = Math.PI * (3 - Math.sqrt(5));
    var dirs = [], cut = nrm([0.18, 0.12, 0.98]), CUTC = 0.5;
    for (i = 0; i < NS; i++) { var y = 1 - 2 * (i + 0.5) / NS, rr = Math.sqrt(1 - y * y), ph = i * ga; dirs.push([rr * Math.cos(ph), y, rr * Math.sin(ph)]); }
    var hd = C.spheres(NS, C.phong({ color: 0xffffff, shininess: 60 }), [6, 4]), tl = C.cyls(NS, C.phong({ color: 0xc9b08a, shininess: 20 }), 4); g.add(hd); g.add(tl);
    var chl = C.spheres(20, C.phong({ color: 0xffffff, shininess: 60 }), [6, 4]); g.add(chl);
    var cs = C.spheres(NC, C.phong({ color: 0xffffff, shininess: 80, spec: 0x777777 }), [8, 6]); g.add(cs);
    var apo = C.spheres(NA, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]); g.add(apo);
    var core = [];
    for (i = 0; i < NC; i++) { var v; do { v = [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1]; } while (v[0] * v[0] + v[1] * v[1] + v[2] * v[2] > 1); core.push(v); }
    for (k = 0; k < 40; k++) for (i = 0; i < NC; i++) for (var j = i + 1; j < NC; j++) { // relax overlaps
      var dx = core[i][0] - core[j][0], dy = core[i][1] - core[j][1], dz = core[i][2] - core[j][2], d = Math.hypot(dx, dy, dz) || 1e-3, md = 0.5 * 2.0 / 2.6 * (3.0 / Math.max(1, Math.cbrt(NC / 64) * 3.0));
      if (d < md) { var pu = (md - d) * 0.5 / d; core[i][0] += dx * pu; core[i][1] += dy * pu; core[i][2] += dz * pu; core[j][0] -= dx * pu; core[j][1] -= dy * pu; core[j][2] -= dz * pu; }
    }
    for (i = 0; i < NC; i++) { var l = Math.hypot(core[i][0], core[i][1], core[i][2]); if (l > 1) { core[i][0] /= l; core[i][1] /= l; core[i][2] /= l; } }
    var rmv = []; for (i = 0; i < NC; i++) rmv.push(i); for (i = NC - 1; i > 0; i--) { var jj = Math.floor(rnd() * (i + 1)), tt = rmv[i]; rmv[i] = rmv[jj]; rmv[jj] = tt; }
    var rank = []; for (i = 0; i < NC; i++) rank[rmv[i]] = i;
    // apolipoprotein band path on the sphere (unit directions)
    var ap = []; for (i = 0; i < NA; i++) { var s = i / NA, lon = s * TAU * 1.0, lat = 0.35 * Math.sin(s * TAU * 3) + 0.15; ap.push([Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]); }
    var chls = []; for (i = 0; i < 20; i++) chls.push(dirs[(i * 7 + 3) % NS]);
    var lead = tok(C, g, geo, act === 'lipolysis' ? 'FA' : 'TAG', 0xe3b53a, 0.26, 0.5);
    var lw = null;
    if (act === 'lipolysis') {
      lw = new T.Mesh(C.g(new T.BoxGeometry(0.35, 6.4, 1.6)), C.phong({ color: 0xd9a89a, transparent: true, opacity: 0.55, shininess: 40 })); lw.position.set(R0 + 2.4, 0, 0); g.add(lw);
      var lwl = lab(C, 'Lipase', 0.5); lwl.position.set(R0 + 2.4, 3.8, 0); g.add(lwl);
    }
    var apl = lab(C, cls.ap, 0.45); g.add(apl);
    var coreCol = cls.core, ttag = key === 'ldl' || key === 'hdl';
    function tick(t) {
      var u = wrap(t, PER) / PER, fo = 1, Rc, nLeft = NC, asm = 1;
      var p, lipo = act === 'lipolysis' ? ease(sm(0.12, 0.78, u)) : 0;
      if (act === 'lipolysis') { Rc = lerp(R0, R1, lipo); if (u > 0.88) { fo = ease(sm(0.9, 0.98, u)); Rc = R0; } else if (u > 0.82) fo = 1 - ease(sm(0.82, 0.88, u)); }
      else { Rc = R0; if (act === 'assemble') { asm = ease(sm(0.04, 0.6, u)); fo = 1 - sm(0.9, 0.97, u); } }
      var sway = 0.3 * Math.sin(TAU * u), cy = Math.cos(sway), sy = Math.sin(sway);
      g.userData.sw = sway;
            // shell
      for (i = 0; i < NS; i++) {
        var d = dirs[i], vis = (d[0] * cut[0] + d[1] * cut[1] + d[2] * cut[2]) > CUTC ? 0 : 1, sa = act === 'assemble' ? ease((asm * 1.6 - (d[1] + 1) * 0.3)) : 1;
        var s2 = vis * sa * fo, br = 1 + 0.02 * Math.sin(TAU * (u * 2 + i * 0.013));
        hd.set(i, d[0] * Rc * br, d[1] * Rc * br, d[2] * Rc * br, 0.21 * Math.max(s2, 0.0001), 0xf3cfa4);
        tl.set(i, d[0] * Rc * 0.98, d[1] * Rc * 0.98, d[2] * Rc * 0.98, d[0] * (Rc - 0.65), d[1] * (Rc - 0.65), d[2] * (Rc - 0.65), 0.06 * Math.max(s2, 0.0001), 0xb9987a);
      }
      hd.done(); tl.done();
      for (i = 0; i < 20; i++) { var c = chls[i], vv = (c[0] * cut[0] + c[1] * cut[1] + c[2] * cut[2]) > CUTC ? 0 : 1; chl.set(i, c[0] * (Rc - 0.15), c[1] * (Rc - 0.15), c[2] * (Rc - 0.15), 0.15 * Math.max(vv * fo, 0.0001), 0xcfe6f2); }
      chl.done();
      for (i = 0; i < NA; i++) { var q = ap[i], vq = (q[0] * cut[0] + q[1] * cut[1] + q[2] * cut[2]) > CUTC ? 0 : 1; apo.set(i, q[0] * (Rc + 0.12), q[1] * (Rc + 0.12), q[2] * (Rc + 0.12), 0.24 * Math.max(vq * fo * (act === 'assemble' ? ease(asm * 1.5 - i / NA * 0.5) : 1), 0.0001), 0xa48ad6); }
      apo.done();
      var coreR = Rc - 0.95, leaving = null, ld = 0;
      for (i = 0; i < NC; i++) {
        var cv = core[i], sc = 0.34 * (act === 'lipolysis' ? 1 : 1), x = cv[0] * coreR, y = cv[1] * coreR, z = cv[2] * coreR, s3 = fo, col = coreCol;
        if (act === 'lipolysis') {
          var rk = rank[i] / NC, tr = 0.15 + 0.6 * rk; // time this TAG leaves; keep ~ 45% of the cores
          if (rank[i] < NC * 0.58) {
            var f = clamp((u - tr) / 0.12, 0, 1), dr = ease(f);
            if (u < 0.86) { var od = nrm(cv); x = cv[0] * coreR + (Math.max(od[0], 0.3) * (Rc + 2.5) - cv[0] * coreR) * dr; y = cv[1] * coreR + (od[1] * (Rc + 2.5) - cv[1] * coreR) * dr * 0.5; z = cv[2] * coreR * (1 - dr * 0.5); s3 = fo * (1 - sm(0.6, 1, f)); }
            if (f > 0 && f < 1 && u < 0.86 && rank[i] === Math.floor(NC * 0.2)) leaving = [x, y, z, 1 - sm(0.7, 1, f)];
            if (u >= 0.86) { x = cv[0] * coreR; y = cv[1] * coreR; z = cv[2] * coreR; s3 = fo; }
          } else { x *= 1; }
        } else if (act === 'assemble') {
          var fa = ease(asm * 1.5 - 0.5 * (1 - rank[i] / NC) * 0.0 - rank[i] / NC * 0.5), od2 = nrm(cv); x = lerp(od2[0] * (R0 + 4), x, fa); y = lerp(od2[1] * (R0 + 4), y, fa); z = lerp(od2[2] * (R0 + 4), z, fa); s3 = fo * clamp(fa * 1.5, 0, 1);
        } else { var jt = 0.05 * Math.sin(TAU * (u * 2 + i * 0.31)); x += jt; y += jt * 0.8; }
        cs.set(i, x, y, z, sc * Math.max(s3, 0.0001), mix(coreCol, 0xffffff, 0.12 * Math.sin(i)));
      }
      cs.done();
      if (leaving) lead.place(leaving[0], leaving[1], leaving[2], 1, leaving[3]); else lead.place(0, 0, 0, 0, 0);
      apl.position.set(0, -Rc - 0.8, 0.8); apl.visible = fo > 0.5; apl.material.opacity = fo;
      g.rotation.y = sway; g.rotation.x = 0;
    }
    tick(0);
    return { obj: g, r: Math.max(R0, 2.0) + (act === 'lipolysis' ? 2.4 : 1.4), tick: tick, noSpin: true, fit: 2.8 };
  };

  /* ================================================================ 6d. chain elongation / shortening on a carrier arm (fatty acid synthase, beta-oxidation) */
  M6.chain_elongation = function (C, m) {
    var T = C.T, g = new T.Group(), i, k, geo = sph(C), oxid = (m.action === 'oxidation' || m.mode2 === 'oxidation');
    var turns = clamp(Math.round(m.turns || 3), 1, 7), c0 = oxid ? clamp(Math.round(m.start_carbons || 16), 6, 18) : clamp(Math.round(m.start_carbons || 2), 2, 4);
    var Nmax = oxid ? c0 : Math.min(18, c0 + 2 * turns), Tt = 3.6, PER = turns * Tt + 1.5;
    var S = [[-1.3, 1.7, 0], [1.3, 2.0, 0], [3.0, 0.5, 0], [2.3, -1.5, 0]], ANCH = [-3.2, -1.4, 0], BC = [0.3, 0.2, 0];
    var site = oxid ? ['FAD-DH', 'Hydratase', 'NAD-DH', 'Thiolase'] : ['KS', 'KR', 'DH', 'ER'], scol = oxid ? [GOLD, BLUE, VIOLET, KELLY] : [GOLD, BLUE, VIOLET, RED];
    var body = new T.Mesh(sph(C), C.phong({ color: 0xcfe0d8, transparent: true, opacity: 0.2, depthWrite: false, shininess: 40 })); body.scale.set(4.6, 3.2, 1.6); body.position.set(BC[0], BC[1], -0.4); g.add(body);
    for (i = 0; i < 4; i++) {
      var d = new T.Mesh(geo, C.phong({ color: scol[i], shininess: 60, transparent: true, opacity: 0.9 })); d.scale.set(0.62, 0.62, 0.3); d.position.set(S[i][0], S[i][1], -0.1); g.add(d);
      labAt(C, g, site[i], S[i][0] + (i === 2 ? 0.2 : 0), S[i][1] + (i < 2 ? 0.95 : -0.95), 0.3, 0.42);
    }
    var pv = new T.Mesh(geo, C.phong({ color: SLATE, shininess: 60 })); pv.scale.setScalar(0.3); pv.position.set(ANCH[0], ANCH[1], 0); g.add(pv);
    labAt(C, g, oxid ? 'CoA' : 'ACP', ANCH[0] - 0.2, ANCH[1] - 0.8, 0.3, 0.42);
    var arm = C.cyls(14, C.phong({ color: 0x9a8c4a, shininess: 40 }), 6), armJ = C.spheres(15, C.phong({ color: 0xc9a227, shininess: 60 }), [8, 6]); g.add(arm); g.add(armJ);
    var cb = C.spheres(Nmax, C.phong({ color: 0x4a5753, shininess: 70, spec: 0x666666 }), [12, 8]), cd = C.cyls(Nmax, C.phong({ color: 0x7d928a, shininess: 20 }), 5); g.add(cb); g.add(cd);
    var hs = new T.Mesh(geo, C.phong({ color: 0xe2b33c, shininess: 80 })); hs.scale.setScalar(0.24); g.add(hs);
    var ox = new T.Mesh(geo, C.phong({ color: RED, shininess: 80 })); ox.scale.setScalar(0.14); g.add(ox);
    var IN = oxid ? ['FAD', 'H2O', 'NAD+', 'CoASH'] : ['Malonyl', 'NADPH', null, 'NADPH'], OUT = oxid ? ['FADH2', null, 'NADH', 'Ac-CoA'] : ['CO2', 'NADP+', 'H2O', 'NADP+'];
    var tin = [[0.0, 0.1], [0.34, 0.42], [0.54, 0.62], [0.74, 0.82]], tout = [[0.14, 0.26], [0.44, 0.54], [0.62, 0.72], [0.82, 0.94]];
    var COL = { 'Malonyl': GOLD, 'CO2': 0x8a9792, 'NADPH': 0x6c8fd0, 'NADP+': 0xa9bde0, 'H2O': 0x8cc6e0, 'FAD': 0xe6a84a, 'FADH2': 0xd98a3a, 'NAD+': 0xa9bde0, 'NADH': 0x6c8fd0, 'CoASH': 0xd9a2a0, 'Ac-CoA': 0xe0b45a };
    var tI = [], tO = [];
    for (i = 0; i < 4; i++) { tI[i] = IN[i] ? tok(C, g, geo, IN[i], COL[IN[i]] || GRAY, 0.2, 0.4) : null; tO[i] = OUT[i] ? tok(C, g, geo, OUT[i], COL[OUT[i]] || GRAY, 0.2, 0.4) : null; }
    var keys = [[0, 0], [0.28, 0], [0.38, 1], [0.5, 1], [0.58, 2], [0.7, 2], [0.78, 3], [0.9, 3], [1.0, 0]];
    var H = [0, 0, 0], SP = 0.36, R = 1.35, RAD = 0.08;
    function hand(u) {
      for (var q = 0; q < keys.length - 1; q++) if (u <= keys[q + 1][0] || q === keys.length - 2) {
        var k0 = keys[q], k1 = keys[q + 1], f = k0[1] === k1[1] ? 0 : ease((u - k0[0]) / (k1[0] - k0[0])), A = S[k0[1]], B = S[k1[1]];
        H[0] = lerp(A[0], B[0], f); H[1] = lerp(A[1], B[1], f) + 0.45 * Math.sin(Math.PI * f); H[2] = 0.3; return;
      }
    }
    var A0 = 0, C0 = [0, 0];
    function arcP(s, out) { var a = Math.PI + s / R; out[0] = C0[0] + R * Math.cos(a); out[1] = C0[1] + R * Math.sin(a); out[2] = 0.3 + 0.5 * Math.sin(s * 1.3); }
    var P1 = [0, 0, 0], P2 = [0, 0, 0], ctrl = [0, 0, 0], tmp = [0, 0, 0];
    function tick(t) {
      var gT = wrap(t, PER), inTurns = gT < turns * Tt, n = inTurns ? Math.floor(gT / Tt) : turns, u = inTurns ? (gT - n * Tt) / Tt : 0, len, fo, q, s, mm;
      hand(u);
      var cond = ease(sm(0.12, 0.26, u)), cle = ease(sm(0.8, 0.9, u));
      if (!oxid) len = c0 + 2 * (n + cond); else len = c0 - 2 * (n + cle);
      if (!inTurns) len = oxid ? c0 - 2 * turns : c0 + 2 * turns;
      fo = ease(sm(0, 0.5, gT)) * (1 - ease(sm(turns * Tt - 0.1, turns * Tt + 0.5, gT)));
      C0[0] = H[0] + R; C0[1] = H[1];
      // arm
      ctrl[0] = (ANCH[0] + H[0]) / 2; ctrl[1] = Math.min(ANCH[1], H[1]) - 1.6; ctrl[2] = 0.2;
      var pa = ANCH.slice(), pb;
      for (q = 1; q <= 14; q++) { pb = bez(ANCH, ctrl, H, q / 14); arm.set(q - 1, pa[0], pa[1], pa[2], pb[0], pb[1], pb[2], RAD, 0x9a8c4a); armJ.set(q - 1, pa[0], pa[1], pa[2], 0.1, 0xc9a227); pa = pb; }
      armJ.set(14, H[0], H[1], H[2], 0.1, 0xc9a227); arm.done(); armJ.done();
      hs.position.set(H[0], H[1], H[2]);
      // chain
      var hdv = null;
      for (mm = 0; mm < Nmax; mm++) {
        var ss = (len - 1 - mm) * SP + 0.34, sc = clamp(len - mm, 0, 1) * fo, ssl = Math.max(ss, 0);
        arcP(ssl, P1); var off = ((mm % 2) ? 1 : -1) * 0.11, rr = nrm([P1[0] - C0[0], P1[1] - C0[1], 0]);
        var bx = P1[0] + rr[0] * off, by = P1[1] + rr[1] * off, bz = P1[2];
        if (ss < 0) { bx = P1[0] - 0.0; by = P1[1]; }
        var lv = oxid && ss < 0.34 ? 1 - ease(clamp((0.34 - ss) / 0.7, 0, 1)) : 1;
        cb.set(mm, bx, by, bz, 0.15 * Math.max(sc * lv, 0.0001), oxid && ss < 0.6 ? mix(0x4a5753, GOLD, 0.7) : 0x4a5753);
        if (mm > 0) {
          var ss2 = (len - 1 - (mm - 1)) * SP + 0.34; arcP(Math.max(ss2, 0), P2); var rr2 = nrm([P2[0] - C0[0], P2[1] - C0[1], 0]), of2 = (((mm - 1) % 2) ? 1 : -1) * 0.11;
          var sc2 = Math.min(sc, clamp(len - (mm - 1), 0, 1) * fo);
          cd.set(mm, P2[0] + rr2[0] * of2, P2[1] + rr2[1] * of2, P2[2], bx, by, bz, 0.055 * Math.max(sc2 * lv, 0.0001), 0x7d928a);
        } else cd.set(0, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
        if (mm === Math.floor(len - 0.01) || (mm === Math.floor(len) - 1)) { /* head bead handled below */ }
      }
      cb.done(); cd.done();
      // head carbonyl O and S
      var sH = 0.34, hb = [0, 0, 0]; arcP(sH, hb); var rh = nrm([hb[0] - C0[0], hb[1] - C0[1], 0]);
      ox.position.set(hb[0] - rh[0] * 0.5, hb[1] - rh[1] * 0.5, hb[2]); ox.visible = fo > 0.05; ox.scale.setScalar(0.15 * fo + 0.0001);
      hs.scale.setScalar(0.24);
      // tokens
      var act = inTurns ? 1 : 0;
      for (k = 0; k < 4; k++) {
        var sp = S[k], od = nrm([sp[0] - BC[0], sp[1] - BC[1], 0]), ti = tin[k], to = tout[k];
        if (tI[k]) { var f = (u - ti[0]) / (ti[1] - ti[0]), a = f > 0 && f < 1.3 ? (f < 1 ? 1 : 1 - (f - 1) / 0.3) : 0; var e2 = ease(clamp(f, 0, 1)); tI[k].place(sp[0] + od[0] * 2.4 * (1 - e2) + (k === 0 ? -0.6 : 0.4) * (1 - e2), sp[1] + od[1] * 2.4 * (1 - e2) + 0.3 * (1 - e2), 0.5, 1 - 0.7 * (f > 1 ? (f - 1) / 0.3 : 0), a * act); }
        if (tO[k]) { var f2 = (u - to[0]) / (to[1] - to[0]), a2 = f2 > 0 && f2 < 1 ? Math.min(1, f2 * 5) * (1 - sm(0.6, 1, f2)) : 0, e3 = ease(clamp(f2, 0, 1)); tO[k].place(sp[0] + od[0] * 2.6 * e3 + 0.5 * e3, sp[1] + od[1] * 2.6 * e3 + 0.4 * e3, 0.5, 1, a2 * act); }
      }
    }
    tick(0);
    return { obj: g, r: 6.3, tick: tick, noSpin: true, fit: 2.6 };
  };

  /* ================================================================ 6e. swinging lipoyl arm between three active sites (pyruvate dehydrogenase) */
  M6.swinging_arm = function (C, m) {
    var T = C.T, g = new T.Group(), i, k, geo = sph(C), PER = 12;
    var aKG = /ketoglut/i.test('' + (m.substrate || ''));
    var P = [[-3.7, 0.4, 0], [0, -0.3, 0], [3.7, 0.4, 0]], names = ['E1', 'E2', 'E3'], ecol = [0x6c8fd0, 0x4fae88, 0xd9a23a], erad = [1.45, 1.75, 1.45];
    for (i = 0; i < 3; i++) {
      var b = new T.Mesh(geo, C.phong({ color: ecol[i], transparent: true, opacity: 0.55, depthWrite: false, shininess: 60 })); b.scale.setScalar(erad[i]); b.position.set(P[i][0], P[i][1], -0.5); g.add(b);
      var pk = new T.Mesh(geo, C.phong({ color: mix(ecol[i], 0x222222, 0.35), shininess: 40 })); pk.scale.set(0.5, 0.5, 0.25); pk.position.set(P[i][0] + (i === 1 ? 0 : (i === 0 ? 0.9 : -0.9)), P[i][1] + (i === 1 ? 1.0 : 0.4), 0.55); g.add(pk);
      labAt(C, g, names[i], P[i][0], P[i][1] - erad[i] - 0.5, 0.3, 0.55);
    }
    var SITE = [[P[0][0] + 0.9, P[0][1] + 0.4, 0.8], [P[1][0], P[1][1] + 1.0, 0.8], [P[2][0] - 0.9, P[2][1] + 0.4, 0.8]];
    var REST = [P[1][0] + 0.0, P[1][1] + 1.6, 0.9], ANCH = [P[1][0], P[1][1] - 0.2, 0.2];
    var arm = C.cyls(16, C.phong({ color: 0x9a8c4a, shininess: 40 }), 6), armJ = C.spheres(17, C.phong({ color: 0xc9a227, shininess: 50 }), [8, 6]); g.add(arm); g.add(armJ);
    var s1 = new T.Mesh(geo, C.phong({ color: 0xf2cf3c, shininess: 80 })), s2 = new T.Mesh(geo, C.phong({ color: 0xf2cf3c, shininess: 80 })); s1.scale.setScalar(0.24); s2.scale.setScalar(0.24); g.add(s1); g.add(s2);
    var ssb = C.cyls(1, C.phong({ color: 0xf2cf3c, shininess: 60 }), 6); g.add(ssb);
    var grp = tok(C, g, geo, null, 0xe0b45a, 0.22, 0.4), dummyL = null;
    var toks = {
      sub: tok(C, g, geo, aKG ? 'α-KG' : 'Pyruvate', 0xd9a2a0, 0.24, 0.42), co2: tok(C, g, geo, 'CO2', 0x8a9792, 0.18, 0.42),
      coa: tok(C, g, geo, 'CoASH', 0xd9a2a0, 0.2, 0.42), acoa: tok(C, g, geo, aKG ? 'Succinyl-CoA' : 'Acetyl-CoA', 0xe0b45a, 0.26, 0.42),
      nad: tok(C, g, geo, 'NAD+', 0xa9bde0, 0.2, 0.42), nadh: tok(C, g, geo, 'NADH', 0x6c8fd0, 0.22, 0.42)
    };
    var ctrl = [0, 0, 0], H = [0, 0, 0], q;
    function hpos(u, out) {
      var from, to, f; // keys: rest 0, E1 .06-.34, E2 .42-.64, E3 .70-.86, rest .94
      var st = [[0.0, REST], [0.06, REST], [0.17, SITE[0]], [0.34, SITE[0]], [0.46, SITE[1]], [0.64, SITE[1]], [0.76, SITE[2]], [0.86, SITE[2]], [0.97, REST], [1.0, REST]];
      for (q = 0; q < st.length - 1; q++) if (u <= st[q + 1][0] || q === st.length - 2) {
        f = st[q][1] === st[q + 1][1] ? 0 : ease((u - st[q][0]) / (st[q + 1][0] - st[q][0]));
        out[0] = lerp(st[q][1][0], st[q + 1][1][0], f); out[1] = lerp(st[q][1][1], st[q + 1][1][1], f) + 0.5 * Math.sin(Math.PI * f); out[2] = lerp(st[q][1][2], st[q + 1][1][2], f); return;
      }
    }
    function tick(t) {
      var u = wrap(t, PER) / PER, pa, pb, d;
      hpos(u, H);
      H[0] += 0.04 * Math.sin(TAU * 3 * u); H[1] += 0.04 * Math.cos(TAU * 2 * u);
      ctrl[0] = (ANCH[0] + H[0]) / 2 + (H[0] - ANCH[0]) * 0.0; ctrl[1] = Math.max(ANCH[1], H[1]) + 1.2; ctrl[2] = 1.0;
      pa = ANCH.slice();
      for (q = 1; q <= 16; q++) { pb = bez(ANCH, ctrl, H, q / 16); arm.set(q - 1, pa[0], pa[1], pa[2], pb[0], pb[1], pb[2], 0.07, 0x9a8c4a); armJ.set(q - 1, pa[0], pa[1], pa[2], 0.085, 0xc9a227); pa = pb; }
      armJ.set(16, H[0], H[1], H[2], 0.085, 0xc9a227); arm.done(); armJ.done();
      var tx = H[0] + (H[0] - ctrl[0]) * 0.0, oxd = u < 0.30 || u > 0.84 ? 1 : (u < 0.34 ? 1 - ease((u - 0.30) / 0.04) : 0), red = 0;
      // oxidised S-S before E1 and after E3; opened after the group is loaded, closed again at E3
      var sOpen = ease(sm(0.28, 0.34, u)) * (1 - ease(sm(0.78, 0.84, u)));
      s1.position.set(H[0] - 0.15 - 0.12 * sOpen, H[1] + 0.2 + 0.1 * sOpen, H[2] + 0.1); s2.position.set(H[0] + 0.15 + 0.12 * sOpen, H[1] - 0.05 - 0.1 * sOpen, H[2] + 0.1);
      ssb.set(0, s1.position.x, s1.position.y, s1.position.z, s2.position.x, s2.position.y, s2.position.z, 0.05 * Math.max(1 - sOpen, 0.0001), 0xf2cf3c); ssb.done();
      s1.material.color.setHex(mix(0xf2cf3c, 0xd9c98a, sOpen)); s2.material.color.setHex(mix(0xf2cf3c, 0xd9c98a, sOpen));
      // E1: substrate in, CO2 out, group handed to the arm
      var a1 = bump(u, 0.0, 0.06, 0.16, 0.2), e = ease(sm(0.02, 0.16, u));
      toks.sub.place(lerp(SITE[0][0] - 2.6, SITE[0][0] - 0.1, e), lerp(SITE[0][1] + 2.2, SITE[0][1] + 0.4, e), 1.0, 1 - 0.4 * sm(0.14, 0.2, u), (1 - sm(0.16, 0.22, u)) * ease(sm(0.0, 0.05, u)));
      var fc = (u - 0.16) / 0.14; toks.co2.place(SITE[0][0] - 0.4 - 0.8 * ease(fc), SITE[0][1] + 0.9 + 1.6 * ease(fc), 1.0, 1, fc > 0 && fc < 1 ? Math.min(1, fc * 4) * (1 - sm(0.5, 1, fc)) : 0);
      // acetyl group: from E1 site onto the arm tip at 0.24-0.34, carried to E2, transferred to CoASH at 0.52-0.6, leaves with CoA
      var gp = ease(sm(0.2, 0.3, u)), carry = u >= 0.3 && u < 0.56, ga;
      if (u < 0.3) grp.place(lerp(SITE[0][0] - 0.1, H[0], gp), lerp(SITE[0][1] + 0.1, H[1] + 0.35, gp), 1.0, 0.3 + 0.7 * ease(sm(0.16, 0.24, u)), ease(sm(0.17, 0.22, u)));
      else if (u < 0.56) grp.place(H[0] + 0.0, H[1] + 0.38, 1.0, 1, 1);
      else grp.place(0, 0, 0, 0, 0);
      var fa = (u - 0.5) / 0.1; // CoASH comes in, becomes acyl-CoA and leaves
      toks.coa.place(lerp(SITE[1][0] + 2.4, SITE[1][0] + 0.45, ease(fa)), lerp(SITE[1][1] + 2.4, SITE[1][1] + 0.3, ease(fa)), 1.1, 1, fa > 0 && fa < 1.1 ? Math.min(1, fa * 4) * (1 - sm(0.9, 1.1, fa)) : 0);
      var fl = (u - 0.58) / 0.16; toks.acoa.place(SITE[1][0] + 0.45 + 2.4 * ease(fl), SITE[1][1] + 0.3 + 2.3 * ease(fl), 1.1, 1, fl > 0 && fl < 1 ? Math.min(1, fl * 6) * (1 - sm(0.6, 1, fl)) : 0);
      var fn = (u - 0.72) / 0.1; toks.nad.place(lerp(SITE[2][0] + 2.4, SITE[2][0] + 0.3, ease(fn)), lerp(SITE[2][1] - 2.1, SITE[2][1] - 0.2, ease(fn)), 1.0, 1, fn > 0 && fn < 1.15 ? Math.min(1, fn * 4) * (1 - sm(0.9, 1.15, fn)) : 0);
      var fh = (u - 0.84) / 0.14; toks.nadh.place(SITE[2][0] + 0.3 + 1.6 * ease(fh), SITE[2][1] - 0.2 - 2.0 * ease(fh), 1.0, 1, fh > 0 && fh < 1 ? Math.min(1, fh * 6) * (1 - sm(0.6, 1, fh)) : 0);
    }
    tick(0);
    return { obj: g, r: 6.4, tick: tick, noSpin: true, fit: 2.55 };
  };

  /* ================================================================ 7a. replication fork (in the frame of the fork, DNA flows through) */
  function grid(cmin, cmax, dl, dc, exS, exE) { // sample positions that slide with the flow
    var a = [], i0 = Math.ceil((cmin - dl) / dc), c;
    if (exS) a.push(cmin);
    for (c = i0 * dc + dl; c <= cmax + 1e-6; c += dc) if (c > cmin + 1e-6 && c < cmax - 1e-6) a.push(c);
    if (exE) a.push(cmax);
    return a;
  }
  M7.replication_fork = function (C, m) {
    var T = C.T, g = new T.Group(), euk = (m.variant === 'eukaryotic'), geo = sph(C), i, j, k;
    var PER = 6.4, V = 0.8, PIT = 2.56, KK = TAU / PIT, DC = 0.256, RAD = 0.5, TB = PIT / V, LEN = 6.6, CPOL = 1.9;
    var ang = 30 * Math.PI / 180, dT = [Math.cos(ang), Math.sin(ang), 0], dB = [Math.cos(ang), -Math.sin(ang), 0], bT = [-dT[1], dT[0], 0], bB = [-dB[1], dB[0], 0];
    var CL1 = 0x00664a, CL2 = BLUE, NEWL = 0xe3a53a, NEWG = 0xe8872f, PRIM = RED;
    var MAXP = 44, MAXA = 44;
    var parS1 = C.cyls(MAXP, C.phong({ color: 0xffffff, shininess: 50 }), 5), parS2 = C.cyls(MAXP, C.phong({ color: 0xffffff, shininess: 50 }), 5), parR = C.cyls(MAXP, C.phong({ color: 0xaab8b2, shininess: 20 }), 4);
    var tT = C.cyls(MAXA, C.phong({ color: 0xffffff, shininess: 50 }), 5), nT = C.cyls(MAXA, C.phong({ color: 0xffffff, shininess: 50 }), 5), rT = C.cyls(MAXA, C.phong({ color: 0xaab8b2, shininess: 20 }), 4);
    var tB = C.cyls(MAXA, C.phong({ color: 0xffffff, shininess: 50 }), 5), nB = C.cyls(MAXA, C.phong({ color: 0xffffff, shininess: 50 }), 5), rB = C.cyls(MAXA, C.phong({ color: 0xaab8b2, shininess: 20 }), 4);
    g.add(parS1); g.add(parS2); g.add(parR); g.add(tT); g.add(nT); g.add(rT); g.add(tB); g.add(nB); g.add(rB);
    // helicase ring: six subunits spinning around the lagging template
    var hel = new T.Group(), hm = C.phong({ color: 0xe58a2f, shininess: 60, transparent: true, opacity: 0.92 }), hsp = [];
    for (i = 0; i < 6; i++) { var s = new T.Mesh(geo, hm); s.scale.setScalar(0.34); hel.add(s); hsp.push(s); }
    var hq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(dB[0], dB[1], dB[2]));
    hel.quaternion.copy(hq); hel.position.set(dB[0] * 0.55, dB[1] * 0.55, 0); g.add(hel);
    var polL = shell(C, g, geo, VIOLET, 0.42), polG = shell(C, g, geo, VIOLET, 0.42);
    polL.scale.set(0.9, 0.75, 0.75); polG.scale.set(0.9, 0.75, 0.75);
    var primer = C.spheres(1, C.basic({ color: PRIM }), [8, 6]);
    labAt(C, g, euk ? 'CMG' : 'DnaB', dB[0] * 0.55 - 0.3, dB[1] * 0.55 - 1.25, 0.8, 0.46);
    var lpl = labAt(C, g, euk ? 'Pol ε' : 'Pol III', dT[0] * CPOL + 0.2, dT[1] * CPOL + 1.1, 0.8, 0.44);
    var gpl = lab(C, euk ? 'Pol δ' : 'Pol III', 0.44); g.add(gpl);
    var l53 = lab(C, '3′', 0.5, '#b8641c'), l55 = lab(C, '5′', 0.5, '#b8641c'), l3L = lab(C, '3′', 0.5, '#b8641c'), l5L = lab(C, '5′', 0.5, '#b8641c');
    g.add(l53); g.add(l55); g.add(l3L); g.add(l5L);
    l53.position.set(dT[0] * (CPOL - 0.25), dT[1] * (CPOL - 0.25) + 0.75, 0.6); l55.position.set(dT[0] * (LEN + 0.3), dT[1] * (LEN + 0.3) + 0.6, 0.6);
    var P1 = [0, 0, 0], P2 = [0, 0, 0], ph1, ph2;
    function pt(c, axis, bvec, phi, out) { // strand point on the helix around the axis
      var cp = Math.cos(phi), sp = Math.sin(phi);
      if (axis === 0) { out[0] = c; out[1] = RAD * sp; out[2] = RAD * cp; return; }
      var w = ease(c / 1.6), bx = bvec[0] * w, by = 1 - w + bvec[1] * w, bl = Math.hypot(bx, by) || 1;
      out[0] = axis[0] * c + RAD * sp * bx / bl; out[1] = axis[1] * c + RAD * sp * by / bl; out[2] = RAD * cp;
    }
    var PA = [0, 0, 0], PB = [0, 0, 0];
    function strand(mesh, cs, axis, bvec, phoff, col, show, startIdx) {
      var n = 0, prev = null, c, jj;
      for (jj = 0; jj < cs.length; jj++) {
        c = cs[jj]; pt(c, axis, bvec, KK * (c - V * (T_now)) + phoff, P1);
        if (prev !== null && n < mesh.count) { var vis = show ? show(prev[3], c) : 1; mesh.set(n++, prev[0], prev[1], prev[2], P1[0], P1[1], P1[2], 0.07 * vis + 0.00001, col(prev[3], c)); }
        prev = [P1[0], P1[1], P1[2], c];
      }
      for (; n < mesh.count; n++) mesh.set(n, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff);
      mesh.done();
    }
    function rungs(mesh, cs, axis, bvec, phA, phB, show) {
      var n = 0, jj, c;
      for (jj = 0; jj < cs.length; jj++) {
        c = cs[jj]; var vis = show ? show(c) : 1;
        if (vis > 0 && n < mesh.count) { pt(c, axis, bvec, KK * (c - V * T_now) + phA, P1); pt(c, axis, bvec, KK * (c - V * T_now) + phB, P2); mesh.set(n++, P1[0], P1[1], P1[2], P2[0], P2[1], P2[2], 0.03, 0xaab8b2); }
      }
      for (; n < mesh.count; n++) mesh.set(n, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff);
      mesh.done();
    }
    var T_now = 0;
    var gp = [0, 0, 0];
    function tick(t) {
      T_now = t; var vt = V * t, dl = vt - Math.floor(vt / DC) * DC, i2, kk;
      // parental duplex (c from -LEN to 0)
      var cp = grid(-LEN, 0, dl, DC, false, true);
      strand(parS1, cp, 0, null, 0, function () { return CL1; }, null);
      strand(parS2, cp, 0, null, Math.PI, function () { return CL2; }, null);
      rungs(parR, cp, 0, null, 0, Math.PI, function (c) { return 1; });
      // arms
      var ca = grid(0, LEN, dl, DC, true, false);
      strand(tT, ca, dT, bT, 0, function () { return CL1; }, null);
      strand(tB, ca, dB, bB, Math.PI, function () { return CL2; }, null);
      strand(nT, ca, dT, bT, Math.PI, function (c0, c1) { return NEWL; }, function (c0, c1) { return c0 >= CPOL ? 1 : 0; });
      rungs(rT, ca, dT, bT, 0, Math.PI, function (c) { return c >= CPOL ? 1 : 0; });
      // Okazaki fragments on the lagging arm
      var fr = [], k0 = Math.floor(t / TB), act = null;
      for (kk = k0 - 3; kk <= k0; kk++) {
        var age = t - kk * TB; if (age < 0) continue;
        var c5 = 1.5 + V * age, gr = ease(age / 2.5), L = 2.15 * gr + 0.4 * ease(sm(4.0, 5.0, age)) * 1.0, c3 = c5 + L;
        fr.push([c5, c3, age]); if (age < 2.6) act = [c5, c3, age];
      }
      function inFrag(c0, c1) { for (var q = 0; q < fr.length; q++) if (c0 >= fr[q][0] - 1e-6 && c1 <= fr[q][1] + 1e-6) return fr[q]; return null; }
      strand(nB, ca, dB, bB, 0, function (c0, c1) { var f = inFrag(c0, c1); return f && c0 - f[0] < 0.3 && f[2] < 4.8 ? PRIM : NEWG; }, function (c0, c1) { return inFrag(c0, c1) ? 1 : 0; });
      rungs(rB, ca, dB, bB, Math.PI, 0, function (c) { return inFrag(c, c) ? 1 : 0; });
      // helicase
      for (i = 0; i < 6; i++) { var a = TAU * i / 6 + TAU * t / PER; hsp[i].position.set(0.8 * Math.cos(a), 0.8 * Math.sin(a), 0); }
      // polymerases
      polL.position.set(dT[0] * CPOL + 0.1, dT[1] * CPOL + 0.0, 0.0); polL.rotation.z = ang;
      lpl.position.set(dT[0] * CPOL + 0.1, dT[1] * CPOL + 1.1, 0.8);
      if (act) { var fa = sm(0.0, 0.3, act[2]) * (1 - sm(2.3, 2.6, act[2])); polG.visible = fa > 0.02; polG.material.opacity = 0.42 * fa; polG.position.set(dB[0] * act[1] + bB[0] * 0.0, dB[1] * act[1], 0); polG.rotation.z = -ang; gpl.visible = fa > 0.3; gpl.position.set(dB[0] * act[1] + 0.1, dB[1] * act[1] - 1.1, 0.8); gpl.material.opacity = fa;
        l3L.visible = fa > 0.3; l5L.visible = fa > 0.3; l3L.material.opacity = fa; l5L.material.opacity = fa;
        l3L.position.set(dB[0] * (act[1] + 0.45), dB[1] * (act[1] + 0.45) + 0.55, 0.6); l5L.position.set(dB[0] * (act[0] - 0.25), dB[1] * (act[0] - 0.25) + 0.55, 0.6); }
      else { polG.visible = false; gpl.visible = false; l3L.visible = false; l5L.visible = false; }
    }
    tick(0);
    return { obj: g, r: 6.2, tick: tick, noSpin: true, fit: 2.8 };
  };


  /* ================================================================ 7a. helicase (translocation and unwinding, hand-over-hand, one ATP per step) */
  M7.helicase = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, k;
    var nSub = clamp(Math.round(m.subunits || 6), 2, 8), ST = (6 % nSub === 0) ? 6 : nSub, PER = ST * 1.0, BPS = 2, DC = 0.34, RAD = 0.5, TW = TAU / (BPS * ST), SHIFT = BPS * ST * DC;
    var NB = Math.ceil(15.0 / DC) + 2, X0 = -7.4, RR = nSub === 2 ? 0.8 : 0.78, SR = clamp(RR * Math.sin(Math.PI / nSub) * 1.1, 0.3, 0.62);
    var KC = new T.Color();
    var strA = C.cyls(NB + 2, C.phong({ color: 0xffffff, shininess: 50 }), 5), strB = C.cyls(NB + 2, C.phong({ color: 0xffffff, shininess: 50 }), 5), rung = C.cyls(NB + 2, C.phong({ color: 0xaab8b2, shininess: 20 }), 4);
    g.add(strA); g.add(strB); g.add(rung);
    var CA = 0x00664a, CB = BLUE, HEL = 0xe58a2f, HELA = 0xf2c14e, HELD = 0xb8764a;
    var hs = []; for (i = 0; i < nSub; i++) { var mt = C.phong({ color: HEL, shininess: 60, transparent: true, opacity: 0.95 }), mm = new T.Mesh(geo, mt); mm.scale.setScalar(SR); g.add(mm); hs.push({ m: mm, mt: mt }); }
    var disc = new T.Mesh(C.g(new T.TorusGeometry(RR, 0.07, 8, 28)), C.basic({ color: 0xe9b27a, transparent: true, opacity: 0.35, depthWrite: false })); disc.rotation.y = Math.PI / 2; g.add(disc);
    labAt(C, g, m.label || (nSub === 2 ? 'Rep' : 'helicase'), 0, 1.75, 0.8, 0.5, '#8a4d12');
    labAt(C, g, '3′', X0 - 0.3, 0.45, 0.6, 0.5, '#b8641c'); labAt(C, g, '5′', X0 - 0.3, 2.35, 0.6, 0.5, '#b8641c');
    labAt(C, g, 'dsDNA', 4.4, -1.15, 0.6, 0.42, '#5d7b72'); labAt(C, g, 'ssDNA', -4.6, -0.75, 0.6, 0.42, '#5d7b72');
    var aTok = tok(C, g, geo, 'ATP', 0xf2c14e, 0.2, 0.42), dTok = tok(C, g, geo, 'ADP', 0xb8764a, 0.17, 0.4), pTok = tok(C, g, geo, 'Pi', 0xd98e3f, 0.13, 0.4);
    var arr = C.line([-1.7, -2.5, 0, 1.7, -2.5, 0, 1.7, -2.5, 0, 1.3, -2.3, 0, 1.7, -2.5, 0, 1.3, -2.7, 0], 0x6f817a, 0.8); g.add(arr);
    labAt(C, g, 'translocation', 0, -3.05, 0.6, 0.4, '#5d7b72');
    var XF = -0.05; // fork junction: the strands separate just in front of the ring
    function pnt(x, phi, which, out) { // which 0 = tracked (translocated) strand A, 1 = displaced strand B
      var e = ease(clamp((XF - x) / 0.8, 0, 1)), r = RAD * (1 - e), cp = Math.cos(phi), sp2 = Math.sin(phi);
      out[0] = x;
      if (which) { out[1] = -r * sp2 + 2.0 * e; out[2] = -r * cp; } else { out[1] = r * sp2; out[2] = r * cp; }
    }
    function stepAt(t) { var s = t / 1.0, n = Math.floor(s), f = s - n; return [n, f]; }
    function tick(t) {
      var sf = stepAt(wrap(t, PER)), n = sf[0], f = sf[1], dna = (n + sm(0.3, 0.75, f)) * BPS * DC, act = n % nSub, j;
      // base j sits at x = X0 + j*DC - dna; its helical phase is TW*j (fixed to the base), so the helix scrolls with the DNA
      var nA = 0, nB = 0, nR = 0, pA = [0, 0, 0], pB = [0, 0, 0], qA = [0, 0, 0], qB = [0, 0, 0];
      for (j = 0; j < NB; j++) {
        var jj = j + Math.floor(dna / DC), x = X0 + jj * DC - dna, ph = TW * jj;
        pnt(x, ph, 0, qA); pnt(x, ph, 1, qB);
        if (j > 0) {
          strA.set(nA++, pA[0], pA[1], pA[2], qA[0], qA[1], qA[2], 0.07, CA);
          strB.set(nB++, pB[0], pB[1], pB[2], qB[0], qB[1], qB[2], 0.07, CB);
        }
        if (x > XF + 0.05 && nR < rung.count) { var w = clamp((x - XF - 0.05) / 0.4, 0, 1); rung.set(nR++, qA[0], qA[1], qA[2], qB[0], qB[1], qB[2], 0.03 * w + 0.00001, 0xaab8b2); }
        pA[0] = qA[0]; pA[1] = qA[1]; pA[2] = qA[2]; pB[0] = qB[0]; pB[1] = qB[1]; pB[2] = qB[2];
      }
      for (; nA < strA.count; nA++) strA.set(nA, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff);
      for (; nB < strB.count; nB++) strB.set(nB, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff);
      for (; nR < rung.count; nR++) rung.set(nR, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff);
      strA.done(); strB.done(); rung.done();
      // helicase subunits around the tracked strand; the active subunit binds ATP, swings with the strand (power stroke), releases ADP + Pi
      var hx0 = -0.55, atpF = sm(0.0, 0.28, f) * (1 - sm(0.3, 0.38, f)), stroke = sm(0.3, 0.75, f) * (1 - sm(0.82, 1.0, f));
      for (i = 0; i < nSub; i++) {
        var a = TAU * i / nSub + Math.PI / 2, isA = (i === act), lift = isA ? stroke : 0;
        var ox = hx0 - 0.32 * lift, rr2 = RR + 0.16 * lift;
        hs[i].m.position.set(ox, rr2 * Math.cos(a), rr2 * Math.sin(a));
        var hot = isA ? (f < 0.34 ? ease(sm(0.0, 0.2, f)) : 1 - ease(sm(0.4, 0.8, f))) : 0;
        hs[i].mt.color.setHex(mix(HEL, isA && f < 0.34 ? HELA : HELD, hot));
        hs[i].m.scale.setScalar(SR * (1 + 0.12 * (isA ? Math.sin(Math.PI * clamp((f - 0.1) / 0.8, 0, 1)) : 0)));
      }
      disc.position.set(hx0, 0, 0);
      var aa = TAU * act / nSub + Math.PI / 2, sx = hx0, sy = (RR + 0.4) * Math.cos(aa), sz = (RR + 0.4) * Math.sin(aa);
      var ux = Math.cos(aa), uz = Math.sin(aa);
      // ATP arrives from outside the ring to the active subunit; ADP and Pi leave
      var af = sm(0.0, 0.26, f), fa = f < 0.3 ? 1 : 0;
      aTok.place(sx + 1.4 * (1 - af) * 0.5, sy + (1 - af) * 1.5 * ux * 1.0 + 0.35, sz + (1 - af) * 1.5 * uz, f < 0.32 ? 1 : 0, f < 0.3 ? Math.min(1, f * 12) : 0);
      var df = sm(0.55, 1.0, f);
      dTok.place(sx - 0.2 - 0.6 * df, sy + 0.3 + 1.7 * df * ux, sz + 1.7 * df * uz, f > 0.55 ? 1 : 0, f > 0.55 ? 1 - ease(sm(0.9, 1.0, f)) : 0);
      pTok.place(sx + 0.5 + 0.7 * df, sy + 0.35 + 1.9 * df * ux, sz + 1.9 * df * uz, f > 0.55 ? 1 : 0, f > 0.55 ? 1 - ease(sm(0.9, 1.0, f)) : 0);
    }
    var shl = shell(C, g, geo, 0xe58a2f, 0.16); shl.scale.set(0.55, RR + SR + 0.15, RR + SR + 0.15); shl.position.set(-0.55, 0, 0);
    tick(0);
    var w2 = new T.Group(); g.rotation.y = -0.85; g.rotation.x = 0.15; w2.add(g);
    return { obj: w2, r: 6.2, tick: tick, noSpin: true, fit: 2.7 };
  };

  /* ================================================================ 7b. transcription bubble */
  M7.transcription_bubble = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, k, open = /open/i.test('' + (m.stage || '')), PER = 6.4;
    var V = open ? 0 : 0.8, PIT = 2.56, KK = TAU / PIT, DC = 0.256, RAD = 0.5, XL = 6.4, XB0 = -1.0, WB = clamp((m.unwound_bp || 12) / 12, 0.5, 1.4) * 2.6;
    var tS = C.cyls(80, C.phong({ color: 0xffffff, shininess: 50 }), 5), nS = C.cyls(80, C.phong({ color: 0xffffff, shininess: 50 }), 5), rg = C.cyls(80, C.phong({ color: 0xaab8b2, shininess: 20 }), 4);
    g.add(tS); g.add(nS); g.add(rg);
    var pol = shell(C, g, geo, VIOLET, 0.34); pol.scale.set(2.5, 1.8, 1.55); pol.position.set(0.55, 0.15, 0);
    var pl = labAt(C, g, 'RNA pol', 0.6, 2.3, 0.4, 0.5);
    // RNA path (control points) and arc-length table
    var CP = [[1.0, -0.75, 0.15], [-0.3, -0.75, 0.15], [-1.1, -0.15, 0.5], [-1.8, 0.9, 0.9], [-3.0, 1.7, 0.9], [-4.4, 1.9, 0.6], [-5.8, 1.4, 0.3], [-7.0, 1.7, 0.1]];
    var curve = new T.CatmullRomCurve3(CP.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), PTS = curve.getSpacedPoints(160), LT = 0, PL = [0];
    for (i = 1; i < PTS.length; i++) { LT += PTS[i].distanceTo(PTS[i - 1]); PL.push(LT); }
    function pathAt(s, out) { var f = clamp(s / LT, 0, 1) * 160, i0 = Math.floor(f), f1 = f - i0, a = PTS[Math.min(i0, 160)], b = PTS[Math.min(i0 + 1, 160)]; out[0] = lerp(a.x, b.x, f1); out[1] = lerp(a.y, b.y, f1); out[2] = lerp(a.z, b.z, f1); }
    var SP = 0.32, NR = Math.floor(LT / SP) + 1;
    var rb = C.spheres(NR, C.phong({ color: 0xffffff, shininess: 70 }), [8, 6]), rc = C.cyls(NR, C.phong({ color: 0xe9a15a, shininess: 30 }), 5); g.add(rb); g.add(rc);
    var ntp = tok(C, g, geo, 'NTP', GOLD, 0.2, 0.42), ppi = tok(C, g, geo, 'PPi', 0xb9a0d8, 0.2, 0.42);
    var sig = open ? tok(C, g, geo, 'σ', 0x6c8fd0, 0.55, 0.55) : null;
    var l5 = labAt(C, g, '5′', -6.7, 2.55, 0.3, 0.5), l3 = labAt(C, g, '3′', 1.55, -1.35, 0.8, 0.5);
    var P1 = [0, 0, 0], P2 = [0, 0, 0], T_now = 0, XB1 = XB0 + WB, ob0 = 1;
    function obf(x) { return bump(x, XB0 - 0.6, XB0 + 0.15, XB1 - 0.15, XB1 + 0.6) * ob0; }
    function pt(x, phase, side, out) { // side +1 coding strand (up), -1 template (down)
      var o = obf(x), ph = KK * (x + V * T_now) + phase, cp = Math.cos(ph), sp = Math.sin(ph), w = 1 - 0.7 * o;
      out[0] = x; out[1] = RAD * sp * w + side * 1.0 * o; out[2] = RAD * cp * w - (side > 0 ? 0.45 * o : 0);
    }
    function strand(mesh, cs, phase, side, col) {
      var n = 0, prev = null, jj;
      for (jj = 0; jj < cs.length; jj++) { pt(cs[jj], phase, side, P1); if (prev) mesh.set(n++, prev[0], prev[1], prev[2], P1[0], P1[1], P1[2], 0.07, col); prev = [P1[0], P1[1], P1[2]]; }
      for (; n < mesh.count; n++) mesh.set(n, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff); mesh.done();
    }
    function tick(t) {
      T_now = t; var u = wrap(t, PER) / PER, dl = wrap(-V * t, DC), cs = grid(-XL, XL, dl, DC, true, true), n = 0, jj;
      ob0 = open ? ease(sm(0.06, 0.55, u)) * (1 - ease(sm(0.88, 0.97, u))) : 1;
      strand(tS, cs, 0, -1, BLUE); strand(nS, cs, Math.PI, 1, FOREST);
      for (jj = 0; jj < cs.length; jj++) {
        var o = obf(cs[jj]); if (o < 0.4 && n < rg.count) { pt(cs[jj], 0, -1, P1); pt(cs[jj], Math.PI, 1, P2); rg.set(n++, P1[0], P1[1], P1[2], P2[0], P2[1], P2[2], 0.03 * (1 - o * 2.2), 0xaab8b2); }
      }
      for (; n < rg.count; n++) rg.set(n, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff); rg.done();
      // RNA
      var vis = open ? 0 : 1, b0 = 0, pp = [0, 0, 0], pq = [0, 0, 0], sj, sj2;
      for (i = 0; i < NR; i++) {
        sj = wrap(i * SP + V * t, NR * SP); pathAt(sj, pp);
        var sc = sm(0.0, 0.5, sj) * (1 - sm(LT - 1.6, LT - 0.2, sj)) * vis;
        if (open) { sj = 0.2 * i; pathAt(sj, pp); sc = (i < 3 ? ease((ob0 - 0.7) / 0.3) : 0); }
        rb.set(i, pp[0], pp[1], pp[2], 0.15 * Math.max(sc, 0.0001), mix(0xe58a2f, 0xf2c27a, clamp(sj / LT, 0, 1)));
        sj2 = sj - SP; if (sj2 < 0 || sj > LT) sc *= 0; pathAt(Math.max(sj2, 0), pq);
        rc.set(i, pq[0], pq[1], pq[2], pp[0], pp[1], pp[2], 0.05 * Math.max(Math.min(sc, 1), 0.0001) * (open ? 0 : 1) * (sj2 >= 0 && sj < LT ? 1 : 0), 0xe9a15a);
      }
      rb.done(); rc.done();
      // NTP in, PPi out (every 1.6 s)
      var q = wrap(t, 1.6) / 1.6, fi = ease(sm(0, 0.45, q));
      if (open) { ntp.place(0, 0, 0, 0, 0); ppi.place(0, 0, 0, 0, 0); sig.place(0.6, 2.0, 0.4, 1, ob0 > 0.05 ? 1 : 0); }
      else {
        ntp.place(lerp(3.2, 1.0, fi), lerp(2.7, -0.55, fi), 0.9, 1 - 0.3 * sm(0.4, 0.5, q), q < 0.5 ? Math.min(1, q * 8) * (1 - sm(0.42, 0.5, q)) : 0);
        var fo = ease(sm(0.5, 1, q)); ppi.place(lerp(1.1, 3.5, fo), lerp(-0.5, 1.6, fo), 0.9, 1, q > 0.5 ? Math.min(1, (q - 0.5) * 8) * (1 - sm(0.8, 1, q)) : 0);
      }
      l5.visible = l3.visible = !open;
    }
    tick(0);
    return { obj: g, r: 6.0, tick: tick, noSpin: true, fit: 2.85 };
  };

  /* ================================================================ 7c. translation (ribosome in its own frame; mRNA flows 5' to 3' through E, P, A) */
  var CODC = { 0: [RED, BLUE, GOLD], 1: [GOLD, KELLY, BLUE] };       // anticodon colours for codon types AUG and GCU
  var CODB = { 0: [BLUE, RED, KELLY], 1: [KELLY, GOLD, RED] };        // mRNA base colours: A U G / G C U
  var AAC = [KELLY, GOLD];
  M7.translation = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, j, k, ph = ('' + (m.phase || 'elongation')).toLowerCase(), isInit = /init/.test(ph), isTerm = /term/.test(ph), isPoly = /poly/.test(ph), isSites = /sites/.test(ph);
    var Tc = 5.0, PER = (isInit || isTerm) ? 11 : (isPoly ? 8 : 2 * Tc);
    var lg = shell(C, g, geo, 0x6cc29c, 0.3), sm2 = shell(C, g, geo, VIOLET, 0.32);
    lg.scale.set(3.0, 1.6, 1.5); sm2.scale.set(2.6, 1.0, 1.35);
    var LGY = 2.35, SMY = -1.0;
    if (isPoly) return polysome(C, m, g, geo, lg, sm2);
    var NM = 14 * 3, mb = C.spheres(NM, C.phong({ color: 0xffffff, shininess: 70 }), [8, 6]), mc = C.cyls(NM, C.phong({ color: 0xb8c4be, shininess: 20 }), 4); g.add(mb); g.add(mc);
    var ts = C.spheres(15, C.phong({ color: 0xffffff, shininess: 70 }), [10, 8]), tc = C.cyls(9, C.phong({ color: 0xd6877a, shininess: 30 }), 5); g.add(ts); g.add(tc);
    var NC = 9, SPc = 0.34, pb = C.spheres(NC, C.phong({ color: 0xffffff, shininess: 70 }), [10, 8]), pc = C.cyls(NC, C.phong({ color: 0x9a8aa8, shininess: 20 }), 5); g.add(pb); g.add(pc);
    labAt(C, g, 'E', -1.2, -0.5, 0.8, 0.5); labAt(C, g, 'P', 0, -0.5, 0.8, 0.5); labAt(C, g, 'A', 1.2, -0.5, 0.8, 0.5);
    var five = labAt(C, g, '5′', -4.9, 0.55, 0.6, 0.45), three = labAt(C, g, '3′', 4.9, 0.55, 0.6, 0.45);
    var rf = (isTerm) ? tok(C, g, geo, 'RF1', 0x6c8fd0, 0.62, 0.5) : null;
    var rrf = isTerm ? tok(C, g, geo, 'RRF', 0xb9a0d8, 0.4, 0.45) : null;
    var ifs = isInit ? tok(C, g, geo, 'IF', 0xe58a2f, 0.35, 0.5) : null, ifl = null;
    var EXIT = [[-0.6, 2.55, 0.2], [-1.9, 3.1, 0.2], [-3.0, 3.9, 0.2], [-4.1, 4.5, 0.2]];
    var cum = [0, 0, 0, 0];
    for (i = 1; i < 4; i++) cum[i] = cum[i - 1] + Math.hypot(EXIT[i][0] - EXIT[i - 1][0], EXIT[i][1] - EXIT[i - 1][1]);
    function acc(xc) { return xc >= 0 ? 0.3 + 0.54 * xc : 0.3 + 0.917 * xc; }
    function chainPt(s, ax, ay, out) { // polyline: (ax,ay) -> EXIT[0] -> ... ; s arc length from anchor
      var d0 = Math.hypot(EXIT[0][0] - ax, EXIT[0][1] - ay), q;
      if (s <= d0) { var f = d0 > 1e-6 ? s / d0 : 0; out[0] = lerp(ax, EXIT[0][0], f); out[1] = lerp(ay, EXIT[0][1], f); out[2] = 0.2; return; }
      s -= d0; for (q = 1; q < 4; q++) { var L = cum[q] - cum[q - 1]; if (s <= L) { var f2 = s / L; out[0] = lerp(EXIT[q - 1][0], EXIT[q][0], f2); out[1] = lerp(EXIT[q - 1][1], EXIT[q][1], f2); out[2] = 0.2; return; } s -= L; }
      out[0] = EXIT[3][0]; out[1] = EXIT[3][1]; out[2] = 0.2;
    }
    function trna(idx, xs, yo, s, aaCol, ctype, arrowAcc) {
      var b = idx * 5, ac = acc(xs), cc = CODC[ctype], sc = Math.max(s, 0.0001);
      for (var q = 0; q < 3; q++) ts.set(b + q, xs + (q - 1) * 0.4, 0.45 + yo, 0.15, 0.14 * sc, cc[q]);
      ts.set(b + 3, ac, 2.25 + yo, 0.15, (aaCol !== null ? 0.22 : 0.0001) * sc, aaCol === null ? GRAY : aaCol);
      ts.set(b + 4, xs, 1.55 + yo, 0.15, 0.1 * sc, 0xd6877a);
      var c = idx * 3;
      tc.set(c, xs, 0.62 + yo, 0.15, xs, 1.55 + yo, 0.15, 0.07 * sc, 0xd6877a);
      tc.set(c + 1, xs, 1.55 + yo, 0.15, ac, 2.25 + yo, 0.15, 0.07 * sc, 0xd6877a);
      tc.set(c + 2, xs, 1.15 + yo, 0.15, xs + (xs > 0.6 ? 0.55 : -0.55) * 0.9 + 0.2, 1.4 + yo, 0.15, 0.06 * sc, 0xe3a39a);
    }
    var P0 = [0, 0, 0], P1 = [0, 0, 0];
    function mrna(n, s, fadeA) {
      var idx = 0, cm, b, x, y = 0, sc, prevx = null, ty;
      for (cm = -6; cm <= 7; cm++) {
        ty = ((n + cm) % 2 + 2) % 2;
        for (b = -1; b <= 1; b++) {
          x = 1.2 * (cm - s) + 0.4 * b; sc = clamp((5.6 - Math.abs(x)) / 0.9, 0, 1) * fadeA; var col = CODB[ty][b + 1];
          if (isTerm && Math.abs(1.2 * (cm - s) - 1.2) < 0.3) col = RED;
          mb.set(idx, x, y, 0, 0.15 * Math.max(sc, 0.0001), col);
          if (prevx !== null) mc.set(idx, prevx, 0, 0, x, 0, 0, 0.05 * Math.max(Math.min(sc, 1), 0.0001), 0xb8c4be); else mc.set(idx, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
          prevx = x; idx++;
        }
      }
      mb.done(); mc.done();
    }
    function chain(n, prog, ax, ay, scl, type0) {
      var q, s, sc, col, prev = [0, 0, 0], cur = [0, 0, 0];
      for (q = 0; q < NC; q++) {
        s = (q + prog) * SPc; chainPt(s, ax, ay, cur); sc = ease(clamp(s / 0.3, 0, 1)) * (1 - ease(clamp((s - 2.55) / 0.35, 0, 1))) * scl;
        col = AAC[(((n + 1 - q) % 2) + 2) % 2]; if (type0 !== undefined) col = AAC[(q + type0) % 2];
        pb.set(q, cur[0], cur[1], cur[2], 0.17 * Math.max(sc, 0.0001), col);
        if (q === 0) pc.set(0, ax, ay, 0.2, cur[0], cur[1], cur[2], 0.06 * Math.max(sc, 0.0001), 0x9a8aa8); else pc.set(q, prev[0], prev[1], prev[2], cur[0], cur[1], cur[2], 0.06 * Math.max(Math.min(sc, ease(clamp(((q - 1 + prog) * SPc - 0.0) / 0.3, 0, 1))), 0.0001), 0x9a8aa8);
        prev[0] = cur[0]; prev[1] = cur[1]; prev[2] = cur[2];
      }
      pb.done(); pc.done();
    }
    function tick(t) {
      var gt = wrap(t, PER), n, u, s, xM, xA, xL, aL, aA, aM, yA, prog, ax, ay, car, q;
      lg.position.set(0, LGY, 0); sm2.position.set(0, SMY, 0);
      if (isInit) {
        u = gt / PER; var fo = 1 - sm(0.9, 0.97, u), fi = sm(0.0, 0.06, u);
        var sx = lerp(-4.2, 0, ease(sm(0.08, 0.34, u))), sy = SMY, lx = lerp(0.0, 0, 1), ly = lerp(LGY + 3.6, LGY, ease(sm(0.58, 0.82, u)));
        sm2.position.set(sx, sy, 0); lg.position.set(lx, ly, 0); sm2.material.opacity = 0.32 * fo * Math.max(fi, 0.0001); lg.material.opacity = 0.3 * fo * sm(0.5, 0.58, u);
        mrna(0, 0.0 - 0, fo); five.visible = three.visible = true;
        var tx = lerp(-3.4, 0, ease(sm(0.36, 0.56, u))), ty2 = lerp(2.4, 0, ease(sm(0.36, 0.56, u)));
        for (q = 0; q < 3; q++) { for (j = 0; j < 5; j++) ts.set(q * 5 + j, 0, 0, 0, 0.0001, 0xffffff); } for (q = 0; q < 9; q++) tc.set(q, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
        trna(0, 0, 0, 0.0001, null, 0, 0); trna(0, tx, ty2, ease(sm(0.36, 0.44, u)) * fo, KELLY, 0);
        ts.done(); tc.done();
        for (q = 0; q < NC; q++) { pb.set(q, 0, 0, 0, 0.0001, 0xffffff); pc.set(q, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff); } pb.done(); pc.done();
        ifs.place(sx - 0.3, sy + 1.1, 0.8, 1, (sm(0.05, 0.12, u) * (1 - sm(0.56, 0.66, u))) * fo);
        return;
      }
      if (isTerm) {
        u = gt / PER; var fo2 = 1 - sm(0.9, 0.97, u) * 0 , rj = ease(sm(0.5, 0.74, u)) * (1 - ease(sm(0.88, 0.98, u)));
        lg.position.set(0, LGY + 1.1 * rj, 0); sm2.position.set(0, SMY - 0.8 * rj, 0);
        mrna(0, 0, 1); var ta = (1 - sm(0.42, 0.55, u)) * (u > 0.9 ? sm(0.93, 1.0, u) : 1);
        for (q = 0; q < 15; q++) ts.set(q, 0, 0, 0, 0.0001, 0xffffff); for (q = 0; q < 9; q++) tc.set(q, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
        trna(0, 0, 0, ta, null, 0, 0); ts.done(); tc.done();
        var rel = ease(sm(0.3, 0.5, u)), vis = (u < 0.88 ? 1 : sm(0.93, 1.0, u));
        for (q = 0; q < NC; q++) { var sd = (q + 0.0) * SPc + rel * 2.2; chainPt(sd, 0.3, 2.25 + 0.0, P1); var scc = ease(clamp(sd / 0.3, 0, 1)) * (1 - ease(clamp((sd - 2.3 + 0.0) / 0.5, 0, 1))) * vis * (q < 6 ? 1 : 0.0001); pb.set(q, P1[0], P1[1] + 0.6 * rel, P1[2], 0.17 * Math.max(scc, 0.0001), AAC[q % 2]); if (q > 0) { pc.set(q, P0[0], P0[1] + 0.6 * rel, P0[2], P1[0], P1[1] + 0.6 * rel, P1[2], 0.06 * Math.max(Math.min(scc, 1), 0.0001), 0x9a8aa8); } else pc.set(0, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff); P0[0] = P1[0]; P0[1] = P1[1]; P0[2] = P1[2]; }
        pb.done(); pc.done();
        var rx = lerp(4.0, 1.2, ease(sm(0.04, 0.26, u))), ry = lerp(1.6, 0.55, ease(sm(0.04, 0.26, u)));
        rf.place(rx, ry, 0.9, 1, sm(0.02, 0.1, u) * (1 - sm(0.74, 0.84, u)));
        rrf.place(lerp(3.8, 0.4, ease(sm(0.62, 0.78, u))), lerp(-2.2, -1.0, ease(sm(0.62, 0.78, u))), 0.9, 1, sm(0.6, 0.68, u) * (1 - sm(0.88, 0.95, u)));
        return;
      }
      n = Math.floor(gt / Tc); u = (gt - n * Tc) / Tc; xM = 0; xA = 1.2; xL = -1.2; aL = 1; aA = 1; aM = 1; yA = 0;
      var tr = ease(sm(0.45, 0.85, u)); s = tr;
      if (isSites) { u = 0.2; s = 0; n = 0; tr = 0; }
      // leaver: leaves the E site; arriver enters the A site; mid translocates P->E, arriver A->P
      var lv = ease(sm(0.04, 0.3, u)), av = ease(sm(0.0, 0.25, u));
      var xl = -1.2 - 2.0 * lv, sl = isSites ? 1 : 1 - sm(0.12, 0.3, u);
      var xm = 0 - 1.2 * tr, xa = lerp(3.6, 1.2, av) - 1.2 * tr, ya = -1.1 * (1 - av), sa = isSites ? 1 : sm(0.0, 0.08, u);
      for (q = 0; q < 15; q++) ts.set(q, 0, 0, 0, 0.0001, 0xffffff);
      trna(0, xl, 0, sl, null, (n + 1) % 2, 0);
      trna(1, xm, 0, 1, null, n % 2, 0);
      trna(2, xa, ya, sa, u < 0.27 || isSites ? AAC[(n + 1) % 2] : null, (n + 1) % 2, 0);
      // codon types follow the codon the tRNA is paired with: leaver n-1, mid n, arriver n+1
      ts.done(); tc.done();
      // peptide: carried by mid until the transfer (0.25-0.4), then by the arriver
      var tf = ease(sm(0.25, 0.4, u)), axp = lerp(acc(xm), acc(xa), tf), ayp = lerp(2.25, 2.25 + ya, tf);
      if (isSites) { tf = 0; axp = acc(xm); ayp = 2.25; }
      chain(n, isSites ? 0.0 : tf, axp, ayp, 1);
      mrna(n, s, 1);
      five.visible = three.visible = true;
    }
    tick(0);
    var wr = new T.Group(); g.position.y = -1.3; wr.add(g);
    return { obj: wr, r: 6.3, tick: tick, noSpin: true, fit: 2.55 };
  };

  function polysome(C, m, g, geo, lg, sm2) {
    var T = C.T, i, j, NR = Math.max(3, Math.min(6, m.ribosomes || 5)), SPC = 2.7, V = 0.9, PER = SPC / V * 1.0;
    var bigL = new T.Group(), items = [];
    g.remove(lg); g.remove(sm2);
    var NB = 52, mb = C.spheres(NB, C.phong({ color: 0xffffff, shininess: 70 }), [8, 6]), mc = C.cyls(NB, C.phong({ color: 0xb8c4be, shininess: 20 }), 4); g.add(mb); g.add(mc);
    var L = [], S2 = [], pbs = [];
    var CH = 8, chb = C.spheres((NR + 1) * CH, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]), chc = C.cyls((NR + 1) * CH, C.phong({ color: 0x9a8aa8, shininess: 20 }), 4); g.add(chb); g.add(chc);
    var gl = [], gs = [];
    for (i = 0; i <= NR; i++) { var a = shell(C, g, geo, 0x6cc29c, 0.42), b = shell(C, g, geo, VIOLET, 0.42); a.scale.set(0.95, 0.5, 0.5); b.scale.set(0.8, 0.3, 0.42); L.push(a); S2.push(b); }
    labAt(C, g, '5′', -6.4, 0.5, 0.4, 0.45); labAt(C, g, '3′', 6.4, 0.5, 0.4, 0.45);
    labAt(C, g, 'Ribosome', 0, -1.6, 0.4, 0.5);
    var X0 = -((NR) * SPC) / 2 + SPC / 2 - 0.0;
    function tick(t) {
      var u = wrap(t, PER) / PER, idx = 0, q, ch, x, sc, k, prev;
      for (q = -6.5; q <= 6.5; q += 0.26) { if (idx >= NB) break; sc = clamp((6.3 - Math.abs(q)) / 0.8, 0, 1); mb.set(idx, q, 0, 0, 0.1 * Math.max(sc, 0.0001), BASEC['AUGC'.charAt(Math.floor((q + 7) / 0.26) % 4)]); mc.set(idx, q - 0.26, 0, 0, q, 0, 0, 0.04 * Math.max(Math.min(sc, 1), 0.0001), 0xb8c4be); idx++; }
      for (; idx < NB; idx++) { mb.set(idx, 0, 0, 0, 0.0001, 0xffffff); mc.set(idx, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff); }
      mb.done(); mc.done();
      for (q = 0; q <= NR; q++) {
        x = -6.0 + (q + u) * SPC * (12.0 / (NR * SPC)); x = -6.2 + (q + u) * (12.4 / NR);
        sc = ease(clamp((x + 6.4) / 0.9, 0, 1)) * (1 - ease(clamp((x - 5.4) / 0.9, 0, 1)));
        L[q].position.set(x, 0.62, 0); L[q].scale.set(0.95 * Math.max(sc, 0.001), 0.5 * Math.max(sc, 0.001), 0.5 * Math.max(sc, 0.001)); S2[q].position.set(x, -0.18, 0); S2[q].scale.set(0.8 * Math.max(sc, 0.001), 0.3 * Math.max(sc, 0.001), 0.42 * Math.max(sc, 0.001));
        L[q].visible = S2[q].visible = sc > 0.02;
        var frac = clamp((x + 6.2) / 12.0, 0, 1), len = CH * frac * 1.15, px = x - 0.3, py = 0.4, cur = [0, 0], pv = [0, 0];
        for (k = 0; k < CH; k++) {
          var sk = clamp(len - k, 0, 1) * sc, ang = -0.55 - 0.0, ss = k * 0.28; var cx = x - 0.2 - ss * 0.8 + 0.0, cy = 1.0 + ss * 0.9 + 0.1 * Math.sin(k * 1.1 + q);
          // nascent chain rises from the ribosome toward the upper left
          chb.set(q * CH + k, cx, cy, 0.1, 0.12 * Math.max(sk, 0.0001), AAC[k % 2]);
          if (k > 0) chc.set(q * CH + k, pv[0], pv[1], 0.1, cx, cy, 0.1, 0.045 * Math.max(Math.min(sk, clamp(len - (k - 1), 0, 1) * sc), 0.0001), 0x9a8aa8); else chc.set(q * CH, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
          pv[0] = cx; pv[1] = cy;
        }
      }
      chb.done(); chc.done();
    }
    tick(0);
    return { obj: g, r: 7.4, tick: tick, noSpin: true, fit: 1.95 };
  }

  /* ================================================================ 7d. codon reading */
  var GCODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', GIDX = { U: 0, C: 1, A: 2, G: 3 };
  var AACOL = [KELLY, GOLD, BLUE, VIOLET, 0xe58a2f, 0x56b78b, 0xd9a2a0, 0x6c8fd0, 0xa3c24a, 0xb07a5a];
  function aaOf(cod) { return GCODE.charAt(16 * GIDX[cod.charAt(0)] + 4 * GIDX[cod.charAt(1)] + GIDX[cod.charAt(2)]); }
  function aaColor(a) { return a === '*' ? RED : AACOL[(a.charCodeAt(0) * 7) % AACOL.length]; }
  var COMP = { A: 'U', U: 'A', G: 'C', C: 'G' };
  M7.codon_reading = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, j, k, seq = ('' + (m.mrna || 'AUGGCUUACGGA')).toUpperCase().replace(/T/g, 'U').replace(/[^ACGU]/g, '').slice(0, 18), n = seq.length;
    if (n < 6) seq = 'AUGGCUUACGGA', n = 12;
    var SPC = Math.min(0.62, 8.6 / (n - 1)), XO = -(n - 1) * SPC / 2, ST = 1.35, PERP = 0;
    var starts = [clamp(m.frame || 0, 0, 2)];
    if (m.shift) starts.push(starts[0] + clamp(m.shift, 1, 2));
    var passes = [];
    for (i = 0; i < starts.length; i++) {
      var cods = [], aas = [], stopAt = -1;
      for (j = starts[i]; j + 3 <= n; j += 3) { var cd = seq.substr(j, 3), aa = aaOf(cd); cods.push(j); aas.push(aa); if (aa === '*' && stopAt < 0) { stopAt = cods.length - 1; break; } }
      passes.push({ cods: cods, aas: aas, stop: stopAt, t0: PERP });
      PERP += cods.length * ST + 1.3;
    }
    var PER = PERP + 2.2, NAA = 0; for (i = 0; i < passes.length; i++) NAA += passes[i].cods.length;
    var bs = C.spheres(n, C.phong({ color: 0xffffff, shininess: 70 }), [14, 10]), bc = C.cyls(n, C.phong({ color: 0xb8c4be, shininess: 20 }), 5); g.add(bs); g.add(bc);
    var letters = {}, ls = [];
    for (i = 0; i < n; i++) { var ch = seq.charAt(i); if (!letters[ch]) letters[ch] = lab(C, ch, 0.34, '#ffffff'); var sp = letters[ch].clone(); sp.position.set(XO + i * SPC, 0, 0.4); g.add(sp); ls.push(sp); }
    var box = new T.Group(), bmat = C.phong({ color: FOREST, transparent: true, opacity: 0.22, depthWrite: false, shininess: 30 });
    var bw = 3 * SPC + 0.08, bm = new T.Mesh(C.g(new T.BoxGeometry(bw, 0.78, 0.7)), bmat); box.add(bm); var be = C.boxEdges(bw, 0.78, 0.7, FOREST, 0.9); box.add(be); g.add(box);
    var an = C.spheres(3, C.phong({ color: 0xffffff, shininess: 70 }), [10, 8]), sc = C.cyls(1, C.phong({ color: 0xd6877a, shininess: 30 }), 5); g.add(an); g.add(sc);
    var aab = C.spheres(NAA, C.phong({ color: 0xffffff, shininess: 70 }), [12, 8]), aac = C.cyls(NAA, C.phong({ color: 0x9a8aa8, shininess: 20 }), 5); g.add(aab); g.add(aac);
    var aaf = C.spheres(1, C.phong({ color: 0xffffff, shininess: 70 }), [12, 8]); g.add(aaf);
    var stopL = lab(C, 'STOP', 0.5, '#b8402f'); g.add(stopL); stopL.visible = false;
    labAt(C, g, '5′', XO - 0.8, 0, 0.4, 0.45); labAt(C, g, '3′', XO + (n - 1) * SPC + 0.8, 0, 0.4, 0.45);
    var hasShift = passes.length > 1;
    function cx(b) { return XO + b * SPC; }
    function tick(t) {
      var gt = wrap(t, PER), fo = 1 - ease(sm(PER - 1.0, PER - 0.3, gt)), fi = ease(sm(0.0, 0.5, gt)), vis = fo * fi, p, kk, tk, x, rowY, idx = 0, stopped = false, curX = null, boxA = 0, boxCol = FOREST;
      for (i = 0; i < n; i++) { bs.set(i, cx(i), 0, 0, 0.23 * Math.max(vis, 0.0001), BASEC[seq.charAt(i)]); if (i > 0) bc.set(i, cx(i - 1), 0, 0, cx(i), 0, 0, 0.05 * Math.max(vis, 0.0001), 0xb8c4be); else bc.set(0, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff); ls[i].material.opacity = vis; }
      bs.done(); bc.done();
      for (i = 0; i < 3; i++) an.set(i, 0, 0, 0, 0.0001, 0xffffff); sc.set(0, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
      aaf.set(0, 0, 0, 0, 0.0001, 0xffffff); stopL.visible = false;
      var curP = -1;
      for (p = 0; p < passes.length; p++) {
        var P = passes[p], tp = gt - 0.6 - P.t0, rowY = -2.2 - 1.1 * p, prevX = null, prevS = 0;
        for (kk = 0; kk < P.cods.length; kk++) {
          var tkk = tp - kk * ST, bx = cx(P.cods[kk] + 1), aa = P.aas[kk], col = aaColor(aa), vv = vis;
          // reading box position: moves to this codon during the first part of the step
          if (tkk >= -0.05 && tkk < ST + 0.0 || (kk === P.cods.length - 1 && tkk >= -0.05 && tkk < ST + 1.0)) { curP = p; var fromX = kk === 0 ? bx : cx(P.cods[kk - 1] + 1); curX = lerp(fromX, bx, ease(clamp(tkk / 0.45, 0, 1))); boxA = 1; if (aa === '*' && tkk > 0.5) boxCol = RED; }
          // anticodon pairing and amino acid release
          var an1 = ease(sm(0.4, 0.7, tkk)) * (1 - ease(sm(0.95, 1.25, tkk))), moveD = ease(sm(0.95, 1.3, tkk)), bead = tkk > 0.55 ? 1 : 0;
          if (tkk > 0.4 && tkk < 1.3 && aa !== '*') {
            for (i = 0; i < 3; i++) an.set(i, bx + (i - 1) * SPC, -0.62, 0.1, 0.17 * Math.max(an1 * vv, 0.0001), BASEC[COMP[seq.charAt(P.cods[kk] + i)]]);
            sc.set(0, bx, -0.8, 0.1, bx, -1.5, 0.1, 0.06 * Math.max(an1 * vv, 0.0001), 0xd6877a);
          }
          if (aa === '*' && tkk > 0.4 && tkk < 1.3) { stopped = true; }
          var ay = lerp(-1.65, rowY, moveD);
          if (tkk > 0.55) {
            var sca = ease(sm(0.55, 0.8, tkk)) * vv;
            if (aa === '*') { aab.set(idx, bx, rowY, 0.1, 0.26 * Math.max(sca, 0.0001), RED); stopL.visible = sca > 0.3; stopL.position.set(bx, rowY - 0.65, 0.4); stopL.material.opacity = sca; }
            else aab.set(idx, bx, ay, 0.1, 0.24 * Math.max(sca, 0.0001), col);
            if (prevX !== null && aa !== '*') aac.set(idx, prevX, rowY, 0.1, bx, ay, 0.1, 0.06 * Math.max(Math.min(sca, prevS), 0.0001) * moveD, 0x9a8aa8); else aac.set(idx, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
          } else { aab.set(idx, 0, 0, 0, 0.0001, 0xffffff); aac.set(idx, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff); }
          prevX = bx; prevS = tkk > 0.55 ? ease(sm(0.55, 0.8, tkk)) * vv : 0; idx++;
        }
      }
      an.done(); sc.done(); aab.done(); aac.done(); aaf.done();
      if (curX === null) { var p0 = passes[0]; curX = cx(p0.cods[0] + 1); boxA = ease(sm(0.2, 0.6, gt)) * fo; }
      box.position.set(curX, 0, 0); box.scale.setScalar(Math.max(boxA * vis, 0.001) + 0.0); bmat.color.setHex(boxCol); be.material.color.setHex(boxCol);
      if (hasShift) { box.position.y = 0; }
    }
    tick(0);
    return { obj: g, r: 4.9 + (passes.length - 1) * 0.5, tick: tick, noSpin: true, fit: 2.4 };
  };

  /* ================================================================ 7e. splicing (two transesterifications: lariat, exon joining) */
  M7.splicing = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, N = 44, PER = 10, E1 = 12, I1 = 32, BP = 28;
    var P0 = [], P1 = [], P2 = [], R = 1.35, cx1 = 0.3, cy1 = -0.1;
    for (i = 0; i < N; i++) P0.push([-6 + 12 * i / 43, 0.3 * Math.sin(i * 0.45), 0.25 * Math.cos(i * 0.37)]);
    for (i = 0; i < N; i++) {
      if (i < E1) P1.push([-6.2 + i * 0.32, 0.95 + 0.1 * Math.sin(i * 0.7), 0.2 * Math.cos(i * 0.5)]);
      else if (i <= BP) { var th = (100 + (i - E1) / 17 * 360) * Math.PI / 180; P1.push([cx1 + R * Math.cos(th), cy1 + R * Math.sin(th), 0.2 * Math.sin(i)]); }
      else if (i < I1) { var f = (i - BP) / 4, a = P1[BP]; P1.push([lerp(a[0], 2.5, f), lerp(a[1], 0.85, f), 0.1]); }
      else P1.push([2.5 + (i - I1) * 0.32, 0.85 + 0.1 * Math.sin(i * 0.6), 0.15 * Math.cos(i * 0.5)]);
    }
    for (i = 0; i < N; i++) {
      if (i < E1) P2.push([-6 + i * 0.5, 0.3 * Math.sin(i * 0.45), 0.2 * Math.cos(i * 0.4)]);
      else if (i >= I1) P2.push([0.0 + (i - I1) * 0.5, 0.3 * Math.sin(i * 0.45), 0.2 * Math.cos(i * 0.4)]);
      else if (i <= BP) { var th2 = (100 + (i - E1) / 17 * 360) * Math.PI / 180; P2.push([0.0 + 1.1 * Math.cos(th2), -2.9 + 1.1 * Math.sin(th2), 0.2 * Math.sin(i)]); }
      else { var f2 = (i - BP) / 4, a2 = P2[BP]; P2.push([lerp(a2[0], 2.2, f2), lerp(a2[1], -3.7, f2), 0.1]); }
    }
    var bs = C.spheres(N, C.phong({ color: 0xffffff, shininess: 70 }), [12, 8]), bd = C.cyls(N + 2, C.phong({ color: 0xffffff, shininess: 30 }), 5); g.add(bs); g.add(bd);
    var fl = halo(C, g, geo, 0xffe9a8, 0.35);
    var lE1 = lab(C, 'Exon 1', 0.5), lI = lab(C, 'Intron', 0.5), lE2 = lab(C, 'Exon 2', 0.5), lA = lab(C, 'A', 0.5, '#8a6b00'); g.add(lE1); g.add(lI); g.add(lE2); g.add(lA);
    var X = [], Y = [], Z = [], ccol = [];
    for (i = 0; i < N; i++) ccol[i] = i < E1 ? FOREST : i < I1 ? (i === BP ? GOLD : 0xa99cbc) : KELLY;
    function tick(t) {
      var u = wrap(t, PER) / PER, w1 = ease(sm(0.12, 0.38, u)), w2 = ease(sm(0.5, 0.76, u)), vis = ease(sm(0.0, 0.06, u)) * (1 - ease(sm(0.88, 0.95, u))), q;
      if (u > 0.95) vis = ease(sm(0.95, 1.0, u)) * 0 + 0; // hidden gap before restart
      vis = u < 0.06 ? ease(u / 0.06) : u < 0.88 ? 1 : 1 - ease(sm(0.88, 0.95, u));
      var cE1 = [0, 0, 0], cI = [0, 0, 0], cE2 = [0, 0, 0];
      for (i = 0; i < N; i++) {
        X[i] = lerp(lerp(P0[i][0], P1[i][0], w1), P2[i][0], w2); Y[i] = lerp(lerp(P0[i][1], P1[i][1], w1), P2[i][1], w2); Z[i] = lerp(lerp(P0[i][2], P1[i][2], w1), P2[i][2], w2);
        bs.set(i, X[i], Y[i], Z[i], (i === BP ? 0.27 : 0.19) * Math.max(vis, 0.0001), ccol[i]);
        var tgt = i < E1 ? cE1 : i < I1 ? cI : cE2, cnt = i < E1 ? E1 : i < I1 ? I1 - E1 : N - I1; tgt[0] += X[i] / cnt; tgt[1] += Y[i] / cnt; tgt[2] += Z[i] / cnt;
      }
      bs.done();
      for (i = 1; i < N; i++) {
        var bsz = vis;
        if (i === E1) bsz *= 1 - ease(sm(0.14, 0.26, u)); if (i === I1) bsz *= 1 - ease(sm(0.52, 0.64, u));
        bd.set(i - 1, X[i - 1], Y[i - 1], Z[i - 1], X[i], Y[i], Z[i], 0.06 * Math.max(bsz, 0.0001), i < E1 ? FOREST : i < I1 ? 0xa99cbc : KELLY);
      }
      bd.set(N - 1, X[BP], Y[BP], Z[BP], X[E1], Y[E1], Z[E1], 0.075 * Math.max(w1 * (1 - w2 * 0) * vis, 0.0001), GOLD);
      bd.set(N, X[E1 - 1], Y[E1 - 1], Z[E1 - 1], X[I1], Y[I1], Z[I1], 0.075 * Math.max(w2 * vis, 0.0001), 0x2f9e6e);
      bd.done();
      lE1.position.set(cE1[0], cE1[1] + 0.9, 0.5); lE2.position.set(cE2[0] + 0.5 * (1 - w2), cE2[1] + 0.9, 0.5); lI.position.set(cI[0] + (w1 < 0.5 ? 0 : 0), cI[1] + (w2 > 0.5 ? 1.7 : 2.0 - 0.0), 0.5);
      lA.position.set(X[BP] + 0.5, Y[BP] + 0.5, 0.6);
      lE1.material.opacity = lE2.material.opacity = lI.material.opacity = lA.material.opacity = vis;
      var f1 = bump(u, 0.1, 0.16, 0.2, 0.3), f2 = bump(u, 0.48, 0.54, 0.58, 0.68);
      fl.visible = (f1 + f2) > 0.02;
      if (fl.visible) { var fp = f1 > f2 ? [X[E1], Y[E1], Z[E1]] : [X[I1], Y[I1], Z[I1]]; fl.position.set(fp[0], fp[1], fp[2]); fl.scale.setScalar(0.6 + 0.5 * Math.max(f1, f2)); fl.material.opacity = 0.4 * Math.max(f1, f2); }
    }
    tick(0);
    return { obj: g, r: 6.8, tick: tick, noSpin: true, fit: 2.25 };
  };

  /* ================================================================ 7f. Holliday junction and branch migration */
  M7.holliday = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, k, PER = 10, XL = 5.8, DC = 0.2, KK = TAU / 2.56, RAD = 0.5, AY = 1.25;
    var stages = (m.stages || []).join(' ') + ' ' + (m.resolve || []).join(' '), doRes = /resol/i.test(stages) || (m.resolve && m.resolve.length), splice = /splice/i.test('' + (m.resolve && m.resolve[0] ? m.resolve[0] : '') + (m.product || ''));
    var CA2 = FOREST, CA1 = 0x6cc29c, CB2 = BLUE, CB1 = 0x9cc3dc, cols = [CA2, CA1, CB2, CB1];
    var NS = Math.floor(2 * XL / DC) + 2, st = [], rg = C.cyls(2 * NS, C.phong({ color: 0xaab8b2, shininess: 20 }), 4);
    for (i = 0; i < 4; i++) { var mm = C.cyls(NS, C.phong({ color: 0xffffff, shininess: 50 }), 5); g.add(mm); st.push(mm); }
    g.add(rg);
    var jb = shell(C, g, geo, doRes ? 0xe58a2f : 0xe58a2f, 0.4); jb.scale.setScalar(0.7);
    var jl = lab(C, doRes ? 'RuvC' : 'RuvA', 0.5); g.add(jl);
    var fl = halo(C, g, geo, 0xffe9a8, 0.4);
    var Y = [0, 0, 0, 0], PH = [0, Math.PI, 0, Math.PI];   // strands: A2, A1, B2, B1
    var P1 = [0, 0, 0], P2 = [0, 0, 0];
    function axis(s, x, xj, lam, kap, sep) { // axis height of strand s at x
      var sg = ease((x - (xj - 0.8)) / 1.6), top = sep, bot = -sep;
      if (s === 0) return lerp(top, bot, sg * kap);          // A2 (crosses only for splice product)
      if (s === 1) return lerp(top, bot, sg * lam);         // A1 crosses top to bottom
      if (s === 2) return lerp(bot, top, sg * kap);         // B2
      return lerp(bot, top, sg * lam);                      // B1 crosses bottom to top
    }
    var ord = [0, 1, 2, 3];
    function tick(t) {
      var u = wrap(t, PER) / PER, xj, lam = 1, kap = 0, sep = AY, dl = 0, cs, n, jj, sIdx, x, ys = [0, 0, 0, 0];
      if (doRes) {
        xj = -1.6 + 3.2 * ease(sm(0.0, 0.42, u)) - 3.2 * ease(sm(0.88, 0.97, u));
        var rs = ease(sm(0.5, 0.64, u)) - ease(sm(0.88, 0.97, u));
        if (splice) { kap = rs; } else { lam = 1 - rs; sep = AY + 0.35 * rs; }
      } else xj = 2.2 * Math.sin(TAU * u);
      cs = grid(-XL, XL, 0, DC, true, true); n = cs.length;
      var nr = 0, c, pe, pr = [0, 0, 0], q;
      for (sIdx = 0; sIdx < 4; sIdx++) {
        var prev = null, cn = 0;
        for (jj = 0; jj < n; jj++) {
          x = cs[jj]; var ay = axis(sIdx, x, xj, lam, kap, sep), ph = KK * x + PH[sIdx], px = x, py = ay + RAD * Math.sin(ph), pz = RAD * Math.cos(ph);
          if (prev) st[sIdx].set(cn++, prev[0], prev[1], prev[2], px, py, pz, 0.07, cols[sIdx]);
          prev = [px, py, pz];
        }
        for (; cn < st[sIdx].count; cn++) st[sIdx].set(cn, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff); st[sIdx].done();
      }
      // rungs: pair the two strands on the upper axis and the two on the lower axis (not inside the crossing zone)
      for (jj = 0; jj < n; jj++) {
        x = cs[jj]; for (q = 0; q < 4; q++) ys[q] = axis(q, x, xj, lam, kap, sep);
        var idx = [0, 1, 2, 3].sort(function (a, b) { return ys[b] - ys[a]; });
        for (q = 0; q < 2; q++) {
          var a = idx[2 * q], b = idx[2 * q + 1];
          if (Math.abs(ys[a] - ys[b]) < 0.35 && nr < rg.count) { var pa = KK * x + PH[a], pb = KK * x + PH[b]; rg.set(nr++, x, ys[a] + RAD * Math.sin(pa), RAD * Math.cos(pa), x, ys[b] + RAD * Math.sin(pb), RAD * Math.cos(pb), 0.03, 0xaab8b2); }
        }
      }
      for (; nr < rg.count; nr++) rg.set(nr, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff); rg.done();
      var jv = doRes ? bump(u, 0.4, 0.5, 0.68, 0.78) : 1;
      jb.visible = jv > 0.02; jb.position.set(xj, 0, 0.2); jb.scale.setScalar(0.62 * jv + 0.001); jl.visible = jv > 0.1; jl.position.set(xj, 1.0, 0.8); jl.material.opacity = jv;
      var ff = doRes ? bump(u, 0.46, 0.5, 0.52, 0.62) : 0; fl.visible = ff > 0.02; if (fl.visible) { fl.position.set(xj, 0, 0.3); fl.scale.setScalar(0.8 + ff * 0.8); fl.material.opacity = 0.4 * ff; }
    }
    tick(0);
    return { obj: g, r: 6.2, tick: tick, noSpin: true, fit: 2.45 };
  };

  /* ================================================================ 7g. telomerase repeat addition (DNA flows through the enzyme) */
  M7.telomerase = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, q, PER = 9, SPT = 0.5, XT = -1.8, YD = 0.6, YR = -0.6;
    var DN = ['T', 'T', 'A', 'G', 'G', 'G'], TPL = ['C', 'C', 'C', 'A', 'A', 'U', 'C', 'C', 'C'];
    var en = shell(C, g, geo, VIOLET, 0.28); en.scale.set(3.4, 2.0, 1.5); en.position.set(0.2, 0.0, -0.3);
    labAt(C, g, 'TERT', 0.2, 2.3, 0.4, 0.5); var lT = lab(C, '3′', 0.5, '#b8641c'); g.add(lT); labAt(C, g, '5′', -6.3, 1.0, 0.4, 0.45); labAt(C, g, 'RNA template', 0.2, -2.35, 0.4, 0.45);
    var rb = C.spheres(9, C.phong({ color: 0xffffff, shininess: 70 }), [10, 8]), rc = C.cyls(8, C.phong({ color: 0xe9a15a, shininess: 30 }), 5); g.add(rb); g.add(rc);
    var NB = 30, db = C.spheres(NB, C.phong({ color: 0xffffff, shininess: 70 }), [10, 8]), dc = C.cyls(NB, C.phong({ color: 0xb8c4be, shininess: 30 }), 5), pr = C.cyls(9, C.phong({ color: 0xaab8b2, shininess: 20 }), 4); g.add(db); g.add(dc); g.add(pr);
    for (i = 0; i < 9; i++) rb.set(i, XT + i * SPT, YR, 0, 0.19, BASEC[TPL[i]]);
    for (i = 0; i < 8; i++) rc.set(i, XT + i * SPT, YR, 0, XT + (i + 1) * SPT, YR, 0, 0.05, 0xe9a15a);
    rb.done(); rc.done();
    var nt = []; for (q = 0; q < 6; q++) nt.push(tok(C, g, geo, q === 0 ? 'dNTP' : null, BASEC[DN[q]], 0.17, 0.4));
    var tq = []; for (q = 0; q < 6; q++) tq[q] = 0.12 + 0.105 * q;
    var Rr = [-16, 12];
    function col(r) { return BASEC[DN[((r % 6) + 6) % 6]]; }
    function tick(t) {
      var u = wrap(t, PER) / PER, sg = ease(sm(0.74, 0.94, u)), idx = 0, r, x, sc, xs = [], ss = [], lastX = 0;
      for (r = -16; r <= 11; r++) {
        x = XT + (r - 2 - 6 * sg - 1) * SPT; sc = clamp((x + 6.0) / 1.0, 0, 1);
        if (r >= 6) { sc *= ease((u - tq[r - 6]) / 0.05); if (u > 0.94) sc *= 1; }
        xs[idx] = x; ss[idx] = sc; db.set(idx, x, YD, 0, 0.19 * Math.max(sc, 0.0001), col(r));
        if (idx > 0) dc.set(idx, xs[idx - 1], YD, 0, x, YD, 0, 0.05 * Math.max(Math.min(sc, ss[idx - 1]), 0.0001), 0xb8c4be); else dc.set(0, 0, 0, 0, 0, 0, 0, 0.0001, 0xffffff);
        if (sc > 0.05 && x > lastX) lastX = x; idx++;
      }
      db.done(); dc.done();
      for (i = 0; i < 9; i++) {
        var s = i + 1, f;
        if (s <= 3) f = (1 - ease(sm(0.74, 0.8, u))) + ease(sm(0.93, 0.98, u)); else f = clamp(ease((u - tq[s - 4]) / 0.05), 0, 1) * (1 - ease(sm(0.74, 0.8, u)));
        pr.set(i, XT + i * SPT, YR + 0.2, 0, XT + i * SPT, YD - 0.2, 0, 0.03 * Math.max(Math.min(f, 1), 0.0001), 0xaab8b2);
      }
      pr.done();
      for (q = 0; q < 6; q++) { var f2 = (u - (tq[q] - 0.1)) / 0.1, e2 = ease(clamp(f2, 0, 1)), sx = XT + (3 + q) * SPT; nt[q].place(lerp(3.6, sx, e2), lerp(2.9, YD, e2), 0.8, 1 - 0.4 * e2, f2 > 0 && f2 < 1 ? Math.min(1, f2 * 5) : 0); }
      lT.position.set(lastX + 0.45, YD + 0.5, 0.6);
    }
    tick(0);
    return { obj: g, r: 6.0, tick: tick, noSpin: true, fit: 2.3 };
  };

  /* ================================================================ 7h. operon switch (lac) */
  M7.operon = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, q, PER = 12, KK = TAU / 2.56, RAD = 0.42, DC = 0.2;
    var lac = m.lactose !== false && m.lactose !== 'false' && m.lactose !== 0, glu = !!m.glucose, capTxt = '' + (m.cap || ''), capOn = lac && !glu && !/inactive/i.test(capTxt) || (m.cap === true), induced = lac;
    if (glu) capOn = false;
    var XL = 6.4, ts = C.cyls(80, C.phong({ color: 0xffffff, shininess: 50 }), 5), ns = C.cyls(80, C.phong({ color: 0xffffff, shininess: 50 }), 5), rg = C.cyls(80, C.phong({ color: 0xaab8b2, shininess: 20 }), 4); g.add(ts); g.add(ns); g.add(rg);
    var cs = grid(-XL, XL, 0, DC, true, true), n = cs.length, P1 = [0, 0, 0], P2 = [0, 0, 0], k = 0;
    function strand(mesh, ph, col) { var prev = null, nn = 0, jj, x; for (jj = 0; jj < n; jj++) { x = cs[jj]; var p = [x, RAD * Math.sin(KK * x + ph), RAD * Math.cos(KK * x + ph)]; if (prev) mesh.set(nn++, prev[0], prev[1], prev[2], p[0], p[1], p[2], 0.065, col); prev = p; } for (; nn < mesh.count; nn++) mesh.set(nn, 0, 0, 0, 0, 0, 0, 0.00001, 0xffffff); mesh.done(); }
    strand(ts, 0, BLUE); strand(ns, Math.PI, FOREST);
    for (i = 0; i < n; i++) { var x = cs[i]; rg.set(i, x, RAD * Math.sin(KK * x), RAD * Math.cos(KK * x), x, RAD * Math.sin(KK * x + Math.PI), RAD * Math.cos(KK * x + Math.PI), 0.028, 0xaab8b2); } rg.done();
    var GEN = [['P', -5.2, -4.0, GOLD, 0.55], ['O', -3.8, -2.6, RED, 0.55], ['lacZ', -2.2, 0.6, KELLY, 0.45], ['lacY', 0.8, 2.6, BLUE, 0.45], ['lacA', 2.8, 4.4, 0xe3a53a, 0.45]];
    for (i = 0; i < GEN.length; i++) {
      var G = GEN[i], bw = G[2] - G[1], bx = new T.Mesh(C.g(new T.BoxGeometry(bw, G[4], 0.5)), C.phong({ color: G[3], transparent: true, opacity: 0.55, shininess: 40 })); bx.position.set((G[1] + G[2]) / 2, -0.95, -0.2); g.add(bx);
      labAt(C, g, G[0] === 'P' ? 'Promoter' : G[0] === 'O' ? 'Operator' : G[0], (G[1] + G[2]) / 2, -1.55, 0.3, 0.42);
    }
    var XO = -3.2, XP = -4.7;
    var rep = new T.Group(), rm = C.phong({ color: 0xd6877a, shininess: 60, transparent: true, opacity: 1 }), rs = [];
    for (i = 0; i < 4; i++) { var s = new T.Mesh(geo, rm); s.scale.setScalar(0.34); s.position.set((i % 2 ? 0.34 : -0.34), 0.0 + (i < 2 ? 0.3 : -0.3), (i < 2 ? 0.0 : 0.15)); rep.add(s); rs.push(s); }
    g.add(rep); var rl = lab(C, 'Repressor', 0.46); g.add(rl);
    var rn = shell(C, g, geo, KELLY, 0.42); rn.scale.set(0.95, 0.85, 0.85); var rnl = lab(C, 'RNAP', 0.46); g.add(rnl);
    var ind = []; for (i = 0; i < 3; i++) ind.push(tok(C, g, geo, i === 0 ? 'Inducer' : null, GOLD, 0.15, 0.42));
    var cap = null; if (capOn) { cap = new T.Group(); for (i = 0; i < 2; i++) { var cp = new T.Mesh(geo, C.phong({ color: VIOLET, shininess: 60, transparent: true, opacity: 0.9 })); cp.scale.setScalar(0.3); cp.position.set(i ? 0.28 : -0.28, 0, 0); cap.add(cp); } cap.position.set(-6.3, 0.95, 0); g.add(cap); labAt(C, g, 'cAMP-CAP', -6.3, 1.65, 0.4, 0.42); }
    var NM = 14, mbs = C.spheres(NM, C.phong({ color: 0xffffff, shininess: 70 }), [8, 6]), mcs = C.cyls(NM, C.phong({ color: 0xe9a15a, shininess: 30 }), 5); g.add(mbs); g.add(mcs);
    var ml = lab(C, 'mRNA', 0.42); g.add(ml);
    var xEnd = glu ? -0.8 : 4.9, maxNb = glu ? 4 : (capOn ? 14 : 10), speedFade = 1;
    function tick(t) {
      var u = wrap(t, PER) / PER, rv = 1, rpos, xr, ra = ease(clamp(u / 0.06, 0, 1)) * (1 - ease(sm(0.86, 0.95, u)));
      var rel = induced ? ease(sm(0.36, 0.5, u)) : 0, back = induced ? ease(sm(0.93, 1.0, u)) : 1;
      var bind = induced ? ease(sm(0.28, 0.34, u)) : 0;
      // repressor
      var rx = XO + 0.0 + 1.6 * rel, ry = 1.0 + 2.6 * rel, rsz = 1 - (induced ? (rel * (1 - back)) : 0);
      if (induced && u > 0.9) { rx = XO; ry = 1.0; rsz = back; }
      rep.position.set(rx, ry, 0.2); rep.scale.setScalar(Math.max(rsz, 0.001)); rep.rotation.y = 0.6 * rel; rep.visible = rsz > 0.02; rm.color.setHex(mix(0xd6877a, 0x8ca6d6, bind * (u > 0.9 ? 1 - back : 1)));
      rl.position.set(XO - 0.2, 2.1 + 2.6 * rel, 0.6); rl.visible = rsz > 0.3; rl.material.opacity = Math.max(0, rsz);
      // polymerase
      var go = ease(sm(0.45, 0.86, u)), blocked = !induced || u < 0.45;
      xr = blocked ? XP + 0.14 * Math.sin(TAU * 4 * u) * (induced ? 1 : 1) : lerp(XP, xEnd, go);
      if (blocked && induced && u > 0.4) xr = XP + 0.14 * Math.sin(TAU * 4 * u) * (1 - sm(0.4, 0.45, u));
      rn.position.set(xr, 0.12, 0); rn.visible = ra > 0.02; rn.material.opacity = 0.42 * ra; rnl.position.set(xr, 1.5, 0.6); rnl.visible = ra > 0.3; rnl.material.opacity = ra;
      // inducer tokens fly to the repressor and bind
      for (i = 0; i < 3; i++) {
        if (!induced) { ind[i].place(0, 0, 0, 0, 0); continue; }
        var f = (u - (0.14 + 0.03 * i)) / 0.14, e = ease(clamp(f, 0, 1)), ang = i * 2.1 + 0.5, tx = XO + 0.55 * Math.cos(ang) + 1.6 * rel, ty = 1.0 + 0.5 * Math.sin(ang) + 2.6 * rel;
        ind[i].place(lerp(XO + 3.8, tx, e), lerp(3.6, ty, e), 0.5, 1, (f > 0 ? Math.min(1, f * 5) : 0) * (1 - ease(sm(0.5, 0.58, u))));
      }
      if (cap) { cap.rotation.y = 0.4 * Math.sin(TAU * u); }
      // mRNA
      var travelled = xr - XP, nb = blocked ? 0 : clamp(travelled / 0.6, 0, maxNb), vis = ra;
      for (i = 0; i < NM; i++) {
        var sc = clamp(nb - i, 0, 1) * vis, bx = xr - 0.6 - 0.34 * i, by = 1.95 + 0.18 * Math.sin(i * 0.9 + 1);
        mbs.set(i, bx, by, 0.1, 0.13 * Math.max(sc, 0.0001), mix(0xe58a2f, 0xf2c27a, i / NM));
        if (i > 0) { var px = xr - 0.6 - 0.34 * (i - 1), py = 1.95 + 0.18 * Math.sin((i - 1) * 0.9 + 1); mcs.set(i, px, py, 0.1, bx, by, 0.1, 0.045 * Math.max(Math.min(sc, clamp(nb - (i - 1), 0, 1) * vis), 0.0001), 0xe9a15a); } else mcs.set(0, xr, 0.55, 0.1, bx, by, 0.1, 0.045 * Math.max(sc, 0.0001), 0xe9a15a);
      }
      mbs.done(); mcs.done(); ml.visible = nb > 2; ml.position.set(xr - 0.6 - 0.34 * Math.min(nb, NM - 1), 2.55, 0.5); ml.material.opacity = vis;
    }
    tick(0);
    return { obj: g, r: 6.4, tick: tick, noSpin: true, fit: 2.75 };
  };

  /* ================================================================ 7i. chromatin (condensation, remodelling) */
  M7.chromatin = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, N = 8, PER = 9, act = m.action || (m.mode2 === 'remodel' ? 'remodel' : 'condense');
    if (/remodel/.test('' + (m.ops || '') + (m.action || '') + (m.chromatin_mode || ''))) act = 'remodel';
    var nuc = [], cg = C.g(new T.CylinderGeometry(0.62, 0.62, 0.55, 20)), tg = C.g(new T.TorusGeometry(0.78, 0.075, 6, 28));
    var cm = C.phong({ color: 0xb9a0d8, shininess: 60 }), dm = C.phong({ color: BLUE, shininess: 50 });
    for (i = 0; i < N; i++) {
      var ng = new T.Group(), c = new T.Mesh(cg, cm); c.rotation.x = Math.PI / 2; ng.add(c);
      var t1 = new T.Mesh(tg, dm), t2 = new T.Mesh(tg, dm); t1.position.z = 0.14; t2.position.z = -0.14; t1.rotation.z = 0.5; t2.rotation.z = -0.4; t1.scale.set(1, 1, 1); ng.add(t1); ng.add(t2);
      g.add(ng); nuc.push(ng);
    }
    var lk = C.cyls(N - 1, C.phong({ color: BLUE, shininess: 40 }), 5); g.add(lk);
    var OP = [], CP = [];
    for (i = 0; i < N; i++) { OP.push([-5.6 + i * 1.6, ((i % 2) ? 0.35 : -0.35), 0]); CP.push([-2.6 + i * 0.74, ((i % 2) ? 0.5 : -0.5), 0]); }
    var site = new T.Mesh(C.g(new T.BoxGeometry(1.0, 0.35, 0.45)), C.phong({ color: GOLD, shininess: 60, transparent: true, opacity: 0.0 })); site.position.set(OP[5][0] - 0.9, -0.05, 0); site.visible = false; g.add(site);
    var rem = shell(C, g, geo, 0xe58a2f, 0.5); rem.visible = false; var rl = lab(C, 'Remodeler', 0.5); g.add(rl); rl.visible = false;
    var tbp = tok(C, g, geo, 'TBP', 0x6c8fd0, 0.34, 0.5), sl = lab(C, 'Promoter', 0.45); g.add(sl); sl.visible = false;
    var ejL = 6, slL = 2;
    function tick(t) {
      var u = wrap(t, PER) / PER, w = 0, x, y, z, rx, ry, q;
      if (act === 'condense') w = ease(sm(0.14, 0.5, u)) * (1 - ease(sm(0.62, 0.9, u)));
      for (i = 0; i < N; i++) {
        x = lerp(OP[i][0], CP[i][0], w); y = lerp(OP[i][1], CP[i][1], w); z = 0; var sc = 1, ry2 = w * 1.05;
        if (act === 'remodel') {
          var sd = ease(sm(0.3, 0.5, u)) * (1 - ease(sm(0.9, 0.98, u)));
          if (i === slL) x += 1.1 * sd;
          if (i === ejL) { var ej = ease(sm(0.55, 0.76, u)); var back = ease(sm(0.92, 1.0, u)); x += 0.0; y += 2.8 * ej * (1 - back) * 0 + 2.6 * ej; z = 1.2 * ej; sc = (1 - ej) * 1 + back * ej * 0; if (u > 0.9) { sc = back; x = OP[i][0]; y = OP[i][1]; z = 0; } }
        }
        nuc[i].position.set(x + 0.04 * Math.sin(TAU * (u * 2 + i * 0.3)), y + 0.04 * Math.cos(TAU * (u * 2 + i * 0.5)), z); nuc[i].rotation.y = ry2 + 0.12 * (1 - w) * Math.sin(TAU * u + i); nuc[i].scale.setScalar(Math.max(sc, 0.001)); nuc[i].visible = sc > 0.02;
      }
      for (i = 0; i < N - 1; i++) {
        var a = nuc[i].position, b = nuc[i + 1].position, ls = 1 - ease(sm(0.5, 1, w)), ax = a.x, bx = b.x, by = b.y;
        if (act === 'remodel') { if (i + 1 === ejL) { bx = OP[ejL][0]; by = OP[ejL][1]; } if (i === ejL) { ax = OP[ejL][0]; } }
        lk.set(i, i === ejL ? OP[ejL][0] : ax, i === ejL ? OP[ejL][1] : a.y, 0, bx, by, 0, 0.06 * Math.max(ls, 0.0001), BLUE);
      }
      lk.done();
      if (act === 'remodel') {
        var rA = bump(u, 0.1, 0.18, 0.48, 0.56), rB = bump(u, 0.52, 0.58, 0.72, 0.78), rv = Math.max(rA, rB);
        rem.visible = rv > 0.02; var rx2 = rA > rB ? nuc[slL].position.x : OP[ejL][0], ry3 = rA > rB ? 1.25 : 1.25 + 0.0;
        rem.position.set(rx2, ry3, 0.2); rem.scale.set(0.9 * rv + 0.001, 0.55 * rv + 0.001, 0.7 * rv + 0.001); rl.visible = rv > 0.2; rl.position.set(rx2, ry3 + 1.0, 0.6); rl.material.opacity = rv;
        var so = ease(sm(0.66, 0.78, u)) * (1 - ease(sm(0.9, 0.97, u))); site.visible = so > 0.02; site.material.opacity = 0.9 * so; site.position.set(OP[ejL][0], -0.05, 0); sl.visible = so > 0.3; sl.position.set(OP[ejL][0], -1.1, 0.5); sl.material.opacity = so;
        var f = (u - 0.76) / 0.12; tbp.place(lerp(OP[ejL][0] + 2.4, OP[ejL][0], ease(clamp(f, 0, 1))), lerp(2.8, 0.55, ease(clamp(f, 0, 1))), 0.5, 1, (f > 0 ? Math.min(1, f * 4) : 0) * (1 - ease(sm(0.92, 0.98, u))));
      } else { tbp.place(0, 0, 0, 0, 0); }
    }
    tick(0);
    return { obj: g, r: 6.2, tick: tick, noSpin: true, fit: 2.4 };
  };

  /* ================================================================ 8a. light harvesting: antenna chlorophylls pass an excitation to the reaction centre */
  M8.light_harvest = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, k, PER = 10, rnd = U.rng(5), cs = (m.variant === 'charge_separation' || m.mode2 === 'charge_separation');
    var NA = cs ? 6 : clamp(Math.round(m.antenna || 18), 6, 30), RR = [1.75, 3.15, 4.5], pig = [];
    var n1 = 6, n2 = Math.min(12, Math.max(0, NA - 6)), n3 = Math.max(0, NA - 18);
    for (i = 0; i < n1; i++) pig.push({ r: RR[0], a: TAU * i / n1 + 0.2, ring: 0 });
    for (i = 0; i < n2; i++) pig.push({ r: RR[1], a: TAU * i / n2 + 0.45, ring: 1 });
    for (i = 0; i < n3; i++) pig.push({ r: RR[2], a: TAU * i / n3 + 0.1, ring: 2 });
    var NP = pig.length;
    for (i = 0; i < NP; i++) { pig[i].x = Math.cos(pig[i].a) * pig[i].r; pig[i].y = Math.sin(pig[i].a) * pig[i].r * 0.92; pig[i].rx = (rnd() - 0.5) * 0.5; pig[i].ry = (rnd() - 0.5) * 0.5; pig[i].rz = rnd() * TAU; }
    var tg = C.g(new T.TorusGeometry(0.34, 0.085, 8, 18)), inst = new T.InstancedMesh(tg, C.phong({ color: 0xffffff, shininess: 70, spec: 0x555555 }), NP + 2);
    inst.frustumCulled = false; inst.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(inst);
    var O = new T.Object3D(), col = new T.Color();
    var mg = C.spheres(NP + 2, C.basic({ color: 0xffffff }), [8, 6]); g.add(mg);
    var gl = C.spheres(NP + 2, C.basic({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }), [10, 8]); g.add(gl);
    // membrane patch behind
    var disc = new T.Mesh(C.g(new T.CylinderGeometry(RR[NP > 18 ? 2 : 1] + 1.2, RR[NP > 18 ? 2 : 1] + 1.2, 0.2, 40)), C.phong({ color: 0xcfe6dc, transparent: true, opacity: 0.35, depthWrite: false, shininess: 20 })); disc.rotation.x = Math.PI / 2; disc.position.z = -0.45; g.add(disc);
    // path of the excitation: outermost pigment, hops inward
    function near(ring, ang) { var b = -1, bd = 1e9, d; for (var q = 0; q < NP; q++) if (pig[q].ring === ring) { d = Math.abs(Math.atan2(Math.sin(pig[q].a - ang), Math.cos(pig[q].a - ang))); if (d < bd) { bd = d; b = q; } } return b; }
    var topRing = NP > 18 ? 2 : (NP > 6 ? 1 : 0), a0 = 2.3, path = [];
    if (cs) path = [near(0, a0), NP]; else {
      for (var rg = topRing; rg >= 0; rg--) { var an = a0 - (topRing - rg) * 0.5; if (rg === topRing) path.push(near(rg, a0 + 0.35)); path.push(near(rg, an - 0.2)); }
      var cl = []; for (i = 0; i < path.length; i++) if (cl.indexOf(path[i]) < 0 || i === 0) cl.push(path[i]); path = cl; path.push(NP);
    }
    var NH = path.length, T0 = 0.16, TH = 0.58 / Math.max(NH, 1);
    var ex = tok(C, g, geo, null, 0xfff1b0, 0.22, 0.4); ex.mat.emissive = new T.Color(0xffd24a);
    var ph = C.cyls(30, C.basic({ color: 0xffd24a, transparent: true, opacity: 0.95 }), 5), ph2 = C.cyls(30, C.basic({ color: 0xffe9a0, transparent: true, opacity: 0.25, depthWrite: false }), 5); g.add(ph); g.add(ph2);
    var acc = new T.Mesh(geo, C.phong({ color: 0x9fb0aa, shininess: 60 })); acc.scale.setScalar(0.5); acc.position.set(0, -4.2, -0.2); g.add(acc);
    labAt(C, g, cs ? 'A' : 'Acceptor', 0, -5.05, 0.4, 0.46); var lC = lab(C, 'Chl·+', 0.46); g.add(lC);
    var el = tok(C, g, geo, 'e−', 0x4f86a8, 0.2, 0.46);
    var pdx = 0.74, pdy = -0.67, ptx = pig[path[0]].x, pty = pig[path[0]].y;
    function setP(i2, x, y, sc, hex, gl2) {
      O.position.set(x, y, 0); O.rotation.set(pig[i2] ? pig[i2].rx : 0, pig[i2] ? pig[i2].ry : 0, pig[i2] ? pig[i2].rz : 0); var s1 = i2 === NP ? 1.4 : 1; O.scale.set(s1 * sc, s1 * sc, s1 * sc); O.updateMatrix(); inst.setMatrixAt(i2, O.matrix); inst.setColorAt(i2, col.setHex(hex));
    }
    function tick(t) {
      var u = wrap(t, PER) / PER, fo = 1 - ease(sm(0.92, 0.99, u)), v;
      var gv = []; for (i = 0; i <= NP; i++) gv[i] = 0;
      var cur = -1, curF = 0, curA = [0, 0];
      for (k = 0; k < NH; k++) {
        var ta = T0 + k * TH, tb = ta + TH, node = path[k]; var gg = ease(sm(ta - 0.02, ta + 0.04, u)) * (1 - ease(sm(tb + 0.02, tb + 0.14, u)));
        if (node === NP) gg = ease(sm(ta - 0.02, ta + 0.04, u)) * (1 - ease(sm(0.86, 0.97, u)));
        gv[node] = Math.max(gv[node], gg);
        if (u >= ta && u < tb && k < NH - 1) { var f = (u - ta) / TH, nxt = path[k + 1], A = node === NP ? [0, 0] : [pig[node].x, pig[node].y], B = nxt === NP ? [0, 0] : [pig[nxt].x, pig[nxt].y]; cur = 1; curF = ease(clamp((f - 0.45) / 0.55, 0, 1)); curA[0] = lerp(A[0], B[0], curF); curA[1] = lerp(A[1], B[1], curF) + 0.15 * Math.sin(Math.PI * curF); }
      }
      var chg = ease(sm(T0 + NH * TH + 0.02, T0 + NH * TH + 0.2, u)) * (1 - ease(sm(0.9, 0.96, u)));      // charge separation
      for (i = 0; i < NP; i++) {
        var base = pig[i].ring === 0 ? 0x1f8f68 : pig[i].ring === 1 ? 0x3fae80 : 0x6cc29c, hl = gv[i];
        setP(i, pig[i].x, pig[i].y, fo, mix(base, 0xfff1b0, hl * 0.7), hl);
        mg.set(i, pig[i].x, pig[i].y, 0, 0.1 * fo, mix(0xc9a227, 0xffffff, hl)); gl.set(i, pig[i].x, pig[i].y, 0.1, Math.max(0.0001, hl * 0.62 * fo), 0xffe28a);
      }
      // reaction centre: special pair (two stacked rings)
      var hc = gv[NP], pc = mix(mix(0xc9a227, 0x7a5a00, 0.2), 0xe0e0e0, chg * 0.6);
      setP(NP, 0, 0.0, 1.0 * fo, mix(0x8a9a3a, 0xfff1b0, hc * 0.8), hc); setP(NP + 1, 0.0, 0.0, 1.35 * fo, mix(0xb9a23a, 0xffe28a, hc * 0.8), hc);
      mg.set(NP, 0, 0, 0, 0.14 * fo, 0xc9a227); mg.set(NP + 1, 0, 0, 0.2, 0.0001, 0xc9a227);
      gl.set(NP, 0, 0, 0.1, Math.max(0.0001, (hc * 0.95) * fo), 0xffe28a); gl.set(NP + 1, 0, 0, 0.1, 0.0001, 0xffe28a);
      inst.instanceMatrix.needsUpdate = true; inst.instanceColor.needsUpdate = true; mg.done(); gl.done();
      // excitation token
      var exA = cur > 0 ? 1 : 0; ex.place(curA[0], curA[1], 0.45, 1, exA * fo);
      // photon ray from the upper left to the first pigment
      var tp = (u - 0.0) / 0.16, hd = clamp(tp, 0, 1) * 9.0, ln = 3.2 * Math.min(1, tp * 3 + 0.01);
      var on = tp > 0 && tp < 1.15; ph.visible = ph2.visible = on;
      if (on) { var fa = 1 - ease(sm(1.0, 1.15, tp)); ph.material.opacity = 0.95 * fa; ph2.material.opacity = 0.25 * fa; var px = pig[path[0]].x - pdx * (9.0 - hd) - 0.0, py = pig[path[0]].y - pdy * (9.0 - hd); setWave(ph, 28, px, py, 0.5, pdx, pdy, -ln, ln, 0.28, TAU / 0.9, TAU * 1.2 * u * 3, 0.06, -3.2); setWave(ph2, 28, px, py, 0.5, pdx, pdy, -ln, ln, 0.28, TAU / 0.9, TAU * 1.2 * u * 3, 0.15, -3.2); }
      // electron leaves the special pair for the acceptor
      var ef = (u - (T0 + NH * TH + 0.04)) / 0.2, ee = ease(clamp(ef, 0, 1));
      el.place(0.0, lerp(0.0, -4.2, ee), 0.6, 1, ef > 0 && ef < 1.05 ? Math.min(1, ef * 6) * (1 - ease(sm(0.98, 1.05, ef))) * fo : 0);
      acc.material.color.setHex(mix(0x9fb0aa, 0x4f86a8, ease(sm(T0 + NH * TH + 0.22, T0 + NH * TH + 0.3, u)) * (1 - ease(sm(0.9, 0.96, u)))));
      lC.visible = chg > 0.3; lC.position.set(1.6, 1.0, 0.6); lC.material.opacity = chg;
    }
    tick(0);
    return { obj: g, r: (NP > 18 ? 6.8 : 5.6) + 1.0, tick: tick, noSpin: true, fit: 2.75 };
  };

  /* ================================================================ 8b. Z scheme (energy diagram, electron lifted twice) */
  var ZE = { 'H2O': 0.0, 'P680': 0.1, 'Pheo': 3.3, 'PQ': 2.1, 'PQH2': 2.1, 'cyt b6f': 1.5, 'PC': 1.1, 'P700': 0.95, 'A0': 4.1, 'A1': 3.8, 'FeSB': 3.4, 'Fd': 3.0, 'NADP+': 2.45 };
  M8.z_scheme = function (C, m) {
    var T = C.T, g = new T.Group(), geo = sph(C), i, k, cyc = (m.variant === 'cyclic' || m.mode2 === 'cyclic' || (m.carriers && m.carriers[0] === 'P700'));
    var car = (m.carriers && m.carriers.length > 2 ? m.carriers : (cyc ? ['P700', 'A0', 'A1', 'FeSB', 'PQ', 'cyt b6f', 'PC'] : ['H2O', 'P680', 'Pheo', 'PQ', 'cyt b6f', 'PC', 'P700', 'A0', 'A1', 'Fd', 'NADP+'])).slice(0, 12);
    var NC = car.length, DX = 1.18, YS = 0.85, X0 = -(NC - 1) * DX / 2, YO = -2.0, nodes = [], path = [];
    function isRC(s) { return /^P6|^P7/.test(s); }
    for (i = 0; i < NC; i++) {
      var s = car[i], y0 = ZE[s] !== undefined ? ZE[s] : 2.0, x = X0 + i * DX;
      nodes.push({ s: s, x: x, y: y0 * YS + YO });
      var bar = new T.Mesh(C.g(new T.BoxGeometry(0.95, 0.1, 0.5)), C.phong({ color: isRC(s) ? 0xc9a227 : 0x7d928a, shininess: 50 })); bar.position.set(x, y0 * YS + YO, 0); g.add(bar);
      labAt(C, g, s, x, y0 * YS + YO + (i % 2 ? -0.55 : 0.48), 0.3, 0.5);
      path.push([x, y0 * YS + YO, i, 0]);
      if (isRC(s)) {
        var ye = (/P680/.test(s) ? 3.9 : 4.7) * YS + YO;
        var bar2 = new T.Mesh(C.g(new T.BoxGeometry(0.95, 0.1, 0.5)), C.phong({ color: 0xe3b53a, shininess: 50, transparent: true, opacity: 0.8 })); bar2.position.set(x, ye, 0); g.add(bar2);
        labAt(C, g, s + '*', x, ye + 0.45, 0.3, 0.5); path.push([x, ye, i, 1]);
      }
    }
    if (cyc) path.push([path[0][0], path[0][1], 0, 2]);
    // path polyline cylinders and photon marks
    var NS = path.length - 1, seg = C.cyls(NS + (cyc ? 12 : 0), C.basic({ color: 0xaab8b2, transparent: true, opacity: 0.8 }), 5); g.add(seg);
    var L = [], tot = 0, tA = [0];
    for (i = 0; i < NS; i++) {
      var a = path[i], b = path[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), lift = (b[3] === 1), dur = lift ? 1.5 : (b[3] === 2 ? 1.2 : 0.8);
      if (b[3] === 2) { var cx = (a[0] + b[0]) / 2, cy = Math.min(a[1], b[1]) - 1.5; }
      if (b[3] === 2) { seg.set(i, 0, 0, 0, 0, 0, 0, 0.00001, 0xaab8b2); var pa2 = [a[0], a[1], 0], pb2; for (var qq2 = 1; qq2 <= 12; qq2++) { pb2 = bez([a[0], a[1], 0], [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 1.6, 0], [b[0], b[1], 0], qq2 / 12); seg.set(NS + qq2 - 1, pa2[0], pa2[1], 0, pb2[0], pb2[1], 0, 0.035, 0xaab8b2); pa2 = pb2; } } else seg.set(i, a[0], a[1], 0, b[0], b[1], 0, 0.035, 0xaab8b2); L.push({ a: a, b: b, dur: dur, lift: lift, ret: b[3] === 2 }); tot += dur; tA.push(tot);
    }
    seg.done();
    var PER = tot + 2.6, T0 = 0.5;
    var el = tok(C, g, geo, 'e−', 0x4f86a8, 0.22, 0.46), tr = C.spheres(7, C.basic({ color: 0x6c8fd0, transparent: true, opacity: 0.5, depthWrite: false }), [8, 6]); g.add(tr);
    var gh = halo(C, g, geo, 0xffe28a, 0.4), ph = [C.cyls(30, C.basic({ color: 0xffd24a, transparent: true, opacity: 0.95 }), 5), C.cyls(30, C.basic({ color: 0xffd24a, transparent: true, opacity: 0.95 }), 5)];
    g.add(ph[0]); g.add(ph[1]);
    var ax = C.cyls(1, C.phong({ color: SLATE }), 6), ac = new T.Mesh(C.g(new T.ConeGeometry(0.2, 0.5, 12)), C.phong({ color: SLATE })); ax.set(0, X0 - 1.3, YO - 0.3, 0, X0 - 1.3, YO + 5.1, 0, 0.05, SLATE); ax.done(); g.add(ax); ac.position.set(X0 - 1.3, YO + 5.35, 0); g.add(ac);
    labAt(C, g, 'Energy', X0 - 1.3, YO + 5.9, 0.3, 0.42);
    var rcIdx = []; for (i = 0; i < NS; i++) if (L[i].lift) rcIdx.push(i);
    // photons: each photon drives one lift; the electron makes photons / (lifts per trip) trips per loop (cyclic: one photon per trip), trips are compressed so the loop length stays the same
    var NLf = Math.max(1, rcIdx.length), nPh = m.photons !== undefined ? Math.max(1, Math.round(+m.photons)) : NLf, TRIPS = clamp(Math.round(nPh / NLf), 1, 4), tot1 = tot / TRIPS;
    var cur = [0, 0, 0];
    function posAt(tt) { // position along the path at time tt (seconds into the journey)
      var q = 0; while (q < NS - 1 && tt > tA[q + 1]) q++;
      var f = ease(clamp((tt - tA[q]) / L[q].dur, 0, 1)), a = L[q].a, b = L[q].b;
      if (L[q].ret) { var cy = Math.min(a[1], b[1]) - 1.6, p = bez([a[0], a[1], 0], [(a[0] + b[0]) / 2, cy, 0], [b[0], b[1], 0], f); cur[0] = p[0]; cur[1] = p[1]; }
      else { cur[0] = lerp(a[0], b[0], f); cur[1] = lerp(a[1], b[1], f); }
      return q;
    }
    function tick(t) {
      var gT = wrap(t, PER), tt0 = gT - T0, trip = clamp(Math.floor(tt0 / tot1), 0, TRIPS - 1), tt = (tt0 - trip * tot1) * TRIPS, q, k2;   // tt: time inside the current trip, in single-trip units
      var lastTrip = trip === TRIPS - 1, vis = ease(clamp(tt / 0.4, 0, 1)) * (lastTrip ? (1 - ease(sm(tot + 0.3, tot + 1.2, tt))) : (cyc ? 1 : 1 - ease(sm(tot - 0.5, tot - 0.05, tt))));
      if (trip > 0 && cyc) vis = 1;
      if (tt0 < 0) { vis = 0; }
      if (lastTrip && tt > tot + 1.2) vis = 0;
      var qq = posAt(clamp(tt, 0, tot)), ttl = clamp(tt, 0, tot);
      el.place(cur[0], cur[1], 0.5, 1, vis);
      for (k2 = 0; k2 < 7; k2++) { var p0 = [cur[0], cur[1]]; posAt(clamp(ttl - (k2 + 1) * 0.18, 0, tot)); tr.set(k2, cur[0], cur[1], 0.3, 0.13 * (1 - k2 / 8) * (ttl - (k2 + 1) * 0.18 > 0 ? 1 : 0.0001) * Math.max(vis, 0.0001), 0x6c8fd0); cur[0] = p0[0]; cur[1] = p0[1]; }
      tr.done();
      // photons arrive during each lift
      for (k2 = 0; k2 < 2; k2++) {
        var qi = rcIdx[k2]; ph[k2].visible = false; if (qi === undefined) continue;
        var ts0 = tA[qi] - 0.0, f2 = (tt - (ts0 - 0.5)) / 1.0;
        if (f2 > 0 && f2 < 1.3) { ph[k2].visible = true; var P0 = L[qi].a, hd2 = clamp(f2, 0, 1) * 6.0, lnn = 2.4 * Math.min(1, f2 * 3 + 0.01), fa = 1 - ease(sm(1.0, 1.3, f2)); ph[k2].material.opacity = 0.95 * fa; setWave(ph[k2], 28, P0[0] - 0.74 * (6 - hd2), P0[1] + 0.1 + 0.67 * (6 - hd2), 0.5, 0.74, -0.67, -lnn, lnn, 0.22, TAU / 0.8, TAU * 0.8 * t, 0.055, -3); }
      }
      var fl = 0; for (k2 = 0; k2 < 2; k2++) { var qj = rcIdx[k2]; if (qj !== undefined) { var ff = bump(tt, tA[qj] - 0.2, tA[qj] + 0.15, tA[qj] + 0.6, tA[qj] + 1.0); if (ff > fl) { fl = ff; gh.position.set(L[qj].a[0], L[qj].a[1] + 0.1, 0.3); } } }
      gh.visible = fl > 0.02; gh.scale.setScalar(0.7 + 0.5 * fl); gh.material.opacity = 0.4 * fl;
    }
    tick(0);
    return { obj: g, r: Math.max(4.6, (NC * DX) / 2 + 0.7), tick: tick, noSpin: true, fit: 2.55 };
  };

  /* ================================================================ 8c. metal clusters (ball and stick) */
  M8.metal_cluster = function (C, m) {
    var T = C.T, g = new T.Group(), i, k, types = m.types && m.types.length ? m.types.slice(0, 3) : [m.cluster || 'Fe4S4'];
    var FE = 0xc46a32, SS = 0xe2b33c, MN = 0x9b6fc9, CA = 0x3fa66a, OO = RED, CC = 0x5a6762, HH = 0xf1f4f2;
    var atoms = [], bonds = [], vac = null;
    var matSph = C.phong({ color: 0xffffff, shininess: 80, spec: 0x666666 }), matCy = C.phong({ color: 0xffffff, shininess: 30 });
    var A = [], B = [], glows = [];
    function add(x, y, z, r, c, glow) { A.push([x, y, z, r, c]); if (glow) glows.push(A.length - 1); return A.length - 1; }
    function bnd(a, b, r, c) { B.push([a, b, r === undefined ? 0.1 : r, c === undefined ? 0x9aa8a2 : c]); }
    function cubane(ox, oy, oz, skip, vacantIdx) {
      var e = 0.95, fe = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], s = [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]], fi = [], si = [], q, w;
      for (q = 0; q < 4; q++) { if (q === skip) { fi.push(-1); continue; } fi.push(add(ox + fe[q][0] * e, oy + fe[q][1] * e, oz + fe[q][2] * e, 0.56, FE, true)); }
      for (q = 0; q < 4; q++) si.push(add(ox + s[q][0] * e, oy + s[q][1] * e, oz + s[q][2] * e, 0.46, SS));
      for (q = 0; q < 4; q++) for (w = 0; w < 4; w++) if (fi[q] >= 0) { var d = Math.abs(fe[q][0] - s[w][0]) + Math.abs(fe[q][1] - s[w][1]) + Math.abs(fe[q][2] - s[w][2]); if (d === 2) bnd(fi[q], si[w], 0.1, 0xb0a08a); }
      for (q = 0; q < 4; q++) if (fi[q] >= 0) {
        var dr = nrm(fe[q]);
        if (q === vacantIdx) { vac = [ox + dr[0] * 2.7, oy + dr[1] * 2.7, oz + dr[2] * 2.7, fi[q]]; continue; }
        var sc = add(ox + fe[q][0] * e + dr[0] * 1.75, oy + fe[q][1] * e + dr[1] * 1.75, oz + fe[q][2] * e + dr[2] * 1.75, 0.34, SS); bnd(fi[q], sc, 0.08);
        var pp = nrm([dr[1] - dr[2] * 0.6, dr[2] - dr[0] * 0.6, dr[0] - dr[1] * 0.6]), cb = add(A[sc][0] + dr[0] * 0.8 + pp[0] * 0.6, A[sc][1] + dr[1] * 0.8 + pp[1] * 0.6, A[sc][2] + dr[2] * 0.8 + pp[2] * 0.6, 0.24, CC); bnd(sc, cb, 0.07);
      }
    }
    function rhomb(ox, oy, oz) {
      var f1 = add(ox - 1.35, oy, oz, 0.56, FE, true), f2 = add(ox + 1.35, oy, oz, 0.56, FE, true), s1 = add(ox, oy + 1.1, oz, 0.46, SS), s2 = add(ox, oy - 1.1, oz, 0.46, SS);
      bnd(f1, s1, 0.1, 0xb0a08a); bnd(f1, s2, 0.1, 0xb0a08a); bnd(f2, s1, 0.1, 0xb0a08a); bnd(f2, s2, 0.1, 0xb0a08a);
      var side, zz;
      for (side = -1; side <= 1; side += 2) for (zz = -1; zz <= 1; zz += 2) {
        var fx = ox + side * 1.35, dr = nrm([side * 0.55, 0, zz * 0.8]), sc = add(fx + dr[0] * 1.75, oy + dr[1] * 1.75, oz + dr[2] * 1.75, 0.34, SS); bnd(side < 0 ? f1 : f2, sc, 0.08);
        var cb = add(A[sc][0] + dr[0] * 0.9 + 0.0, A[sc][1] + 0.7, A[sc][2] + dr[2] * 0.6, 0.24, CC); bnd(sc, cb, 0.07);
      }
    }
    function oec(ox, oy, oz) {
      var e = 1.1, mt = [[1, 1, 1, MN], [1, -1, -1, MN], [-1, 1, -1, MN], [-1, -1, 1, CA]], ox_ = [[-1, -1, -1], [-1, 1, 1], [1, -1, 1], [1, 1, -1]], mi = [], oi = [], q, w;
      for (q = 0; q < 4; q++) mi.push(add(ox + mt[q][0] * e, oy + mt[q][1] * e, oz + mt[q][2] * e, mt[q][3] === CA ? 0.62 : 0.52, mt[q][3], true));
      for (q = 0; q < 4; q++) oi.push(add(ox + ox_[q][0] * e, oy + ox_[q][1] * e, oz + ox_[q][2] * e, 0.34, OO));
      for (q = 0; q < 4; q++) for (w = 0; w < 4; w++) { var d = Math.abs(mt[q][0] - ox_[w][0]) + Math.abs(mt[q][1] - ox_[w][1]) + Math.abs(mt[q][2] - ox_[w][2]); if (d === 2) bnd(mi[q], oi[w], 0.09, 0xa898b8); }
      var m4 = add(ox - 2.6, oy + 2.5, oz + 1.0, 0.52, MN, true), M3 = A[mi[2]], P4 = A[m4], md = [(M3[0] + P4[0]) / 2, (M3[1] + P4[1]) / 2, (M3[2] + P4[2]) / 2], ax = nrm([P4[0] - M3[0], P4[1] - M3[1], P4[2] - M3[2]]);
      var pd = nrm([-0.6 - ax[0] * (-0.6 * ax[0] + 0.5 * ax[1] - 0.6 * ax[2]), 0.5 - ax[1] * (-0.6 * ax[0] + 0.5 * ax[1] - 0.6 * ax[2]), -0.6 - ax[2] * (-0.6 * ax[0] + 0.5 * ax[1] - 0.6 * ax[2])]);
      var o5 = add(md[0] + pd[0] * 1.2, md[1] + pd[1] * 1.2, md[2] + pd[2] * 1.2, 0.34, OO);
      bnd(m4, o5, 0.09, 0xa898b8); bnd(mi[2], o5, 0.09, 0xa898b8); bnd(m4, oi[1], 0.09, 0xa898b8);
      function water(base, dir, len) {
        var d2 = nrm(dir), wx = A[base][0] + d2[0] * len, wy = A[base][1] + d2[1] * len, wz = A[base][2] + d2[2] * len, wo = add(wx, wy, wz, 0.34, OO); bnd(base, wo, 0.07, 0xb9c4bf);
        var pq = nrm([d2[1], -d2[0], 0.3]), h1 = add(wx + d2[0] * 0.5 + pq[0] * 0.55, wy + d2[1] * 0.5 + pq[1] * 0.55, wz + d2[2] * 0.5 + pq[2] * 0.55, 0.17, HH), h2 = add(wx + d2[0] * 0.5 - pq[0] * 0.55, wy + d2[1] * 0.5 - pq[1] * 0.55, wz + d2[2] * 0.5 - pq[2] * 0.55, 0.17, HH);
        bnd(wo, h1, 0.04, 0xdfe6e2); bnd(wo, h2, 0.04, 0xdfe6e2);
      }
      water(m4, [-0.5, 1, 0.2], 1.95); water(m4, [-1, 0.5, 0.9], 1.95); water(mi[3], [-1, -0.5, 0.7], 2.3); water(mi[3], [-0.3, -1, 0.9], 2.3);
    }
    var NT = types.length, spread = NT > 1 ? 8.0 : 0, cap = [];
    for (k = 0; k < NT; k++) {
      var tp = ('' + types[k]), ox = (k - (NT - 1) / 2) * spread, start = A.length;
      if (/Mn4/i.test(tp)) oec(ox, 0, 0); else if (/Fe2S2/i.test(tp)) rhomb(ox, 0, 0); else if (/Fe3S4/i.test(tp)) cubane(ox, 0, 0, 3, -1); else cubane(ox, 0, 0, -1, m.open_site ? 3 : -1);
      cap.push(start);
    }
    // centre on centroid
    var cx = 0, cy = 0, cz = 0, R = 0; for (i = 0; i < A.length; i++) { cx += A[i][0]; cy += A[i][1]; cz += A[i][2]; } cx /= A.length; cy /= A.length; cz /= A.length;
    for (i = 0; i < A.length; i++) { A[i][0] -= cx; A[i][1] -= cy; A[i][2] -= cz; R = Math.max(R, Math.hypot(A[i][0], A[i][1], A[i][2]) + A[i][3]); }
    var sp = C.spheres(A.length, matSph, [14, 10]); for (i = 0; i < A.length; i++) sp.set(i, A[i][0], A[i][1], A[i][2], A[i][3], A[i][4]); sp.done(); g.add(sp);
    var cy2 = C.cyls(B.length, matCy, 6); for (i = 0; i < B.length; i++) { var a = A[B[i][0]], b = A[B[i][1]]; cy2.set(i, a[0], a[1], a[2], b[0], b[1], b[2], B[i][2], B[i][3]); } cy2.done(); g.add(cy2);
    var gg = []; for (i = 0; i < glows.length; i++) { var h = halo(C, g, sph(C), A[glows[i]][4], 0.18); h.visible = true; h.position.set(A[glows[i]][0], A[glows[i]][1], A[glows[i]][2]); gg.push(h); }
    var vh = null; if (vac) { vh = halo(C, g, sph(C), 0xffe28a, 0.28); vh.visible = true; vh.position.set(vac[0] - cx, vac[1] - cy, vac[2] - cz); vh.scale.setScalar(0.55); }
    var sc2 = NT > 1 ? 1 : 1;
    function tick(t) {
      for (i = 0; i < gg.length; i++) { var ph = Math.sin(TAU * (t / 6 + i * 0.37)); gg[i].scale.setScalar(A[glows[i]][3] * (1.5 + 0.28 * ph)); gg[i].material.opacity = 0.14 + 0.08 * ph; }
      if (vh) { vh.scale.setScalar(0.5 + 0.1 * Math.sin(TAU * t / 3)); vh.material.opacity = 0.22 + 0.1 * Math.sin(TAU * t / 3); }
    }
    tick(0);
    return { obj: g, r: R + 0.8, tick: tick, noSpin: NT > 1, fit: NT > 1 ? 2.3 : 2.6 };
  };

  LV3D.add('polymer_assembly', function (C, m) { var f = M6[m.mode] || M6.branching; return f(C, m); });
  LV3D.add('nucleic_machine', function (C, m) { var f = M7[m.mode] || M7.replication_fork; return f(C, m); });
  LV3D.add('photosynthesis', function (C, m) { var f = M8[m.mode] || M8.light_harvest; return f(C, m); });
})();
/* g.js: laboratory apparatus scenes for the Biochemistry Lab course (Three.js r128, plain ES5).
   Kinds: micropipette, spectrophotometer, centrifuge, gel_electrophoresis, column_chromatography, serial_dilution.
   Every kind takes a "mode"; all scenes loop in 8 to 14 s, face the viewer (noSpin) and stay under 25,000 triangles. */
(function () {
  var U = LV3D.util, TAU = Math.PI * 2;
  var GOLD = 0xc9a227, RED = 0xd65a4f, BLUE = 0x4f86a8, VIO = 0x8e6cc6, FOREST = 0x00664a, KELLY = 0x2f9e6e, SLATE = 0x3b4a45, MINT = 0xe6f2ed, GRAY = 0xa3aeaa, COOM = 0x1f4fa3;
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function eio(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function seg(u, a, b) { return eio((u - a) / (b - a)); }
  function lin(u, a, b) { return clamp((u - a) / (b - a), 0, 1); }
  function mix(a, b, t) {
    var ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255, br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
    return (((ar + (br - ar) * t) << 16) | ((ag + (bg - ag) * t) << 8) | (ab + (bb - ab) * t));
  }
  function hx(c) { return typeof c === 'string' ? parseInt(c.replace('#', ''), 16) : c; }

  /* text sprite with white halo; setText(txt) redraws only when the text changes (readouts, stage labels) */
  function dlab(C, txt, k, col, wpx, bg) {
    var T = C.T, cv = document.createElement('canvas'), fs = 56, h = 84, w = wpx || 0, cx = cv.getContext('2d');
    if (!w) { cx.font = '700 ' + fs + 'px sans-serif'; w = Math.ceil(cx.measureText(txt).width) + 30; }
    cv.width = w; cv.height = h;
    var tex = new T.CanvasTexture(cv); tex.minFilter = T.LinearFilter; tex.generateMipmaps = false;
    C.m({ dispose: function () { tex.dispose(); } });
    var mat = C.m(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
    var sp = new T.Sprite(mat); sp.renderOrder = 30; var kk = 0.0084 * (k || 1); sp.scale.set(w * kk, h * kk, 1);
    sp.setText = function (t, c) {
      if (sp._t === t && sp._c === c) return; sp._t = t; sp._c = c; var x = cv.getContext('2d'); x.clearRect(0, 0, w, h);
      var f2 = fs; x.font = '700 ' + fs + 'px sans-serif'; var mw = x.measureText(t).width; if (mw > w - 24) { f2 = Math.floor(fs * (w - 24) / mw); x.font = '700 ' + f2 + 'px sans-serif'; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
      if (bg) { x.fillStyle = bg; x.fillRect(4, 8, w - 8, h - 16); x.fillStyle = c || '#7dffb0'; x.fillText(t, w / 2, h / 2 + 3); }
      else { x.lineWidth = 13; x.strokeStyle = 'rgba(255,255,255,0.93)'; x.strokeText(t, w / 2, h / 2 + 3); x.fillStyle = c || col || '#2e3b36'; x.fillText(t, w / 2, h / 2 + 3); }
      tex.needsUpdate = true;
    };
    sp.setText(txt, col); return sp;
  }
  function glassMat(C, op) { return C.m(new C.T.MeshPhongMaterial({ color: 0xcfe6e0, transparent: true, opacity: op || 0.2, depthWrite: false, side: C.T.DoubleSide, shininess: 90, specular: new C.T.Color(0x777777) })); }
  function liqMat(C, hex, op) { return C.m(new C.T.MeshPhongMaterial({ color: hex, transparent: true, opacity: op || 0.62, depthWrite: false, shininess: 30 })); }
  function solid(C, hex, sh) { return C.phong({ color: hex, shininess: sh || 40 }); }
  function cyl(C, rt, rb, h, mat, sg) { return new C.T.Mesh(C.g(new C.T.CylinderGeometry(rt, rb, h, sg || 20, 1, false)), mat); }
  function box(C, w, h, d, mat) { return new C.T.Mesh(C.g(new C.T.BoxGeometry(w, h, d)), mat); }
  /* cylinder whose bottom sits at the mesh position; scale.y = height */
  function stack(C, r, mat, sg) { var g = new C.T.CylinderGeometry(r, r, 1, sg || 20, 1, false); g.translate(0, 0.5, 0); return new C.T.Mesh(C.g(g), mat); }
  function disc(C, r, hex, op, z) { var m = new C.T.Mesh(C.g(new C.T.CircleGeometry(r, 20)), C.basic({ color: hex, transparent: true, opacity: op, depthWrite: false })); m.position.z = z || 0; return m; }
  /* open glass tube (microtube) with a rounded bottom and an anchored liquid column; returns {g, liq, set(level01, hex)} */
  function tube(C, r, h, hexLiq, op) {
    var T = C.T, g = new T.Group(), wall = cyl(C, r, r, h, glassMat(C, 0.2), 20); wall.position.y = h / 2; g.add(wall);
    var bt = new T.Mesh(C.g(new T.SphereGeometry(r, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2)), glassMat(C, 0.24)); g.add(bt);
    var lm = liqMat(C, hexLiq, op), liq = stack(C, r * 0.9, lm, 16); g.add(liq);
    var cap = new T.Mesh(C.g(new T.TorusGeometry(r, r * 0.07, 6, 20)), solid(C, 0xdde7e3, 30)); cap.rotation.x = Math.PI / 2; cap.position.y = h; g.add(cap);
    var o = { g: g, liq: liq, mat: lm, h: h, r: r };
    o.set = function (lv, hex) { liq.scale.y = Math.max(0.001, lv * h * 0.88); liq.visible = lv > 0.004; if (hex !== undefined) lm.color.setHex(hex); };
    o.set(0.5); return o;
  }
  function mono(C, txt, k, col) { return dlab(C, txt, k, col); }
  function put(o, x, y, z) { o.position.set(x, y, z || 0); return o; }

  /* ================================================================ micropipette
     modes: forward, reverse, multichannel (8 tips). mo.volume = text on the dial (default '20 uL'). Plunger stops: rest 0, first stop 1, second stop 2. */
  function pipetteScene(C, m) {
    var T = C.T, g = new T.Group(), mode = m.mode === 'reverse' ? 'reverse' : (m.mode === 'multichannel' ? 'multi' : 'forward'), N = mode === 'multi' ? 8 : 1, i;
    var vol = m.volume || (mode === 'multi' ? '50 µL' : '20 µL');
    var bench = box(C, mode === 'multi' ? 21 : 12.5, 0.22, 3.4, solid(C, 0xdde9e3, 20)); bench.position.set(0, -5.11, 0); g.add(bench);
    var SX = mode === 'multi' ? -5.4 : -4.6, DX = mode === 'multi' ? 5.4 : 4.6, SP = 0.95, TOP = -0.55;
    var src = null, dst = [], dlev = [], srcLiq, srcMat = liqMat(C, 0x4f86a8, 0.65);
    if (mode === 'multi') {
      var tr = new T.Mesh(C.g(new T.BoxGeometry(8.6, 1.5, 1.7)), glassMat(C, 0.2)); tr.position.set(SX, -4.2, 0); g.add(tr);
      var lg = new T.BoxGeometry(8.2, 1, 1.3); lg.translate(0, 0.5, 0); srcLiq = new T.Mesh(C.g(lg), srcMat); srcLiq.position.set(SX, -4.9, 0); srcLiq.scale.y = 0.75; g.add(srcLiq);
      var pl = box(C, 9.2, 0.5, 2.0, solid(C, 0xf1f6f3, 20)); pl.position.set(DX, -4.8, 0); g.add(pl);
      for (i = 0; i < 8; i++) {
        var w = tube(C, 0.36, 1.1, 0x4f86a8, 0.65); w.g.position.set(DX + (i - 3.5) * SP, -4.55, 0); g.add(w.g); dst.push(w);
      }
      var lb = dlab(C, 'reagent trough', 0.8, '#5d7b72'); lb.position.set(SX, -5.9, 0.6); g.add(lb);
      var lb2 = dlab(C, 'one column of a 96-well plate', 0.8, '#5d7b72'); lb2.position.set(DX, -5.9, 0.6); g.add(lb2);
    } else {
      src = tube(C, 0.7, 3.3, 0x4f86a8, 0.65); src.g.position.set(SX, -4.95, 0); src.set(0.78); g.add(src.g);
      var d1 = tube(C, 0.7, 3.3, 0x4f86a8, 0.65); d1.g.position.set(DX, -4.95, 0); d1.set(0.1); g.add(d1.g); dst.push(d1);
      var l1 = dlab(C, 'source', 0.8, '#5d7b72'); l1.position.set(SX, -5.9, 0.6); g.add(l1);
      var l2 = dlab(C, 'receiving tube', 0.8, '#5d7b72'); l2.position.set(DX, -5.9, 0.6); g.add(l2);
    }
    // pipette
    var pip = new T.Group(); g.add(pip);
    var tips = [], tl = [];
    var glass = glassMat(C, 0.3), tlm = liqMat(C, 0x4f86a8, 0.8);
    for (i = 0; i < N; i++) {
      var tg = new T.Group(); tg.position.x = (i - (N - 1) / 2) * SP;
      var cone = cyl(C, 0.27, 0.085, 1.7, glass, 14); cone.position.y = 0.85; tg.add(cone);
      var lg2 = new T.CylinderGeometry(0.255, 0.07, 1, 12, 1, false); lg2.translate(0, 0.5, 0); var lq = new T.Mesh(C.g(lg2), tlm); tg.add(lq);
      pip.add(tg); tips.push(tg); tl.push(lq);
    }
    var white = solid(C, 0xf4f7f5, 60), green = solid(C, KELLY, 40), dark = solid(C, FOREST, 40), gold = solid(C, GOLD, 40);
    if (N === 1) {
      var sh = cyl(C, 0.46, 0.26, 1.6, white, 16); sh.position.y = 2.2; pip.add(sh);
      var bd = cyl(C, 0.62, 0.46, 3.7, white, 20); bd.position.y = 4.85; pip.add(bd);
      var band = cyl(C, 0.655, 0.655, 0.55, green, 20); band.position.y = 5.2; pip.add(band);
    } else {
      var hd = box(C, 8.4, 1.15, 1.0, white); hd.position.y = 2.55; pip.add(hd);
      var hs = box(C, 8.4, 0.22, 1.04, green); hs.position.y = 2.2; pip.add(hs);
      var nk = cyl(C, 0.6, 0.45, 1.0, white, 16); nk.position.y = 3.6; pip.add(nk);
      var bd2 = cyl(C, 0.62, 0.62, 2.4, white, 20); bd2.position.y = 5.3; pip.add(bd2);
      var bn2 = cyl(C, 0.66, 0.66, 0.5, green, 20); bn2.position.y = 5.0; pip.add(bn2);
    }
    var top = N === 1 ? 6.7 : 6.5;
    var plg = new T.Group(); pip.add(plg);
    var rod = cyl(C, 0.17, 0.17, 1.0, solid(C, 0xc7d1cd, 70), 10); rod.position.y = top + 0.5; plg.add(rod);
    var btn = cyl(C, 0.42, 0.42, 0.36, dark, 18); btn.position.y = top + 1.15; plg.add(btn);
    var ej = box(C, 0.18, 1.1, 0.28, gold); ej.position.set(0.72, top - 0.1, 0); pip.add(ej);
    var dial = dlab(C, vol, 0.72, '#00664a', 0, null); dial.position.set(0, N === 1 ? 4.3 : 5.2, 0.7); pip.add(dial);
    var stage = dlab(C, 'x', 0.9, '#00664a', 1250); stage.position.set(0, 8.4, 0.3); g.add(stage);
    // timeline
    var K;
    if (mode === 'reverse') K = [[0, SX, TOP, 0], [0.10, SX, TOP, 2], [0.22, SX, -2.4, 2], [0.42, SX, -2.4, 0], [0.49, SX, -2.4, 0], [0.57, SX, TOP, 0], [0.67, DX + 0.4, TOP, 0], [0.73, DX + 0.4, -2.4, 0], [0.84, DX + 0.4, -2.4, 1], [0.90, DX + 0.4, TOP, 1], [1.0, DX + 0.4, TOP, 1]];
    else K = [[0, SX, TOP, 0], [0.08, SX, TOP, 1], [0.2, SX, -2.4, 1], [0.4, SX, -2.4, 0], [0.46, SX, -2.4, 0], [0.54, SX, TOP, 0], [0.64, DX + (N > 1 ? 0.14 : 0.4), TOP, 0], [0.70, DX + (N > 1 ? 0.14 : 0.4), -2.4, 0], [0.80, DX + (N > 1 ? 0.14 : 0.4), -2.4, 1], [0.86, DX + (N > 1 ? 0.14 : 0.4), -2.4, 2], [0.92, DX + (N > 1 ? 0.14 : 0.4), TOP, 2], [0.96, DX + (N > 1 ? 0.14 : 0.4), TOP, 0], [1.0, DX + (N > 1 ? 0.14 : 0.4), TOP, 0]];
    var ST = mode === 'reverse' ? [[0, '1  Press to the second stop'], [0.10, '2  Dip the tip, release slowly'], [0.22, '3  More than the set volume is drawn up'], [0.49, '4  Withdraw and move to the tube'], [0.67, '5  Tip on the wall, press only to the first stop'], [0.90, '6  The remainder is discarded with the tip']]
      : mode === 'multi' ? [[0, '1  Press to the first stop'], [0.08, '2  Tips 2 to 3 mm under the surface'], [0.2, '3  Release slowly: equal levels in all 8 tips'], [0.54, '4  Move over the plate'], [0.64, '5  Tips on the well walls, first stop'], [0.80, '6  Second stop, then eject the tips']]
      : [[0, '1  Press to the first stop'], [0.08, '2  Dip the tip 2 to 3 mm under the surface'], [0.2, '3  Release slowly and wait 1 s'], [0.46, '4  Withdraw and move to the tube'], [0.64, '5  Tip on the wall, press to the first stop'], [0.80, '6  Press on to the second stop'], [0.92, '7  Release, then eject the tip']];
    var cur = -1;
    function key(u, c) {
      var j = 0; while (j < K.length - 2 && u >= K[j + 1][0]) j++;
      var a = K[j], b = K[j + 1], s = eio((u - a[0]) / (b[0] - a[0]));
      return lerp(a[c], b[c], s);
    }
    function tick(t) {
      var u = ((t % 10) + 10) % 10 / 10, px = key(u, 1), ty = key(u, 2), pr = key(u, 3), f, k;
      var ejU = mode === 'reverse' ? 0.93 : 0.96, fall = lin(u, ejU, ejU + 0.05), born = seg(u, 0, 0.04);
      pip.position.set(px, ty, 0);
      plg.position.y = -pr * 0.6; ej.position.y = top - 0.1 - (u > ejU && u < ejU + 0.05 ? 0.4 : 0);
      if (mode === 'reverse') {
        f = u < 0.73 ? (2 - pr) / 2 : 1 - 0.75 * lin(u, 0.73, 0.84);
        if (u >= 0.42 && u < 0.73) f = 1;
      } else {
        f = u < 0.64 ? 0.8 * (1 - Math.min(pr, 1)) : 0.8 * (1 - lin(u, 0.70, 0.80)) + 0.05 * (1 - lin(u, 0.80, 0.86));
        if (u < 0.2) f = 0; if (u >= 0.2 && u < 0.4) f = 0.8 * (1 - pr);
      }
      var ts = u < ejU ? born : 1 - eio(fall), ty2 = -fall * 3.2;
      for (k = 0; k < N; k++) {
        tips[k].scale.setScalar(Math.max(ts, 0.001)); tips[k].position.y = ty2;
        tl[k].scale.set(1, Math.max(f * 1.55, 0.001), 1); tl[k].visible = f > 0.01 && ts > 0.3;
      }
      var dl = mode === 'reverse' ? 0.1 + 0.2 * lin(u, 0.73, 0.84) : 0.1 + 0.18 * lin(u, 0.70, 0.80);
      dl = lerp(dl, 0.1, seg(u, mode === 'reverse' ? 0.95 : 0.97, 1));
      for (k = 0; k < dst.length; k++) dst[k].set(mode === 'multi' ? dl * 1.5 : dl);
      var s = 0; while (s < ST.length - 1 && u >= ST[s + 1][0]) s++;
      if (s !== cur) { cur = s; stage.setText(ST[s][1]); }
    }
    pip.position.set(SX, TOP, 0); g.position.y = -1.3;
    tick(0);
    return { obj: g, r: mode === 'multi' ? 11.2 : 9, tick: tick, noSpin: true, fit: 3.15 };
  }
  LV3D.add('micropipette', pipetteScene);

  /* ================================================================ spectrophotometer
     modes: cuvette (Beer-Lambert: I0, I, A rising with c; mo.wavelength, mo.color, mo.amax),
            bradford (96-well plate, dye turns brown to blue, A595 standard curve),
            kinetic (plate-reader trace at 340 nm, A falls as NADPH is used, initial-rate window). */
  function wcol(nm) { nm = nm || 595; return nm < 400 ? VIO : nm < 490 ? BLUE : nm < 570 ? 0x57b36a : nm < 620 ? 0xe58a2f : RED; }
  /* polyline of instanced cylinders; set(flat x,y array) */
  function poly(C, g, nmax, rad, hex, z) {
    var mesh = C.cyls(nmax, C.phong({ color: 0xffffff, shininess: 20 }), 6); g.add(mesh);
    return { mesh: mesh, set: function (p, n) { var i; n = n === undefined ? p.length / 2 : n; for (i = 0; i < n - 1; i++) mesh.set(i, p[2 * i], p[2 * i + 1], z || 0, p[2 * i + 2], p[2 * i + 3], z || 0, rad, hex); mesh.count = Math.max(n - 1, 0); mesh.done(); } };
  }
  function axes(C, g, x0, y0, w, h, xl, yl, k) {
    g.add(C.line([x0, y0, 0, x0 + w, y0, 0, x0, y0, 0, x0, y0 + h, 0], 0x5d7b72, 0.95));
    var a = dlab(C, xl, k || 0.55, '#5d7b72'); a.position.set(x0 + w / 2, y0 - 0.62, 0.1); g.add(a);
    var b = dlab(C, yl, k || 0.55, '#5d7b72'); b.position.set(x0 - 0.1 - b.scale.x / 2, y0 + h + 0.35, 0.1); g.add(b);
  }
  function specCuvette(C, m) {
    var T = C.T, g = new T.Group(), nm = m.wavelength || 280, bc = wcol(nm), Amax = m.amax || 0.8, scol = hx(m.color || '#8cc3dc'), i;
    var lamp = box(C, 1.9, 2.4, 1.9, solid(C, 0x5b6b66)); lamp.position.set(-8, 0, 0); g.add(lamp);
    var glow = new T.Mesh(C.g(new T.SphereGeometry(0.5, 14, 10)), C.basic({ color: 0xffe9a0 })); glow.position.set(-6.95, 0, 0); g.add(glow);
    var mn = box(C, 1.5, 2.2, 1.5, solid(C, SLATE)); mn.position.set(-4.8, 0, 0); g.add(mn);
    var ml = dlab(C, nm + ' nm', 0.62, '#5d7b72'); ml.position.set(-4.8, 1.75, 0.8); g.add(ml);
    var ml2 = dlab(C, 'monochromator', 0.55, '#5d7b72'); ml2.position.set(-4.8, -1.8, 0.8); g.add(ml2);
    var ll = dlab(C, 'lamp', 0.55, '#5d7b72'); ll.position.set(-8, -1.8, 0.8); g.add(ll);
    var det = box(C, 1.9, 2.4, 1.9, solid(C, 0x2e3b36)); det.position.set(5.6, 0, 0); g.add(det);
    var dl = dlab(C, 'detector', 0.55, '#5d7b72'); dl.position.set(5.6, -1.8, 0.8); g.add(dl);
    var b0 = box(C, 1.2, 0.2, 0.2, C.basic({ color: 0xffe9a0, transparent: true, opacity: 0.85 })); b0.position.set(-6.3, 0, 0); g.add(b0);
    var bm = C.basic({ color: bc, transparent: true, opacity: 0.9, depthWrite: false });
    var b1 = box(C, 3.9, 0.3, 0.3, bm); b1.position.set(-2.75, 0, 0); g.add(b1);
    var bm2 = C.basic({ color: bc, transparent: true, opacity: 0.9, depthWrite: false });
    var b2 = box(C, 3.7, 0.3, 0.3, bm2); b2.position.set(2.65, 0, 0); g.add(b2);
    var i0 = dlab(C, 'I₀', 0.8, '#5d7b72'); i0.position.set(-2.7, 0.9, 0.3); g.add(i0);
    var ii = dlab(C, 'I', 0.8, '#5d7b72'); ii.position.set(2.7, 0.9, 0.3); g.add(ii);
    var hold = box(C, 3.0, 0.4, 2.2, solid(C, 0xc7d1cd, 30)); hold.position.set(0, -1.95, 0); g.add(hold);
    var cu = new T.Group(); g.add(cu);
    var gl = new T.Mesh(C.g(new T.BoxGeometry(1.6, 3.4, 1.6)), glassMat(C, 0.22)); gl.position.y = 0; cu.add(gl);
    var lq = new T.Mesh(C.g(new T.BoxGeometry(1.46, 2.6, 1.46)), liqMat(C, 0xffffff, 0.72)); lq.position.y = -0.3; cu.add(lq);
    var fr = box(C, 1.62, 3.4, 0.05, C.m(new T.MeshPhongMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }))); fr.position.z = 0.8; cu.add(fr);
    var cl = dlab(C, 'blank', 0.7, '#00664a'); cl.position.set(0, 2.55, 0.9); cu.add(cl);
    var pa = C.line([-0.8, -2.65, 0.9, 0.8, -2.65, 0.9, -0.8, -2.45, 0.9, -0.8, -2.85, 0.9, 0.8, -2.45, 0.9, 0.8, -2.85, 0.9], 0x00664a, 1); g.add(pa);
    var pl = dlab(C, 'path length l = 1 cm', 0.6, '#00664a'); pl.position.set(0, -3.4, 0.9); g.add(pl);
    var disp = dlab(C, 'A = 0.000', 0.95, '#7dffb0', 520, '#0c2a22'); disp.position.set(5.6, 2.9, 0.3); g.add(disp);
    var f1 = dlab(C, 'A = ε · c · l', 0.85, '#00664a'); f1.position.set(-5.2, -4.4, 0.3); g.add(f1);
    var f2 = dlab(C, 'A = log₁₀ (I₀ / I)', 0.65, '#5d7b72'); f2.position.set(-5.2, -5.6, 0.3); g.add(f2);
    var PX = 1.7, PY = -6.3, PW = 5.8, PH = 3.0; axes(C, g, PX, PY, PW, PH, 'c', 'A', 0.6);
    var pts = C.spheres(5, C.phong({ color: 0xffffff, shininess: 60 }), [10, 8]); g.add(pts); for (i = 0; i < 5; i++) pts.set(i, 0, 0, 0, 0.001, 0x00664a); pts.done();
    var fit = C.cyls(1, C.phong({ color: 0xffffff }), 6); g.add(fit);
    var F = [0, 0.25, 0.5, 0.75, 1], LB = ['blank', '0.25 c', '0.50 c', '0.75 c', '1.00 c'];
    function tick(t) {
      var u = ((t % 10) + 10) % 10, s = Math.min(4, Math.floor(u / 2)), v = (u - 2 * s) / 2, f = F[s], A = Amax * f, y;
      y = v < 0.15 ? lerp(3.6, 0, eio(v / 0.15)) : v > 0.85 ? lerp(0, 3.6, eio((v - 0.85) / 0.15)) : 0;
      cu.position.y = y; var inb = v > 0.2 && v < 0.8, w = 1 - clamp(y / 2.6, 0, 1);
      lq.material.color.setHex(mix(0xeaf4f8, scol, f)); cl.setText(LB[s]);
      var I = lerp(1, Math.pow(10, -A), w); b2.scale.set(1, 0.4 + 0.9 * I, 0.4 + 0.9 * I); bm2.opacity = 0.22 + 0.72 * I;
      disp.setText(inb ? 'A = ' + A.toFixed(3) : 'A = -----', inb ? '#7dffb0' : '#4c8f6c');
      for (i = 0; i < 5; i++) {
        var on = i < s || (i === s && v > 0.4);
        pts.set(i, PX + PW * 0.9 * F[i], PY + PH * 0.9 * (Amax * F[i] / Amax) * 0.95 / 0.95, 0.05, on ? 0.2 : 0.001, 0x00664a);
      }
      pts.done();
      var last = (s === 4 && v <= 0.4) ? 3 : (v > 0.4 ? s : s - 1);
      if (last >= 1) { fit.set(0, PX, PY, 0.02, PX + PW * 0.9 * F[last], PY + PH * 0.9 * 0.95 * F[last], 0.02, 0.06, 0x2f9e6e); fit.count = 1; } else fit.count = 0; fit.done();
    }
    tick(0);
    return { obj: g, r: 10.2, tick: tick, noSpin: true, fit: 3.0 };
  }

  /* 96-well plate, Bradford standards (BSA 0 to 2.0 mg/mL, triplicate columns 1 to 3) and the sample in A4 to A6 */
  function specPlate(C, m) {
    var T = C.T, g = new T.Group(), i, j, k;
    var plate = new T.Group(); plate.rotation.x = 1.15; plate.position.set(-3.4, 0.3, 0); g.add(plate);
    var slab = box(C, 10.2, 0.3, 7.0, solid(C, 0xeef4f1, 20)); plate.add(slab);
    var CC = [0, 0.125, 0.25, 0.5, 0.75, 1.0, 1.5, 2.0];
    function Aof(c) { return 0.41 + (c <= 1 ? 0.4655 * c : (c <= 1.5 ? 0.4655 + 0.135 * (c - 1) / 0.5 : 0.6 + 0.10 * (c - 1.5) / 0.5)); }
    var wgeo = C.g(new T.CylinderGeometry(1, 1, 0.2, 14)), WM = [];
    for (j = 0; j < 12; j++) for (i = 0; i < 8; i++) { var wm = new T.Mesh(wgeo, C.basic({ color: 0xffffff })); wm.position.set(-4.3 + j * 0.78, 0.2, -2.73 + i * 0.78); plate.add(wm); WM.push(wm); }
    var BR = 0xa8572e, BL = 0x2748b0, EMP = 0xdfe8e4, cols = [], cx0 = -4.3, cz0 = -2.73, sp = 0.78;
    var cidx = [], idx = 0;
    for (j = 0; j < 12; j++) for (i = 0; i < 8; i++) { cidx.push({ i: i, j: j }); }
    function wcolr(i, j, dye) {
      if (j < 3) { var b = clamp(CC[i] / 1.1, 0, 1); b = 1 - Math.pow(1 - b, 1.6); return mix(0xeef4f1, mix(BR, BL, b), dye); }
      if (j < 6 && i === 0) return mix(0xeef4f1, mix(BR, BL, 0.45), dye);
      return EMP;
    }
    function paint(dye, hi, ho) {
      var n = 0;
      for (j = 0; j < 12; j++) for (i = 0; i < 8; i++) {
        var col = wcolr(i, j, dye), on = (j < 3 && i === ho) || (j >= 3 && j < 6 && i === 0 && ho === 8), q = WM[n++];
        q.material.color.setHex(col); q.scale.set(on ? 0.37 : 0.3, 1, on ? 0.37 : 0.3);
      }
    }
    paint(0, 0, -1);
    var lb = dlab(C, 'columns 1 to 3: BSA standards, A4 to A6: sample', 0.6, '#5d7b72'); lb.position.set(-3.4, -4.3, 0.6); g.add(lb);
    var st = dlab(C, 'x', 0.85, '#00664a', 980); st.position.set(-1.0, 4.6, 0.6); g.add(st);
    var rd = dlab(C, 'A595 = -----', 0.95, '#7dffb0', 560, '#0c2a22'); rd.position.set(6.8, 3.2, 0.3); g.add(rd);
    var PX = 3.7, PY = -3.4, PW = 6.2, PH = 4.6; axes(C, g, PX, PY, PW, PH, 'BSA (mg/mL)', 'A595', 0.58);
    var pts = C.spheres(8, C.phong({ color: 0xffffff, shininess: 60 }), [10, 8]); g.add(pts);
    var smp = C.cyls(2, C.phong({ color: 0xffffff }), 6); g.add(smp);
    function px(c) { return PX + PW * c / 2.1; } function py(a) { return PY + PH * (a - 0.3) / 0.95; }
    var ln = poly(C, g, 2, 0.045, 0x2f9e6e, 0.02), L = [px(0), py(Aof(0)), px(1), py(Aof(1))]; ln.set(L);
    var cur = -1, sl = dlab(C, 'sample: 0.47 mg/mL in the dilution', 0.62, '#00664a'); sl.position.set(PX + 2.9, PY + 3.6, 0.2); g.add(sl); sl.visible = false;
    var ONE = [[0, 'Dye reagent, 250 µL per well, shake, 5 to 10 min'], [0.36, 'Read A595 well by well, standards 0 to 2.0 mg/mL'], [0.88, 'Sample read off the fitted line']];
    function tick(t) {
      var u = ((t % 12) + 12) % 12 / 12, dye = seg(u, 0.06, 0.32), ro = u < 0.36 ? -1 : (u < 0.88 ? Math.min(7, Math.floor((u - 0.36) / 0.52 * 8)) : 8);
      paint(dye, 0, ro);
      var s = 0; while (s < ONE.length - 1 && u >= ONE[s + 1][0]) s++; st.setText(ONE[s][1]);
      var n;
      for (k = 0; k < 8; k++) { n = ro >= k && ro >= 0; pts.set(k, px(CC[k]), py(Aof(CC[k])), 0.06, n ? 0.17 : 0.001, k > 5 ? 0xa3aeaa : 0x00664a); } pts.done();
      if (ro >= 0 && ro < 8) rd.setText('A595 = ' + Aof(CC[ro]).toFixed(3)); else if (ro === 8) rd.setText('A595 = 0.644'); else rd.setText('A595 = -----', '#4c8f6c');
      if (ro === 8) { smp.set(0, PX, py(0.644), 0.05, px(0.47 * 1.0), py(0.644), 0.05, 0.04, 0xc9a227); smp.set(1, px(0.47), py(0.644), 0.05, px(0.47), PY, 0.05, 0.04, 0xc9a227); smp.count = 2; sl.visible = true; } else { smp.count = 0; sl.visible = false; }
      smp.done();
    }
    tick(0);
    return { obj: g, r: 9.6, tick: tick, noSpin: true, fit: 3.0 };
  }

  /* plate-reader kinetics at 340 nm: A340 falls as NADPH and DHF are consumed (illustrative traces after the course data) */
  function specKinetic(C, m) {
    var T = C.T, g = new T.Group(), i;
    var well = new T.Group(); well.position.set(-6.4, -0.6, 0); g.add(well);
    var wall = cyl(C, 1.25, 1.1, 2.0, glassMat(C, 0.25), 24); wall.position.y = 1.0; well.add(wall);
    var plt = box(C, 3.6, 0.4, 2.6, solid(C, 0xeef4f1, 20)); plt.position.y = -0.2; well.add(plt);
    var lq = new T.Mesh(C.g(new T.CylinderGeometry(1.15, 1.05, 0.95, 24)), liqMat(C, 0xf4e7a0, 0.7)); lq.position.y = 0.55; well.add(lq);
    var lamp = box(C, 1.6, 0.9, 1.6, solid(C, 0x5b6b66)); lamp.position.set(0, 4.6, 0); well.add(lamp);
    var det = box(C, 1.6, 0.8, 1.6, solid(C, 0x2e3b36)); det.position.set(0, -1.5, 0); well.add(det);
    var bm = C.basic({ color: VIO, transparent: true, opacity: 0.9, depthWrite: false });
    var bt = box(C, 0.32, 2.6, 0.32, bm); bt.position.set(0, 3.0, 0); well.add(bt);
    var bm2 = C.basic({ color: VIO, transparent: true, opacity: 0.4, depthWrite: false });
    var bb = box(C, 0.32, 1.3, 0.32, bm2); bb.position.set(0, -0.55, 0); well.add(bb);
    var wl = dlab(C, '340 nm', 0.62, '#5d7b72'); wl.position.set(1.8, 3.2, 0.4); well.add(wl);
    var pl = dlab(C, 'l = 0.31 cm (100 µL)', 0.58, '#00664a'); pl.position.set(0, -2.6, 0.4); well.add(pl);
    var dsp = dlab(C, 'A340 = 0.420', 0.95, '#7dffb0', 560, '#0c2a22'); dsp.position.set(-6.4, 6.2, 0.3); g.add(dsp);
    var wt = dlab(C, 'NADPH absorbs, NADP⁺ does not', 0.58, '#5d7b72'); wt.position.set(-6.4, -4.2, 0.3); g.add(wt);
    var PX = -1.2, PY = -4.4, PW = 9.2, PH = 8.4; axes(C, g, PX, PY, PW, PH, 'time (min)', 'A340', 0.62);
    function px(tm) { return PX + PW * tm / 10.2; } function py(a) { return PY + PH * a / 0.5; }
    var win = new T.Mesh(C.g(new T.PlaneGeometry(px(1.5) - PX, PH)), C.basic({ color: GOLD, transparent: true, opacity: 0.18, depthWrite: false })); win.position.set(PX + (px(1.5) - PX) / 2, PY + PH / 2, -0.05); g.add(win);
    var wlb = dlab(C, 'first 90 s', 0.5, '#8a6d00'); wlb.position.set(px(0.75), PY + PH + 0.3, 0.1); g.add(wlb);
    var cfg = [[0.0367, 0.08, 0x2f9e6e, '20 nM'], [0.0096, 0.08, 0x4f86a8, '5 nM'], [0, 0.42, 0xa3aeaa, 'no enzyme']], P = [], tx = [];
    function A(c, tm) { if (!c[0]) return 0.42; var d = 0.42 - c[0] * tm - c[1]; return c[1] + 0.5 * (d + Math.sqrt(d * d + 0.0016)); }
    for (i = 0; i < 3; i++) { P.push(poly(C, g, 64, 0.075, cfg[i][2], 0.05)); var l = dlab(C, cfg[i][3], 0.55, '#' + ('000000' + cfg[i][2].toString(16)).slice(-6)); l.position.set(px(10.3) + 0.9, py(i === 0 ? 0.1 : (i === 1 ? 0.33 : 0.43)), 0.1); g.add(l); }
    var tg = C.cyls(1, C.phong({ color: 0xffffff }), 6); g.add(tg);
    var tl = dlab(C, 'initial rate = slope of the straight start', 0.58, '#8a6d00'); tl.position.set(px(5.6), py(0.46), 0.2); g.add(tl);
    var pts = [], k, N = 60;
    function tick(t) {
      var u = ((t % 12) + 12) % 12 / 12, tm = 10 * lin(u, 0.05, 0.85), n = Math.max(2, Math.floor(N * tm / 10) + 1), a0;
      for (i = 0; i < 3; i++) {
        var arr = []; for (k = 0; k < n; k++) { var tt = Math.min(10 * k / (N - 1), tm); arr.push(px(tt), py(A(cfg[i], tt))); }
        P[i].set(arr, n);
      }
      var a1 = A(cfg[0], tm), as = A(cfg[1], tm); dsp.setText('A340 = ' + a1.toFixed(3));
      lq.material.color.setHex(mix(0xf4e7a0, 0xf6f8f4, clamp((0.42 - a1) / 0.34, 0, 1)));
      bm2.opacity = 0.18 + 0.7 * Math.pow(10, -a1 * 0.9); bb.scale.y = 0.6 + 0.9 * Math.pow(10, -a1);
      tg.set(0, px(0), py(0.42), 0.08, px(2.6), py(0.42 - 0.0367 * 2.6), 0.08, 0.04, 0xc9a227); tg.count = 1; tg.done(); tl.visible = u > 0.5; tg.visible = u > 0.5;
    }
    tick(0);
    return { obj: g, r: 10.2, tick: tick, noSpin: true, fit: 3.0 };
  }
  LV3D.add('spectrophotometer', function (C, m) { return m.mode === 'bradford' ? specPlate(C, m) : (m.mode === 'kinetic' ? specKinetic(C, m) : specCuvette(C, m)); });

  /* ================================================================ centrifuge
     Top view of a fixed-angle rotor with a sample tube balanced against a water tube in the opposite position,
     and a close-up tube beside it. modes: harvest (cells to a pellet, 5,000 x g), lysate (debris pellet, clear supernatant, 20,000 x g),
     microfuge (12,000 x g, small pellet). mo.rcf = text such as '5,000 x g, 15 min, 4 C'. */
  var CF = {
    harvest: { rcf: '5,000 × g, 15 min, 4 °C', liq: 0xece3b4, part: 0xd8c27a, clear: 0xf2f7f6, pel: 'cell pellet', sup: 'clear supernatant', n: 150 },
    lysate: { rcf: '20,000 × g, 30 min, 4 °C', liq: 0xe9dcae, part: 0x8c7a5a, clear: 0xf3ecc8, pel: 'membranes and debris', sup: 'soluble proteins (clear)', n: 120 },
    microfuge: { rcf: '12,000 × g, 5 min, 4 °C', liq: 0xf1ecd2, part: 0xb7a46a, clear: 0xf6f8f4, pel: 'small pellet', sup: 'clear liquid', n: 60 }
  };
  function centrifugeScene(C, m) {
    var T = C.T, g = new T.Group(), cfg = CF[m.mode] || CF.harvest, rcf = m.rcf || cfg.rcf, i, k, NP = cfg.n, rnd = U.rng(21);
    var rot = new T.Group(); rot.position.set(-4.6, -0.4, 0); g.add(rot);
    var body = cyl(C, 3.85, 3.85, 0.5, solid(C, 0xd5dfdb, 30), 40); body.rotation.x = Math.PI / 2; body.position.z = -0.3; rot.add(body);
    var hub = cyl(C, 0.7, 0.7, 0.6, solid(C, SLATE), 20); hub.rotation.x = Math.PI / 2; hub.position.z = 0.1; rot.add(hub);
    var mk = new T.Mesh(C.g(new T.SphereGeometry(0.16, 10, 8)), C.basic({ color: GOLD })); mk.position.set(0, 3.55, 0.2); rot.add(mk);
    var slot = C.m(new T.MeshPhongMaterial({ color: 0xaab6b1, shininess: 20 })), gl = glassMat(C, 0.3), TL = 2.5, R0 = 1.1;
    var tubeLiq = [], tubeAng = [];
    for (k = 0; k < 6; k++) {
      var a = k * Math.PI / 3 + Math.PI / 2, grp = new T.Group(); grp.rotation.z = a; rot.add(grp);
      var sl = box(C, TL + 0.3, 1.1, 0.12, slot); sl.position.set(R0 + TL / 2, 0, -0.04); grp.add(sl);
      if (k === 0 || k === 3) {
        var tb = cyl(C, 0.42, 0.42, TL, gl, 14); tb.rotation.z = Math.PI / 2; tb.position.set(R0 + TL / 2, 0, 0.1); grp.add(tb);
        var lq = cyl(C, 0.38, 0.38, TL - 0.1, liqMat(C, k === 0 ? cfg.liq : 0xcfe6f0, 0.75), 14); lq.rotation.z = Math.PI / 2; lq.position.set(R0 + TL / 2, 0, 0.1); grp.add(lq);
        tubeLiq.push(lq);
        var cp = cyl(C, 0.45, 0.45, 0.18, solid(C, 0xdde7e3), 14); cp.rotation.z = Math.PI / 2; cp.position.set(R0 - 0.05, 0, 0.1); grp.add(cp);
      }
    }
    var l1 = dlab(C, 'sample', 0.55, '#5d7b72'), l2 = dlab(C, 'water balance tube', 0.55, '#5d7b72'); 
    var l3 = dlab(C, 'opposite positions, balanced to 0.1 g', 0.55, '#5d7b72'); l3.position.set(-4.6, -6.0, 0.3); g.add(l3);
    // particles in rotor tube 0 (angle pi/2: pointing up) with sample; positions in rotor-local coordinates
    var pm = C.phong({ color: 0xffffff, shininess: 30 }), ps = C.spheres(NP, pm, [6, 4]); rot.add(ps);
    var PR = [], PU = [];
    for (i = 0; i < NP; i++) { PR.push([R0 + 0.15 + rnd() * (TL - 0.45), (rnd() - 0.5) * 0.62, rnd(), rnd(), rnd()]); }
    // close-up tube
    var ct = tube(C, 1.0, 5.2, cfg.liq, 0.7); ct.g.position.set(5.2, -3.9, 0); g.add(ct.g); ct.set(0.84);
    var cs = C.spheres(NP, pm, [8, 6]); g.add(cs); cs.position.set(5.2, -3.9, 0);
    var tl = dlab(C, 'x', 0.8, '#00664a', 1500); tl.position.set(0, 5.6, 0.3); g.add(tl);
    var rl = dlab(C, rcf, 0.8, '#00664a', 0); rl.position.set(-4.6, 5.3, 0.3); g.add(rl); rl.visible = false;
    var pl = dlab(C, cfg.pel, 0.62, '#8a6d00'), sl2 = dlab(C, cfg.sup, 0.62, '#5d7b72'); pl.position.set(8.9, -3.2, 0.5); sl2.position.set(8.9, 0.6, 0.5); g.add(pl); g.add(sl2);
    var gax = dlab(C, 'g force: outward', 0.55, '#5d7b72'); gax.position.set(0.6, 1.2, 0.3); g.add(gax);
    var ang = 0, last = 0, cur = '';
    function tick(t, dt) {
      var tt = ((t % 12) + 12) % 12, w = 7.5 * seg(tt, 0, 1.6) * (1 - seg(tt, 9, 10.6)), p = seg(tt, 1.8, 8.8), sc = 1 - seg(tt, 11.5, 12) + 0 * 1, born = seg(tt, 0, 0.4);
      if (tt < last) ang = 0; ang += w * ((tt - last) > 0 ? (tt - last) : 0); last = tt;
      rot.rotation.z = -ang;
      var s = Math.min(born, sc);
      for (i = 0; i < NP; i++) {
        var q = PR[i], pp = clamp(p * 1.25 - q[2] * 0.25, 0, 1), r = lerp(q[0], R0 + TL - 0.22 - q[3] * 0.4 * (1 - (q[3] > 0.5 ? 0 : 0)), eio(pp)), wv = lerp(q[1], (q[4] - 0.5) * 0.5 * (1 - 0.5 * (r - (R0 + TL - 0.62)) / 0.4 * 0 ) * (cfg.n < 100 ? 0.6 : 1), eio(pp));
        var ca = Math.PI / 2, cx = Math.cos(ca) * r - Math.sin(ca) * wv, cy = Math.sin(ca) * r + Math.cos(ca) * wv;
        ps.set(i, cx, cy, 0.1, 0.1 * s, cfg.part);
        var hh = lerp(0.5 + (q[0] - 1.25) / 2.2 * 3.0, 0.22 + q[3] * 0.55 * (cfg.n < 100 ? 0.6 : 1), eio(pp));
        cs.set(i, (q[1]) * 1.3 * (1 - 0.3 * eio(pp)), hh, 0.0, 0.13 * s, cfg.part);
      }
      ps.done(); cs.done();
      var cl = mix(cfg.liq, cfg.clear, eio(p) * (m.mode === 'lysate' ? 0.55 : 1)); tubeLiq[0].material.color.setHex(cl); ct.mat.color.setHex(cl);
      var str = tt < 1.6 ? 'Balanced tubes in opposite rotor positions' : (tt < 9 ? 'Spinning: ' + rcf : 'Stopped: pellet at the bottom, ' + cfg.sup);
      if (str !== cur) { cur = str; tl.setText(str); }
      pl.visible = sl2.visible = p > 0.9; rl.visible = false;
    }
    tick(0, 0);
    return { obj: g, r: 8.6, tick: tick, noSpin: true, fit: 3.0 };
  }
  LV3D.add('centrifuge', centrifugeScene);

  /* ================================================================ gel_electrophoresis
     modes: sds_page (wells loaded, run toward the + electrode, Coomassie stain; default lanes = the nine Ni-column samples plus ladder of the course),
            western (SDS-PAGE, transfer to a membrane, primary and HRP-secondary antibody, chemiluminescent signal; mo.target = kDa of the protein detected).
     Migration follows the course ladder fit: log10(MW) = 2.555 - 1.711 Rf. mo.lanes = [{label, bands:[[kDa, weight 0..1], ...]}] overrides. */
  var LADDER = [250, 150, 100, 75, 50, 37, 25, 20, 15, 10];
  function lad() { return LADDER.map(function (k) { return [k, 0.85]; }); }
  var W06 = [
    { label: 'Ladder', bands: lad() },
    { label: 'Load', bands: [[150, 0.5], [100, 0.55], [70, 0.6], [55, 0.7], [45, 0.6], [37, 0.65], [30, 0.5], [24, 0.95], [20, 0.5], [15, 0.4]] },
    { label: 'FT', bands: [[150, 0.5], [100, 0.55], [70, 0.6], [55, 0.7], [45, 0.6], [37, 0.65], [30, 0.5], [24, 0.3], [20, 0.5], [15, 0.4]] },
    { label: 'F4', bands: [[55, 0.25], [37, 0.25], [24, 0.3]] },
    { label: 'F5', bands: [[55, 0.14], [24, 0.7]] },
    { label: 'F6', bands: [[24, 0.95]] },
    { label: 'F7', bands: [[24, 1]] },
    { label: 'F8', bands: [[24, 0.95]] },
    { label: 'F9', bands: [[70, 0.14], [37, 0.14], [24, 0.65]] },
    { label: 'F11', bands: [[70, 0.14], [55, 0.14], [24, 0.1]] }
  ];
  var WB = [
    { label: 'Ladder', bands: lad() },
    { label: 'Lysate', bands: [[150, 0.5], [100, 0.55], [70, 0.6], [55, 0.7], [45, 0.6], [37, 0.65], [30, 0.5], [21, 0.5], [15, 0.4]] },
    { label: 'Purified', bands: [[21, 0.95]] },
    { label: 'Control', bands: [[150, 0.4], [100, 0.5], [70, 0.5], [55, 0.6], [45, 0.5], [37, 0.55], [30, 0.4], [15, 0.35]] }
  ];
  function rfOf(kda) { return clamp((2.555 - Math.log(kda) / Math.LN10) / 1.711, 0.02, 1); }
  function gelScene(C, m) {
    var T = C.T, g = new T.Group(), west = m.mode === 'western', lanes = m.lanes || (west ? WB : W06), n = lanes.length, i, j, k;
    var SPC = Math.min(1.0, 10.2 / n), GW = n * SPC + 0.8, GH = 8.4, Y0 = 3.5, LR = 7.0, tgt = m.target || 21;
    var gx = west ? -5.4 : 0, gs = west ? 0.74 : 1;
    var G = new T.Group(); G.position.set(gx, 0, 0); G.scale.setScalar(gs); g.add(G);
    var tank = new T.Mesh(C.g(new T.BoxGeometry(GW + 1.8, GH + 3.0, 1.2)), C.m(new T.MeshPhongMaterial({ color: 0xcfe6e0, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide }))); tank.position.z = -0.15; G.add(tank);
    var gel = new T.Mesh(C.g(new T.BoxGeometry(GW, GH, 0.34)), C.m(new T.MeshPhongMaterial({ color: 0xd3e8f2, transparent: true, opacity: 0.62, depthWrite: false, shininess: 40 }))); G.add(gel);
    var gm = gel.material;
    var top = box(C, GW + 1.0, 0.18, 0.5, solid(C, 0x2e3b36)), bot = box(C, GW + 1.0, 0.18, 0.5, solid(C, RED));
    top.position.set(0, GH / 2 + 0.75, 0); bot.position.set(0, -GH / 2 - 0.75, 0); G.add(top); G.add(bot);
    var tm = dlab(C, '− (cathode)', 0.6, '#2e3b36'); tm.position.set(GW / 2 + 1.6, GH / 2 + 0.75, 0.3); G.add(tm);
    var bp = dlab(C, '+ (anode)', 0.6, '#a3372d'); bp.position.set(GW / 2 + 1.6, -GH / 2 - 0.75, 0.3); G.add(bp);
    var wells = [], wl = [], wlm = liqMat(C, 0x2c4fb8, 0.85), x0 = -(n - 1) * SPC / 2, labs = [];
    for (i = 0; i < n; i++) {
      var w = box(C, SPC * 0.64, 0.55, 0.3, solid(C, 0x6f8c99, 10)); w.position.set(x0 + i * SPC, GH / 2 - 0.3, 0.02); G.add(w);
      var lg = new T.BoxGeometry(SPC * 0.6, 1, 0.26); lg.translate(0, 0.5, 0); var lq = new T.Mesh(C.g(lg), wlm); lq.position.set(x0 + i * SPC, GH / 2 - 0.55, 0.05); lq.scale.y = 0.001; G.add(lq); wl.push(lq);
      var lb = dlab(C, lanes[i].label, n > 6 ? 0.5 : 0.6, '#2e3b36'); lb.position.set(x0 + i * SPC, GH / 2 + 0.28, 0.3); G.add(lb);
    }
    // bands
    var BM = [], BS = [], bg = C.g(new T.BoxGeometry(1, 1, 0.1));
    for (i = 0; i < n; i++) for (j = 0; j < lanes[i].bands.length; j++) {
      var b = lanes[i].bands[j], mt = C.basic({ color: 0x5d7b72, transparent: true, opacity: 0, depthWrite: false }), mesh = new T.Mesh(bg, mt);
      mesh.position.z = 0.15; G.add(mesh); BM.push(mesh); BS.push({ lane: i, rf: rfOf(b[0]), w: b[1], kda: b[0], hit: Math.abs(b[0] - tgt) < 1.5 && i > 0 });
    }
    var dye = box(C, GW - 0.2, 0.1, 0.12, C.basic({ color: 0x2744c0, transparent: true, opacity: 0.8 })); dye.position.z = 0.17; G.add(dye);
    var ladLab = [];
    for (j = 0; j < LADDER.length; j++) { var ll = dlab(C, LADDER[j] + '', 0.42, '#5d7b72'); ll.position.set(-GW / 2 - 0.55, Y0 - rfOf(LADDER[j]) * LR, 0.3); G.add(ll); ladLab.push(ll); }
    var kl = dlab(C, 'kDa', 0.45, '#5d7b72'); kl.position.set(-GW / 2 - 0.55, GH / 2 + 0.28, 0.3); G.add(kl);
    var tl = dlab(C, 'x', 0.78, '#00664a', 1500); tl.position.set(0, GH / 2 + 2.3, 0.3); g.add(tl);
    var psu = dlab(C, '125 V', 0.8, '#7dffb0', 330, '#0c2a22'); psu.position.set(gx + (west ? 3.2 : GW / 2 + 1.7), west ? -5.4 : -2.4, 0.3); g.add(psu);
    var tg = dlab(C, 'x', 0.7, '#8a6d00', 560); tg.visible = false; g.add(tg);
    // western: membrane, antibodies, signal
    var MB = new T.Group(), MBM = [], ab = null, glow = [];
    if (west) {
      MB.position.set(5.4, 0, 0); MB.scale.setScalar(gs); g.add(MB);
      var mem = box(C, GW, GH, 0.1, C.m(new T.MeshPhongMaterial({ color: 0xf6f6ee, shininess: 8 }))); MB.add(mem);
      var ml = dlab(C, 'membrane', 0.6, '#5d7b72'); ml.position.set(0, GH / 2 + 0.7, 0.2); MB.add(ml);
      for (i = 0; i < BS.length; i++) { var mt2 = C.basic({ color: 0x5d7b72, transparent: true, opacity: 0, depthWrite: false }), mm = new T.Mesh(bg, mt2); mm.position.z = 0.08; MB.add(mm); MBM.push(mm); }
      ab = C.cyls(3 * 8, C.phong({ color: 0xffffff }), 6); MB.add(ab);
      for (i = 0; i < 4; i++) { var gl = new T.Mesh(C.g(new T.SphereGeometry(1, 14, 10)), C.basic({ color: 0xffe27a, transparent: true, opacity: 0, depthWrite: false })); gl.position.z = 0.3; MB.add(gl); glow.push(gl); }
      var ar = dlab(C, 'transfer toward +', 0.62, '#00664a'); ar.position.set(0, 4.9, 0.3); g.add(ar); ar.visible = false; g._ar = ar;
    }
    var hits = []; for (i = 0; i < BS.length; i++) if (BS[i].hit) hits.push(i);
    var cur = '', P = west ? 16 : 14;
    function pos(b, pr) { return Y0 - b.rf * LR * pr; }
    function tick(t) {
      var u = ((t % P) + P) % P, load = lin(u, 0.2, 2.2), run0 = 2.4, run1 = west ? 6.4 : 9.4, pr = seg(u, run0, run1), st, txt, band, mt, bx;
      for (i = 0; i < n; i++) { var li = clamp(load * n - i * 0.7, 0, 1); wl[i].scale.y = Math.max(0.001, 0.5 * li * (1 - (pr > 0 ? seg(u, run0, run0 + 0.8) : 0))); wl[i].visible = wl[i].scale.y > 0.01; }
      dye.position.y = Y0 - LR * pr - 0.0; dye.visible = u > run0 - 0.1 && u < (west ? 7 : 10);
      var stain = west ? 0 : seg(u, 9.6, 11.6), tr = west ? seg(u, 6.9, 8.8) : 0;
      gm.color.setHex(mix(0xd3e8f2, 0xc2d6ea, stain * 0.6));
      for (i = 0; i < BS.length; i++) {
        band = BS[i]; mt = BM[i]; mt.position.set(x0 + band.lane * SPC, pos(band, pr), 0.15); mt.scale.set(SPC * 0.62, 0.1 + 0.12 * band.w, 1);
        mt.material.opacity = (u > run0 ? 0.35 + 0.15 * band.w : 0) * (1 - stain * 0) * (1 - tr) + stain * (0.35 + 0.6 * band.w) * (1 - stain * 0);
        mt.material.color.setHex(west ? 0x5d7b72 : mix(0x5d7b72, COOM, stain));
        if (west) {
          var mm = MBM[i]; mm.position.set(x0 + band.lane * SPC, pos(band, 1), 0.08); mm.scale.set(SPC * 0.62, 0.1 + 0.12 * band.w, 1); mm.material.opacity = tr * 0.5 * (band.hit ? 1 : 1) * (1 - seg(u, 13, 14));
        }
      }
      if (west) {
        var abp = seg(u, 9.2, 11), sg = seg(u, 11.6, 12.8), n2 = 0;
        for (i = 0; i < hits.length; i++) {
          var hb = BS[hits[i]], hx0 = x0 + hb.lane * SPC, hy0 = pos(hb, 1);
          // Y-shaped antibody above the band, binding at the band
          var yy = hy0 + 0.5 + (1 - abp) * 1.8 + 0.18, sc = abp > 0.01 ? 1 : 0;
          ab.set(n2++, hx0, yy, 0.25, hx0, yy + 0.5 * sc, 0.25, 0.05 * sc, 0x8e6cc6);
          ab.set(n2++, hx0, yy + 0.5 * sc, 0.25, hx0 - 0.25 * sc, yy + 0.8 * sc, 0.25, 0.05 * sc, 0x8e6cc6);
          ab.set(n2++, hx0, yy + 0.5 * sc, 0.25, hx0 + 0.25 * sc, yy + 0.8 * sc, 0.25, 0.05 * sc, 0x8e6cc6);
          glow[i].position.set(hx0, hy0, 0.3); glow[i].scale.set(SPC * 0.65 * (0.8 + 0.4 * sg), 0.4 * sg + 0.01, 1); glow[i].material.opacity = 0.75 * sg;
        }
        for (i = hits.length; i < 4; i++) glow[i].material.opacity = 0;
        ab.count = n2; ab.done(); MB.position.x = 5.4;
        for (i = 0; i < n; i++) wl[i].visible = wl[i].visible && u < 6.6;
      }
      if (west) { var A = g._ar; A.visible = tr > 0.05 && tr < 0.95; }
      var stg = west ? [[0, 'Load the samples, ladder in lane 1'], [2.4, 'SDS-PAGE at 125 V: small proteins run farther'], [6.9, 'Transfer to a membrane, toward the + electrode'], [9.2, 'Primary antibody binds the target protein'], [11.6, 'HRP-labelled secondary antibody: light signal']]
        : [[0, 'Load the ladder (5 µL) and nine samples (20 µL each)'], [2.4, '125 V: proteins run from the wells toward the + electrode'], [9.6, 'Coomassie stain: the bands turn blue'], [12.2, 'The ladder gives the scale: DHFR runs at about 24 kDa']];
      var s = 0; while (s < stg.length - 1 && u >= stg[s + 1][0]) s++; if (stg[s][1] !== cur) { cur = stg[s][1]; tl.setText(cur); }
      var shown = !west && u > 12.2;
      tg.visible = shown || (west && u > 12.4);
      if (tg.visible) { var hb2 = BS[hits.length ? hits[0] : 0]; if (!west) { for (i = 0; i < BS.length; i++) if (BS[i].kda === 24 && BS[i].lane === 5) hb2 = BS[i]; tg.setText('24 kDa: tagged DHFR'); tg.position.set(gx + GW / 2 * gs + 1.9, pos(hb2, 1) * gs, 0.4); } else { tg.setText('target ' + tgt + ' kDa'); tg.position.set(5.4 + (GW / 2 + 1.5) * gs, pos(hb2, 1) * gs, 0.4); } }
    }
    tick(0);
    return { obj: g, r: west ? 10.8 : 9.4, tick: tick, noSpin: true, fit: 3.0 };
  }
  LV3D.add('gel_electrophoresis', gelScene);

  /* ================================================================ column_chromatography
     modes: affinity (Ni-NTA / His-tag: load, wash, imidazole gradient, fractions, A280 trace),
            gel_filtration (size exclusion: large proteins elute first),
            ni_site (the nickel site: NTA holds 4 of 6 coordination sites, two histidines of the tag the other two, imidazole competes),
            dialysis (bag with a 10 kDa membrane: imidazole leaves, protein stays; two buffer changes). */
  var CX = -6.4, TUBEX = function (i) { return -2.3 + i * 1.05; };
  function colScene(C, m, gf) {
    var T = C.T, g = new T.Group(), i, k, rnd = U.rng(gf ? 5 : 9), P = gf ? 16 : 15;
    var glass = cyl(C, 1.3, 1.3, 8.6, glassMat(C, 0.2), 24); glass.position.set(CX, -0.1, 0); g.add(glass);
    var capT = cyl(C, 1.1, 1.1, 0.3, solid(C, 0x5b6b66), 20); capT.position.set(CX, 4.35, 0); g.add(capT);
    var capB = cyl(C, 1.1, 1.1, 0.3, solid(C, 0x5b6b66), 20); capB.position.set(CX, -4.45, 0); g.add(capB);
    var bed = cyl(C, 1.15, 1.15, 3.8, liqMat(C, gf ? 0xe7eee9 : 0x7ec4e0, gf ? 0.5 : 0.55), 24); bed.position.set(CX, -1.5, 0); g.add(bed);
    var bd = C.spheres(46, C.phong({ color: 0xffffff, shininess: 60 }), [8, 6]); g.add(bd);
    for (i = 0; i < 46; i++) bd.set(i, CX + (rnd() - 0.5) * 1.8, -3.3 + rnd() * 3.6, (rnd() - 0.5) * 1.2, gf ? 0.26 : 0.2, gf ? 0xd9e3dc : 0x4f9fc6);
    bd.done();
    var imMat = C.m(new T.MeshPhongMaterial({ color: 0xf0a54a, transparent: true, opacity: 0.0, depthWrite: false })), im = stack(C, 1.16, imMat, 24); im.position.set(CX, 0.4, 0); g.add(im);
    var lbBed = dlab(C, gf ? 'porous beads' : 'Ni-NTA resin', 0.58, '#5d7b72'); lbBed.position.set(CX - 3.2, -1.5, 0.3); g.add(lbBed);
    var NP = gf ? 26 : 64, parts = [], ps = C.spheres(NP, C.phong({ color: 0xffffff, shininess: 50 }), [8, 6]); g.add(ps);
    for (i = 0; i < NP; i++) {
      var o = { ox: (rnd() - 0.5) * 1.5, oz: (rnd() - 0.5) * 0.8, ph: rnd() * TAU, te: 0.2 + rnd() * 4.6 };
      if (gf) { var sz = i < 6 ? 0 : (i < 14 ? 1 : 2); o.sz = sz; o.te = 0.3 + rnd() * 0.8; o.D = [5.4, 8.4, 11.4][sz] + rnd() * 0.9; o.r = [0.3, 0.2, 0.11][sz]; o.col = [VIO, BLUE, GOLD][sz]; }
      else if (i < 44) { o.tgt = false; o.r = 0.12 + rnd() * 0.06; o.col = [0xa3aeaa, 0x9a8fb8, 0xb59a8a, 0x8fb0a8][i % 4]; o.weak = i < 8; o.D = 2.6 + rnd() * 0.8; }
      else { o.tgt = true; o.r = 0.19; o.col = FOREST; o.yb = 0.1 - rnd() * 1.9; o.tr = 11 + (rnd() + rnd() + rnd() - 1.5) * 1.5; }
      parts.push(o);
    }
    // trace
    var PX = -2.2, PY = -1.1, PW = 10.2, PH = 4.6; axes(C, g, PX, PY, PW, PH, gf ? 'elution volume' : 'volume', 'A280', 0.6);
    var tr = poly(C, g, 90, 0.07, 0x2f9e6e, 0.05), ig = poly(C, g, 40, 0.04, 0xe0922f, 0.04);
    function xo(t) { return PX + PW * t / (P - 0.5); }
    function amp(t) {
      if (gf) return 0.85 * Math.exp(-Math.pow((t - 6.1) / 0.55, 2)) + 0.72 * Math.exp(-Math.pow((t - 9.1) / 0.7, 2)) + 0.5 * Math.exp(-Math.pow((t - 12.1) / 0.85, 2));
      return 0.85 * seg(t, 0.8, 1.8) * (1 - seg(t, 5.8, 8.0)) + 0.62 * Math.exp(-Math.pow((t - 11.0) / 1.0, 2)) + 0.12 * Math.exp(-Math.pow((t - 13.8) / 0.4, 2));
    }
    var sh = [[0, 5.6, 'load', BLUE], [5.6, 8, 'wash', GRAY], [8, 14.5, 'imidazole gradient', 0xe0922f]];
    if (!gf) sh.forEach(function (q) { var l = dlab(C, q[2], 0.5, '#5d7b72'); l.position.set(xo((q[0] + q[1]) / 2), PY - 0.95, 0.1); g.add(l); g.add(C.line([xo(q[0]) + 0.05, PY - 0.3, 0, xo(q[1]) - 0.05, PY - 0.3, 0], q[3], 0.9)); });
    var NT = 10, tubes = [], dsp = box(C, 0.5, 0.5, 0.5, solid(C, SLATE)); dsp.position.set(TUBEX(0), -4.7, 0); g.add(dsp);
    for (i = 0; i < NT; i++) { var tb = tube(C, 0.36, 1.5, 0xe4eef0, 0.7); tb.g.position.set(TUBEX(i), -6.55, 0); g.add(tb.g); tb.set(0); tubes.push(tb); }
    var pipe = C.cyls(2, C.phong({ color: 0xc7d1cd }), 8); g.add(pipe);
    var dr = new T.Mesh(C.g(new T.SphereGeometry(0.1, 8, 6)), C.basic({ color: 0x4f86a8 })); g.add(dr);
    var l1 = dlab(C, gf ? 'fractions' : 'flow-through', 0.55, '#5d7b72'); l1.position.set(gf ? 2.9 : -1.2, -7.6, 0.3); g.add(l1);
    if (!gf) { var l2 = dlab(C, 'fractions F1 to F7', 0.55, '#5d7b72'); l2.position.set(4.3, -7.6, 0.3); g.add(l2); }
    var tl = dlab(C, 'x', 0.8, '#00664a', 1500); tl.position.set(0.8, 6.0, 0.3); g.add(tl);
    var il = dlab(C, '5 mM imidazole', 0.62, '#b06a14', 520); il.position.set(CX - 3.6, 3.0, 0.3); g.add(il);
    var cur = '';
    function win(i2) { return gf ? [4.6 + i2 * 1.1, 4.6 + i2 * 1.1 + 1.1] : (i2 < 3 ? [0.7 + i2 * 1.65, 0.7 + i2 * 1.65 + 1.65] : [8 + (i2 - 3) * 0.9, 8 + (i2 - 3) * 0.9 + 0.9]); }
    function tick(t) {
      var u = ((t % P) + P) % P, n = 0, y, p, last = 0, ci = 0;
      for (i = 0; i < NP; i++) {
        p = parts[i]; var yy = -99, vis = 0, bound = false;
        if (gf) { var q = (u - p.te) / p.D; if (q > 0 && q < 1) { yy = lerp(4.1, -4.1, q); vis = 1; } }
        else if (!p.tgt) {
          if (p.weak) { var tw = u - p.te; if (tw > 0) { var yb = -1.2 - (i % 4) * 0.4; var tt = 4.1 - Math.min(tw * 2.0, 4.1 - yb); yy = tt; if (u > 6.0 + i * 0.18) yy = Math.max(-4.1, yb - (u - 6.0 - i * 0.18) * 2.4); vis = yy > -4.1 ? 1 : 0; bound = yy === yb; } }
          else { var q2 = (u - p.te) / p.D; if (q2 > 0 && q2 < 1) { yy = lerp(4.1, -4.1, q2); vis = 1; } }
        } else {
          var td = u - p.te; if (td > 0) { yy = 4.1 - Math.min(td * 2.0, 4.1 - p.yb); vis = 1; bound = true; if (u > p.tr) { yy = p.yb - (u - p.tr) * 2.8; bound = false; if (yy < -4.1) vis = 0; } }
        }
        if (u > P - 0.6) vis *= clamp((P - u) / 0.6, 0, 1);
        var wob = p.sz === 2 ? 0.25 * Math.sin(5 * u + p.ph) : 0.07 * Math.sin(3 * u + p.ph);
        var rad = p.r * (vis > 0.01 ? (bound ? 1.1 : 1) : 0) * Math.min(vis, 1);
        ps.set(i, CX + clamp(p.ox + wob, -0.95, 0.95), yy, p.oz, Math.max(rad, 0.0001), p.col);
      }
      ps.done();
      // trace
      var N2 = Math.max(2, Math.min(89, Math.floor(u / (P - 0.5) * 89) + 1)), arr = [];
      for (k = 0; k < N2; k++) { var tk = Math.min(u, (P - 0.5) * k / 89 * 1.0); arr.push(xo(tk), PY + PH * 0.95 * amp(tk)); }
      tr.set(arr, N2);
      if (!gf) { var g2 = []; for (k = 0; k < 20; k++) { var tg = Math.min(u, 8 + 6 * k / 19); if (tg < 8) { break; } g2.push(xo(tg), PY + PH * 0.9 * lin(tg, 8, 14)); } ig.set(g2, g2.length / 2); if (g2.length < 4) ig.mesh.count = 0; }
      // imidazole front in the bed
      if (!gf) { var h = 3.8 * lin(u, 8, 13.5), conc = u < 8 ? 5 : Math.round(5 + 295 * lin(u, 8, 14)); im.position.y = 0.4 - h; im.scale.y = Math.max(h, 0.001); imMat.opacity = h > 0.01 ? 0.4 : 0; il.setText(conc + ' mM imidazole'); }
      // fraction collector
      var cw = 0, cTube = 0; for (i = 0; i < NT; i++) { var w = win(i), lv = lin(u, w[0], w[1]), a = amp((w[0] + w[1]) / 2); if (u >= w[0] && u < w[1]) cTube = i; else if (u >= w[1]) cTube = Math.max(cTube, i);
        var colr = gf ? mix(0xeef2ee, mix(VIO, GOLD, clamp((w[0] - 5) / 8, 0, 1)), clamp(amp((w[0] + w[1]) / 2) * 1.1, 0, 1)) : (i < 3 ? mix(0xe4eef0, 0xa8b2ae, 0.5 + 0.2 * i) : mix(0xeef4f1, 0x2f9e6e, clamp(a * 1.6, 0, 1)));
        tubes[i].set(lv * 0.55 + (lv >= 1 ? 0 : 0), colr); tubes[i].mat.opacity = 0.75; }
      var dx = TUBEX(cTube); dsp.position.x = lerp(dsp.position.x, dx, 0.2);
      pipe.set(0, CX, -4.7, 0, dsp.position.x, -4.7, 0, 0.07, 0xc7d1cd); pipe.set(1, dsp.position.x, -4.7, 0, dsp.position.x, -4.95, 0, 0.07, 0xc7d1cd); pipe.done();
      var flow = (gf ? u > 4.6 && u < 15.7 : (u > 0.7 && u < 5.6) || (u > 8 && u < 14.9)); dr.visible = flow; dr.position.set(dsp.position.x, -5.05 - 0.5 * ((u * 4) % 1), 0);
      var s = gf ? [[0, 'Sample applied as a narrow band'], [4.6, 'Large proteins skip the pores and elute first'], [9.3, 'Small proteins enter the pores and elute last']] : [[0, 'Load: His-tagged protein binds Ni²⁺, other proteins flow through'], [5.6, 'Wash with buffer A (5 mM imidazole)'], [8, 'Elute: linear gradient, 5 to 300 mM imidazole'], [13.5, 'Fractions F5 to F8 hold the pure protein']];
      var si = 0; while (si < s.length - 1 && u >= s[si + 1][0]) si++; if (s[si][1] !== cur) { cur = s[si][1]; tl.setText(cur); }
      if (gf) { il.visible = false; }
    }
    tick(0, 0);
    return { obj: g, r: 10.6, tick: tick, noSpin: true, fit: 3.0 };
  }

  /* ---- nickel site schematic (mode ni_site): schematic, bond lengths not to scale */
  function niSite(C, m) {
    var T = C.T, g = new T.Group(), i, ON = 0x3fa66a, NC = 0x3d6fd1, OC = 0xd65a4f, CC = 0x4a5753;
    var bead = new T.Mesh(C.g(new T.SphereGeometry(4.4, 32, 20)), C.m(new T.MeshPhongMaterial({ color: 0xa9d3e8, transparent: true, opacity: 0.45, depthWrite: false, shininess: 40 }))); bead.position.set(-3.6, -6.0, -1); g.add(bead);
    var bl = dlab(C, 'agarose bead', 0.62, '#4a7f99'); bl.position.set(-6.4, -4.2, 0.4); g.add(bl);
    var S = C.spheres(26, C.phong({ color: 0xffffff, shininess: 70 }), [12, 9]), B = C.cyls(36, C.phong({ color: 0xffffff, shininess: 30 }), 7); g.add(S); g.add(B);
    var DN = [[-0.97, -1.39, NC, 0.26], [-1.7, 0.1, OC, 0.24], [0.0, -1.72, OC, 0.24], [1.25, -1.2, OC, 0.24]];
    var c1 = [1.7, 1.9], c2 = [-1.6, 2.1], P0 = [3.9, 4.3], lnk = [-2.4, -3.6];
    function ring(n0, b0, cx, cy, sc, nCol, cCol) {
      var dx = -cx, dy = -cy, a0 = Math.atan2(dy, dx), X = [], Y = [], q, r = 0.5, isN = [1, 0, 1, 0, 0];
      for (q = 0; q < 5; q++) { X.push(cx + r * Math.cos(a0 + q * TAU / 5)); Y.push(cy + r * Math.sin(a0 + q * TAU / 5)); }
      for (q = 0; q < 5; q++) { S.set(n0 + q, X[q], Y[q], 0.1, (isN[q] ? 0.2 : 0.17) * sc, isN[q] ? nCol : cCol); B.set(b0 + q, X[q], Y[q], 0.1, X[(q + 1) % 5], Y[(q + 1) % 5], 0.1, 0.045 * sc, 0x4a5753); }
      return [X[0], Y[0]];
    }
    var L1 = dlab(C, 'Ni²⁺', 0.8, '#1f7a46'); L1.position.set(0.35, 0.95, 0.5); g.add(L1);
    var L2 = dlab(C, 'NTA: 4 sites', 0.6, '#5d7b72'); L2.position.set(-3.6, -2.1, 0.5); g.add(L2);
    var lh = [dlab(C, 'His', 0.6, '#2e3b36'), dlab(C, 'His', 0.6, '#2e3b36')], li = [dlab(C, 'imidazole', 0.6, '#b06a14'), dlab(C, 'imidazole', 0.6, '#b06a14')];
    lh.concat(li).forEach(function (s) { g.add(s); });
    var lp = dlab(C, 'DHFR', 0.8, '#ffffff'); lp.position.z = 1.8; g.add(lp);
    var tl = dlab(C, 'x', 0.75, '#00664a', 1500); tl.position.set(0.5, 8.4, 0.3); g.add(tl);
    var cl = dlab(C, '5 mM imidazole', 0.7, '#b06a14', 560); cl.position.set(6.4, -4.6, 0.3); g.add(cl);
    var l6 = dlab(C, '4 sites NTA + 2 sites His = 6 sites of Ni²⁺', 0.6, '#00664a', 1100); l6.position.set(0.5, -6.6, 0.3); g.add(l6);
    var pm = new T.Mesh(C.g(new T.SphereGeometry(1, 20, 14)), C.phong({ color: FOREST, shininess: 50 })); pm.scale.setScalar(1.2); g.add(pm);
    var cur = '';
    function away(c, d) { var L = Math.sqrt(c[0] * c[0] + c[1] * c[1]); return [c[0] + c[0] / L * d, c[1] + c[1] / L * d]; }
    function bnd(ib, ax, ay, bx, by, r) { B.set(ib, ax, ay, 0.1, bx, by, 0.1, Math.max(r, 0.0001), 0x2f9e6e); }
    function tick(t) {
      var u = ((t % 14) + 14) % 14, s1 = seg(u, 3.6, 6.0), s2 = seg(u, 6.8, 9.2), sp = seg(u, 9.2, 11.4), vis = Math.min(1 - seg(u, 13.2, 14), seg(u, 0, 0.5)), i;
      S.set(0, 0, 0, 0, 0.5 * vis, ON);
      for (i = 0; i < 4; i++) { S.set(1 + i, DN[i][0], DN[i][1], 0, DN[i][3] * vis, DN[i][2]); bnd(i, 0, 0, DN[i][0], DN[i][1], 0.045 * vis); }
      for (i = 1; i < 4; i++) B.set(3 + i, DN[0][0], DN[0][1], 0, DN[i][0], DN[i][1], 0, 0.05 * vis, 0x7d8a85);
      B.set(7, DN[0][0], DN[0][1], 0, lnk[0], lnk[1], -0.5, 0.05 * vis, 0x7d8a85);
      var h1 = away(c1, 3.4 * s1), h2 = away(c2, 3.4 * s2), pp = [P0[0] + 1.8 * sp, P0[1] + 1.2 * sp];
      var a1 = [lerp(8.4, c1[0], s1), lerp(-0.6, c1[1], s1)], a2 = [lerp(8.4, c2[0], s2), lerp(3.6, c2[1], s2)];
      var v1 = vis * seg(u, 2.4, 3.4), v2 = vis * seg(u, 5.6, 6.6);
      var n1 = ring(5, 8, h1[0], h1[1], vis, NC, CC), n2 = ring(10, 13, h2[0], h2[1], vis, NC, CC), n3 = ring(15, 18, a1[0], a1[1], v1, 0xe58a2f, 0xf0b36a), n4 = ring(20, 23, a2[0], a2[1], v2, 0xe58a2f, 0xf0b36a);
      bnd(28, 0, 0, n1[0], n1[1], 0.045 * vis * (1 - seg(s1, 0, 0.3))); bnd(29, 0, 0, n2[0], n2[1], 0.045 * vis * (1 - seg(s2, 0, 0.3)));
      bnd(30, 0, 0, n3[0], n3[1], 0.045 * v1 * seg(s1, 0.8, 1)); bnd(31, 0, 0, n4[0], n4[1], 0.045 * v2 * seg(s2, 0.8, 1));
      B.set(32, h1[0], h1[1], 0.1, pp[0], pp[1], 0.1, 0.06 * vis, 0xc9a227); B.set(33, h1[0], h1[1], 0.1, h2[0], h2[1], 0.1, 0.06 * vis, 0xc9a227); B.set(34, h2[0], h2[1], 0.1, h2[0] - 1.6, h2[1] + 1.4, 0.1, 0.06 * vis, 0xc9a227);
      S.done(); B.done(); pm.position.set(pp[0], pp[1], 0); pm.scale.setScalar(1.2 * vis + 0.001); lp.position.set(pp[0], pp[1], 1.8); lp.visible = vis > 0.5;
      lh[0].position.set(h1[0] + 0.4, h1[1] + 0.95, 0.5); lh[1].position.set(h2[0] - 0.4, h2[1] + 0.95, 0.5); lh[0].visible = lh[1].visible = vis > 0.5;
      li[0].position.set(a1[0] + 0.9, a1[1] - 0.85, 0.5); li[1].position.set(a2[0] + 0.5, a2[1] + 0.9, 0.5); li[0].visible = v1 > 0.5; li[1].visible = v2 > 0.5;
      cl.setText(Math.round(5 + 295 * lin(u, 3.0, 9.2)) + ' mM imidazole');
      var st = [[0, 'The 6xHis tag: two histidine rings bind Ni²⁺ held by NTA'], [3.2, 'Imidazole is a histidine side chain: it competes for the nickel'], [9.2, 'The tag lets go and DHFR is released from the resin']], s = 0;
      while (s < st.length - 1 && u >= st[s + 1][0]) s++; if (st[s][1] !== cur) { cur = st[s][1]; tl.setText(cur); }
    }
    tick(0);
    g.position.y = -1.0;
    return { obj: g, r: 11.6, tick: tick, noSpin: true, fit: 3.0 };
  }

  /* ---- dialysis (mode dialysis): schematic, not to scale (10 mL bag in 2 L) */
  function dialysisScene(C, m) {
    var T = C.T, g = new T.Group(), i, rnd = U.rng(33);
    var bk = cyl(C, 4.9, 4.9, 8.6, glassMat(C, 0.18), 36); bk.position.set(0, -0.2, 0); g.add(bk);
    var bl = cyl(C, 4.75, 4.75, 7.2, liqMat(C, 0xcfe6f0, 0.4), 36); bl.position.set(0, -0.6, 0); g.add(bl);
    var bag = cyl(C, 1.55, 1.55, 5.8, C.m(new T.MeshPhongMaterial({ color: 0xf0e2b8, transparent: true, opacity: 0.32, depthWrite: false, side: T.DoubleSide })), 24); bag.position.set(0, 0.8, 0); g.add(bag);
    var c1 = box(C, 3.4, 0.3, 0.7, solid(C, 0x5b6b66)), c2 = box(C, 3.4, 0.3, 0.7, solid(C, 0x5b6b66)); c1.position.set(0, 3.85, 0); c2.position.set(0, -2.15, 0); g.add(c1); g.add(c2);
    g.add(C.line([0, 4.0, 0, 0, 6.2, 0], 0x5b6b66, 1)); var rod = box(C, 3.0, 0.25, 0.5, solid(C, 0x5b6b66)); rod.position.set(0, 6.3, 0); g.add(rod);
    var N = 44, ps = C.spheres(N, C.phong({ color: 0xffffff, shininess: 50 }), [10, 8]); g.add(ps);
    var P = [];
    for (i = 0; i < N; i++) {
      var sg = rnd() < 0.5 ? -1 : 1, o = { ph: rnd() * TAU, ph2: rnd() * TAU, ix: (rnd() - 0.5) * 2.0, iy: -1.3 + rnd() * 4.3, ox: sg * (2.4 + rnd() * 2.0), oy: -3.4 + rnd() * 6.6 };
      if (i < 4) { o.prot = true; o.ix = (i - 1.5) * 0.7; o.iy = 0.3 + (i % 2) * 1.6; } else if (i < 36) o.te = 0.9 + (i - 4) / 32 * 4.5; else o.te = 7.2 + (i - 36) / 8 * 3.2;
      P.push(o);
    }
    var l1 = dlab(C, 'DHFR 23.8 kDa stays inside', 0.8, '#00664a'); l1.position.set(-7.6, 3.2, 0.5); g.add(l1);
    var l2 = dlab(C, 'imidazole 68 Da crosses', 0.8, '#b06a14'); l2.position.set(7.6, 3.2, 0.5); g.add(l2);
    var l3 = dlab(C, '10 kDa membrane', 0.75, '#5d7b72'); l3.position.set(-5.9, 0.9, 0.5); g.add(l3);
    var l4 = dlab(C, 'schematic: 10 mL bag in 2 L, not to scale', 0.7, '#5d7b72', 1000); l4.position.set(0, -5.6, 0.5); g.add(l4);
    var tl = dlab(C, 'x', 0.75, '#00664a', 1500); tl.position.set(0, 7.7, 0.3); g.add(tl);
    var cl = dlab(C, 'imidazole in the bag: 143 mM', 0.7, '#b06a14', 900); cl.position.set(0, -6.7, 0.3); g.add(cl);
    var cur = '', cc = '';
    function tick(t) {
      var u = ((t % 14) + 14) % 14, i2;
      for (i2 = 0; i2 < N; i2++) {
        var o = P[i2], x, y, r = 0.1, col = 0xe58a2f;
        var ix = o.ix * 0.62 + 0.45 * Math.sin(1.3 * u + o.ph), iy = o.iy + 0.35 * Math.sin(1.1 * u + o.ph2);
        if (o.prot) { x = o.ix * 0.9 + 0.2 * Math.sin(0.8 * u + o.ph); y = o.iy + 0.2 * Math.sin(0.7 * u + o.ph2); r = 0.34; col = FOREST; }
        else {
          var q = seg(u, o.te, o.te + 0.8), ox = o.ox + 0.35 * Math.sin(1.0 * u + o.ph), oy = o.oy + 0.4 * Math.sin(0.9 * u + o.ph2);
          x = lerp(ix, ox, q); y = lerp(iy, oy, q);
          if (q > 0.01 && o.te < 6) r *= 1 - seg(u, 6.0, 6.5);
          if (q > 0.01 && o.te >= 6) r *= 1 - seg(u, 12.6, 13.3);
          if (q < 0.01 && o.te >= 6) r *= 1;
        }
        r *= seg(u, 0, 0.5) * (1 - (o.prot || o.te < 6 ? 0 : 0)); if (u > 13.3) r *= 1 - seg(u, 13.3, 14);
        ps.set(i2, x, y, 0.1 + 0.4 * Math.sin(o.ph), Math.max(r, 0.0001), col);
      }
      ps.done();
      var s = [[0, 'Start: 10 mL of pooled fractions in a bag, 2 L of cold buffer'], [0.9, 'Imidazole leaves by diffusion, DHFR is held back'], [6.0, 'Second 2 L of buffer, 1 to 2 h'], [12.6, 'DHFR is left in the storage buffer']], si = 0;
      while (si < s.length - 1 && u >= s[si + 1][0]) si++; if (s[si][1] !== cur) { cur = s[si][1]; tl.setText(cur); }
      var c = u < 5.6 ? 'imidazole in the bag: 143 mM at the start' : (u < 11.5 ? 'after change 1: 0.71 mM' : 'after change 2: 3.8 µM'); if (u < 0.9) c = 'imidazole in the bag: 143 mM'; else if (u < 5.6) c = 'equilibrating (12 to 16 h at 4 °C)'; if (c !== cc) { cc = c; cl.setText(c); }
    }
    tick(0);
    return { obj: g, r: 11.8, tick: tick, noSpin: true, fit: 3.0 };
  }
  LV3D.add('column_chromatography', function (C, m) {
    return m.mode === 'gel_filtration' ? colScene(C, m, true) : (m.mode === 'ni_site' ? niSite(C, m) : (m.mode === 'dialysis' ? dialysisScene(C, m) : colScene(C, m, false)));
  });

  /* ================================================================ serial_dilution
     modes: half (1:2 series in 8 tubes, 200 uL transfers, tube 8 diluent only, discard from tube 7; mo.top, mo.unit, mo.color),
            tenfold (1:10 series in 6 tubes, 100 uL into 900 uL). */
  function dilutionScene(C, m) {
    var T = C.T, g = new T.Group(), ten = m.mode === 'tenfold', NT = ten ? 6 : 8, V = m.vol || (ten ? 100 : 200), FAC = ten ? 10 : 2, top = m.top || (ten ? 1000 : 100), unit = m.unit || (ten ? 'µg/mL' : 'nM'), dye = hx(m.color || (ten ? '#d65a4f' : '#2c6fd0')), i, k;
    var SP = ten ? 2.3 : 2.0, X0 = -(NT - 1) * SP / 2, YB = -3.4, TH = 3.2;
    var bench = box(C, NT * SP + 3, 0.22, 2.4, solid(C, 0xdde9e3, 20)); bench.position.set(0, YB - 0.12, 0); g.add(bench);
    var tubes = [], cl = [], nl = [];
    for (i = 0; i < NT; i++) {
      var tb = tube(C, 0.62, TH, dye, 0.75); tb.g.position.set(X0 + i * SP, YB, 0); g.add(tb.g); tubes.push(tb);
      var n = dlab(C, '' + (i + 1), 0.8, '#2e3b36'); n.position.set(X0 + i * SP, YB - 0.9, 0.5); g.add(n);
      var c = dlab(C, 'x', 0.8, '#00664a', 330); c.position.set(X0 + i * SP, YB - 1.75, 0.5); g.add(c); cl.push(c);
    }
    var waste = box(C, 1.6, 1.0, 1.4, glassMat(C, 0.25)); waste.position.set(X0 + NT * SP + 0.3, YB + 0.5, 0); if (!ten) g.add(waste);
    var wl = dlab(C, 'waste', 0.5, '#5d7b72'); wl.position.set(waste.position.x, YB - 0.9, 0.5); if (!ten) g.add(wl);
    // pipette (simplified)
    var pip = new T.Group(), glass = glassMat(C, 0.3), white = solid(C, 0xf4f7f5, 60), tipG = new T.Group();
    var cone = cyl(C, 0.27, 0.085, 1.7, glass, 14); cone.position.y = 0.85; tipG.add(cone);
    var lgm = new T.CylinderGeometry(0.255, 0.07, 1, 12, 1, false); lgm.translate(0, 0.5, 0); var tlq = new T.Mesh(C.g(lgm), liqMat(C, dye, 0.8)); tipG.add(tlq); pip.add(tipG);
    var sh = cyl(C, 0.46, 0.26, 1.2, white, 16); sh.position.y = 2.2; pip.add(sh);
    var bd = cyl(C, 0.62, 0.46, 2.6, white, 20); bd.position.y = 4.1; pip.add(bd);
    var bn = cyl(C, 0.655, 0.655, 0.4, solid(C, KELLY), 20); bn.position.y = 4.3; pip.add(bn);
    var bt = cyl(C, 0.42, 0.42, 0.32, solid(C, FOREST), 18); bt.position.y = 5.6; pip.add(bt);
    var vl = dlab(C, V + ' µL', 0.6, '#00664a'); vl.position.set(0, 3.6, 0.7); pip.add(vl);
    g.add(pip);
    var tl = dlab(C, 'x', 0.78, '#00664a', 1600); tl.position.set(0, 7.2, 0.3); g.add(tl);
    var rl = dlab(C, ten ? 'each tube is 10 times more dilute: ' + V + ' µL + ' + 9 * V + ' µL' : 'each tube is half as concentrated as the one before', 0.8, '#5d7b72', 1300); rl.position.set(0, -6.9, 0.3); g.add(rl);
    var STEPS = ten ? NT - 1 : NT - 1, T0 = 1.3, DT = 1.8, P = T0 + STEPS * DT + 1.2, cur = '', lastTxt = [];
    function cstr(v) { return v >= 1000 ? Math.round(v) + '' : parseFloat(v.toPrecision(5)) + ''; }
    function conc(j) { return j === 0 ? 1 : (!ten && j === NT - 1 ? 0 : Math.pow(1 / FAC, j)); }
    var HOLD = 0.7, DIP = -1.55;
    function tick(t) {
      var u = ((t % P) + P) % P, s = u < T0 ? -1 : Math.min(STEPS - 1, Math.floor((u - T0) / DT)), v = s < 0 ? 0 : (u - T0 - s * DT) / DT, px, py, fill = 0, tipS = 1, k2, done = u >= T0 + STEPS * DT;
      var src = s, dst = s + 1, discard = !ten && s === NT - 2;   // for the half series the last step discards from tube 7 (index 6)
      if (!ten) { src = s; dst = s + 1; discard = (s === NT - 2); }
      var xs = X0 + (s < 0 ? 0 : src) * SP, xd = (discard ? waste.position.x : X0 + dst * SP);
      if (s < 0) { px = X0 - 0.2; py = HOLD + 1.2 * (1 - seg(u, 0, T0)); }
      else if (v < 0.15) { px = lerp(s === 0 ? X0 - 0.2 : xs, xs, seg(v, 0, 0.15)); py = HOLD; }
      else if (v < 0.3) { px = xs; py = lerp(HOLD, DIP, seg(v, 0.15, 0.3)); }
      else if (v < 0.45) { px = xs; py = DIP; fill = seg(v, 0.3, 0.45); }
      else if (v < 0.55) { px = xs; py = lerp(DIP, HOLD, seg(v, 0.45, 0.55)); fill = 1; }
      else if (v < 0.7) { px = lerp(xs, xd, seg(v, 0.55, 0.7)); py = HOLD; fill = 1; }
      else if (v < 0.8) { px = xd; py = lerp(HOLD, DIP + 0.1, seg(v, 0.7, 0.8)); fill = 1 - seg(v, 0.74, 0.8); }
      else if (v < 0.92) { px = xd; py = DIP + 0.1 + 0.55 * Math.abs(Math.sin((v - 0.8) / 0.12 * Math.PI * 2.5)); fill = 0.0; }
      else { px = xd; py = lerp(DIP + 0.1, HOLD, seg(v, 0.92, 1)); tipS = 1 - seg(v, 0.95, 1); }
      if (done) { px = lerp(xd, X0 - 0.2, seg(u, T0 + STEPS * DT, P - 0.3)); py = HOLD + 1.2 * seg(u, P - 1, P); fill = 0; tipS = 1; }
      if (s >= 0 && v < 0.12) tipS = seg(v, 0, 0.1);
      pip.position.set(px, py, 0); tipG.scale.setScalar(Math.max(tipS, 0.001)); tlq.scale.set(1, Math.max(fill * 1.5, 0.001), 1); tlq.visible = fill > 0.02;
      // tube liquid: source tubes lose 0.4 (200 uL), receiving tubes gain 0.4
      var nrec = ten ? NT - 1 : NT - 2;
      for (i = 0; i < NT; i++) {
        var sp = (s > i || done) ? 1 : (s === i ? seg(v, 0.3, 0.45) : 0), isSrc = i <= STEPS - 1;
        var rp = i >= 1 && i <= nrec ? ((s > i - 1 || done) ? 1 : (s === i - 1 ? seg(v, 0.7, 0.8) : 0)) : 0;
        var lev = (i === 0 ? 0.8 : 0.4) + 0.4 * rp - (isSrc ? 0.4 * sp : 0), c = i === 0 ? 1 : conc(i) * rp;
        tubes[i].set(lev, mix(0xf1f7f8, dye, Math.pow(clamp(c, 0, 1), 0.55)));
        var txt = i === 0 || rp > 0.99 ? cstr(top * conc(i)) + ' ' + unit : ((!ten && i === NT - 1 && done) ? '0 ' + unit + ' (diluent)' : '');
        if (lastTxt[i] !== txt) { lastTxt[i] = txt; cl[i].setText(txt || ' '); }
      }
      var st;
      if (s < 0) st = ten ? 'Six tubes: ' + 9 * V + ' µL diluent in tubes 2 to 6, the stock in tube 1' : 'Eight tubes: ' + V + ' µL diluent in tubes 2 to 8, ' + 2 * V + ' µL of the top solution in tube 1';
      else if (done) st = ten ? 'Each tube is 1:10 of the one before' : 'Every tube holds ' + V + ' µL; tube 8 is the blank';
      else if (!ten && discard) st = 'Mix tube 7, then discard ' + V + ' µL: all tubes hold ' + V + ' µL';
      else st = ten ? 'Transfer ' + V + ' µL from tube ' + (s + 1) + ' to ' + (s + 2) + ', mix, change the tip' : 'Transfer ' + V + ' µL from tube ' + (s + 1) + ' to ' + (s + 2) + ', mix 5 times, change the tip';
      if (st !== cur) { cur = st; tl.setText(st); }
    }
    tick(0);
    return { obj: g, r: ten ? 10.4 : 11.2, tick: tick, noSpin: true, fit: 3.0 };
  }
  LV3D.add('serial_dilution', dilutionScene);
})();
