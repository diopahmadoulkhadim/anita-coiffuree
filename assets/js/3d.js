// Effets 3D d'ANITA COIFFURE : carrousel, cartes inclinables, tresse.
(() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Carrousel 3D */
  document.querySelectorAll(".ring").forEach(ring => {
    const stage = ring.querySelector(".ring-stage");
    const wheel = ring.querySelector(".ring-wheel");
    const cards = [...wheel.children];
    const step = 360 / cards.length;
    let angle = 0, target = 0, radius = 0, startX = null, startAngle = 0, moved = 0, paused = false, visible = false;

    const layout = () => {
      radius = (cards[0].offsetWidth / 2) / Math.tan(Math.PI / cards.length) + 24;
      cards.forEach((c, i) => c.style.transform = `rotateY(${i * step}deg) translateZ(${radius}px)`);
    };
    const draw = () => {
      wheel.style.transform = `translateZ(${-radius}px) rotateY(${angle}deg)`;
      cards.forEach((c, i) => {
        const facing = Math.cos((i * step + angle) * Math.PI / 180);
        c.style.filter = `brightness(${0.35 + 0.65 * Math.max(0, facing)})`;
        c.tabIndex = facing > 0.5 ? 0 : -1;
      });
    };
    const tick = () => {
      if (visible) {
        if (!paused && startX === null && !reduced) target -= 0.08;
        angle += (target - angle) * (reduced ? 1 : 0.1);
        draw();
      }
      requestAnimationFrame(tick);
    };

    stage.addEventListener("pointerdown", e => { startX = e.clientX; startAngle = target; moved = 0; });
    window.addEventListener("pointermove", e => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      moved = Math.max(moved, Math.abs(dx));
      target = startAngle + dx * 0.3;
    });
    const release = () => {
      if (startX !== null && moved > 6) target = Math.round(target / step) * step;
      startX = null;
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    ring.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") paused = true; });
    ring.addEventListener("pointerleave", () => paused = false);
    ring.addEventListener("focusin", () => paused = true);
    ring.addEventListener("focusout", () => paused = false);

    ring.querySelectorAll("[data-ring]").forEach(b => b.addEventListener("click", () => {
      target = (Math.round(target / step) - Number(b.dataset.ring)) * step;
    }));
    cards.forEach((card, i) => {
      card.addEventListener("focus", () => {
        if (card.matches(":focus-visible")) target = -i * step + Math.round((target + i * step) / 360) * 360;
      });
      card.addEventListener("click", () => {
        if (moved > 6) return;
        const img = card.querySelector("img"), big = document.getElementById("galleryModalImage");
        const modalElement = document.getElementById("galleryModal");
        if (!window.bootstrap || !modalElement || !big) return;
        big.src = img.src; big.alt = img.alt;
        bootstrap.Modal.getOrCreateInstance(modalElement).show();
      });
    });

    new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(ring);
    window.addEventListener("resize", () => { layout(); draw(); });
    layout(); draw(); tick();
  });

  /* Cartes inclinables (souris uniquement) */
  if (!reduced && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".service-card, .testimonial, .value-card, .image-frame img").forEach(el => {
      el.classList.add("tilt");
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(800px) rotateX(${-y * 9}deg) rotateY(${x * 9}deg) translateZ(8px)`;
      });
      el.addEventListener("pointerleave", () => el.style.transform = "");
    });
  }

  /* Parallaxe de la bannière */
  const hero = document.querySelector(".hero"), heroScene = document.querySelector(".hero-scene");
  if (hero && heroScene && !reduced) {
    hero.addEventListener("pointermove", e => {
      if (e.pointerType !== "mouse") return;
      const r = hero.getBoundingClientRect();
      heroScene.style.setProperty("--mx", (e.clientX - r.left) / r.width - 0.5);
      heroScene.style.setProperty("--my", (e.clientY - r.top) / r.height - 0.5);
    });
  }

  /* Tresse 3D */
  const host = document.querySelector(".braid-stage");
  if (!host) return;

  import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js").then(THREE => {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
    scene.add(new THREE.HemisphereLight(0xfff0e0, 0x3a0616, 1.3));
    [[0xfff2df, 3, 4, 3, 6], [0xff3d72, 4, -5, 1, -2], [0xe3b266, 3, 5, -2, -3]].forEach(([color, power, x, y, z]) => {
      const light = new THREE.DirectionalLight(color, power);
      light.position.set(x, y, z);
      scene.add(light);
    });

    const braid = new THREE.Group();
    const tilt = new THREE.Group();
    tilt.rotation.z = -0.12;
    tilt.add(braid);
    scene.add(tilt);

    const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const hair = [mat(0x1c0d0a, 0.42), mat(0x2b130d, 0.38), mat(0x120807, 0.5)];
    const wineHair = mat(0xa3123f, 0.35);
    const goldHair = mat(0xe3b266, 0.3, 0.7);

    // Tresse à trois mèches : chaque mèche suit une trajectoire en huit.
    const TOP = 3.3, LENGTH = 6.2, TURNS = 4;
    const taper = u => 1 - 0.55 * Math.pow(u, 3);
    const centre = (k, u) => {
      const t = u * TURNS * Math.PI * 2 + k * Math.PI * 2 / 3;
      return new THREE.Vector3(0.52 * Math.sin(t) * taper(u), TOP - u * LENGTH, 0.24 * Math.sin(2 * t) * taper(u));
    };

    const FIBRES = 22;
    for (let k = 0; k < 3; k++) {
      for (let f = 0; f < FIBRES; f++) {
        const r = 0.235 * Math.sqrt((f + 0.5) / FIBRES), phase = f * 2.39996;
        const points = [];
        for (let i = 0; i <= 160; i++) {
          const u = i / 160, p = centre(k, u), a = phase + u * 26;
          p.x += Math.cos(a) * r * taper(u);
          p.z += Math.sin(a) * r * taper(u);
          points.push(p);
        }
        const material = f === 19 ? (k === 1 ? goldHair : wineHair) : hair[(f + k) % 3];
        braid.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 220, 0.048, 5), material));
      }
    }

    // Anneaux et perles dorés
    const gold = mat(0xe8b965, 0.22, 0.85);
    const ring = (y, radius) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.07, 14, 48), gold);
      m.rotation.x = Math.PI / 2; m.position.y = y; braid.add(m);
    };
    ring(TOP, 0.62); ring(TOP - LENGTH, 0.3); ring(TOP - LENGTH - 0.17, 0.27);
    const bead = new THREE.SphereGeometry(0.085, 20, 16);
    [[0, 0.16], [2, 0.35], [1, 0.52], [0, 0.68], [2, 0.83]].forEach(([k, u]) => {
      const m = new THREE.Mesh(bead, gold);
      m.position.copy(centre(k, u));
      m.position.z += 0.27 * taper(u);
      braid.add(m);
    });
    // Pointes libres
    for (let f = 0; f < 36; f++) {
      const a = f * 2.39996, r = Math.sqrt(f / 36), y = TOP - LENGTH - 0.2;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * r * 0.2, y, Math.sin(a) * r * 0.2),
        new THREE.Vector3(Math.cos(a) * r * 0.34, y - 0.35, Math.sin(a) * r * 0.34),
        new THREE.Vector3(Math.cos(a) * r * 0.55, y - 0.65 - (f % 5) * 0.05, Math.sin(a) * r * 0.55)
      ]);
      braid.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.018, 4), hair[f % 3]));
    }
    braid.position.y = 0.35;

    // Poussière d'or
    const dot = document.createElement("canvas");
    dot.width = dot.height = 64;
    const ctx = dot.getContext("2d"), glow = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    glow.addColorStop(0, "rgba(255,236,190,1)");
    glow.addColorStop(0.3, "rgba(240,190,100,.7)");
    glow.addColorStop(1, "rgba(240,190,100,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 64, 64);
    const positions = [];
    for (let i = 0; i < 260; i++) positions.push((Math.random() - 0.5) * 11, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 6);
    const dust = new THREE.Points(
      new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(positions, 3)),
      new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), size: 0.13, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    scene.add(dust);

    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = Math.max(14, 6 / camera.aspect);
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };
    new ResizeObserver(resize).observe(host);

    let spin = 0.5, drag = null, speed = 0, visible = true;
    host.addEventListener("pointerdown", e => { drag = e.clientX; host.setPointerCapture(e.pointerId); });
    host.addEventListener("pointermove", e => {
      if (drag === null) return;
      speed = (e.clientX - drag) * 0.01;
      spin += speed; drag = e.clientX;
      if (reduced) { braid.rotation.y = spin; renderer.render(scene, camera); }
    });
    const stop = () => drag = null;
    host.addEventListener("pointerup", stop);
    host.addEventListener("pointercancel", stop);
    new IntersectionObserver(([e]) => visible = e.isIntersecting).observe(host);

    braid.rotation.y = spin;
    resize();
    let start = null;
    if (!reduced) renderer.setAnimationLoop(time => {
      if (!visible) return;
      // Entrée : la tresse descend en tournoyant
      start ??= time;
      const left = Math.pow(1 - Math.min(1, (time - start) / 1800), 3);
      tilt.position.y = left * 8;
      dust.rotation.y = time * 0.00006;
      dust.position.y = Math.sin(time * 0.0004) * 0.25;
      if (drag === null) { spin += 0.005 + speed; speed *= 0.93; }
      braid.rotation.y = spin + window.scrollY * 0.004 + left * 7;
      renderer.render(scene, camera);
    });
  }).catch(() => {
    host.querySelector("canvas")?.remove();
    host.classList.add("no-3d");
  });
})();
