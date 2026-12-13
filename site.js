(() => {
  "use strict";
  if (document.querySelector(".seascape")) {
    const part = location.hash.slice(1);
    const bio = ["profile","about","education-history","strengths","experience","method","skills"];
    if (bio.includes(part)) location.replace("about.html" + (part === "profile" ? "" : location.hash));
    if (["results","work","collection"].includes(part) || part.startsWith("gallery-")) {
      location.replace("work.html" + location.hash);
    }
    return;
  }
  const menu = document.querySelector(".menu");
  const nav = document.querySelector("#primary");
  function closeMenu() {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }
  menu.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
  });
  nav.addEventListener("click", closeMenu);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".mast")) closeMenu();
  });
  const progress = document.querySelector(".read-progress");
  let frame = 0;
  function paintHeader() {
    frame = 0;
    document.body.classList.toggle("scrolled", scrollY > 5);
    const range = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty("--read", range > 0 ? Math.min(1, Math.max(0,scrollY/range)) : 0);
  }
  function requestHeader() {
    if (!frame) frame = requestAnimationFrame(paintHeader);
  }
  paintHeader();
  window.addEventListener("scroll", requestHeader, {passive:true});
  window.addEventListener("resize", requestHeader);
  if (window.ResizeObserver) new ResizeObserver(requestHeader).observe(document.body);

  const search = document.getElementById("search");
  if (search) {
    const area = document.getElementById("area");
    const buttons = [...document.querySelectorAll("[data-type]")];
    const entries = [...document.querySelectorAll(".catalog li")];
    const clear = document.getElementById("clear-filter");
    let kind = "全部";
    const requested = new URLSearchParams(location.search).get("area");
    if ([...area.options].some((o) => o.value === requested))
      area.value = requested;
    function filter() {
      const query = search.value.trim().toLocaleLowerCase();
      let count = 0;
      entries.forEach((li) => {
        const show =
          (kind === "全部" || li.dataset.kind === kind) &&
          (!area.value || li.dataset.areas.split(" ").includes(area.value)) &&
          (!query || li.textContent.toLocaleLowerCase().includes(query));
        li.hidden = !show;
        if (show) count++;
      });
      document.getElementById("matches").textContent = count
        ? "共 " + count + " 个链接"
        : "没有找到匹配的公开资料。";
      clear.hidden = count > 0;
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.type === kind)),
      );
    }
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        kind = b.dataset.type;
        filter();
      }),
    );
    area.addEventListener("change", filter);
    search.addEventListener("input", filter);
    clear.addEventListener("click", () => {
      kind = "全部";
      area.value = "";
      search.value = "";
      filter();
      search.focus();
    });
    filter();
  }
})();

(() => {
  "use strict";
  document.querySelectorAll("[data-explorer]").forEach((explorer) => {
    const controls = [...explorer.querySelectorAll("[data-choice]")];
    const panels = [...explorer.querySelectorAll("[data-choice-panel]")];
    function select(index) {
      controls.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(i === index)),
      );
      panels.forEach((panel, i) => {
        panel.hidden = i !== index;
      });
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
        panels[index].animate(
          [
            { opacity: 0.5, transform: "translateY(4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 200 },
        );
      }
    }
    controls.forEach((button, i) => {
      button.addEventListener("click", () => select(i));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key))
          return;
        event.preventDefault();
        let next =
          (i + (event.key === "ArrowLeft" ? -1 : 1) + controls.length) %
          controls.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = controls.length - 1;
        select(next);
        controls[next].focus();
      });
    });
    select(0);
  });
})();

(() => {
  const track = document.querySelector(".collection-track");
  if (!track) return;
  const controls = document.querySelector(".rail-controls");
  const previous = controls.querySelector('[data-step="-1"]');
  const next = controls.querySelector('[data-step="1"]');
  const playback = controls.querySelector(".rail-playback");
  const region = track.closest(".libband");
  const cards = [...track.children];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function maxScroll() {
    return Math.max(0, track.scrollWidth - track.clientWidth);
  }
  function update() {
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= maxScroll() - 2;
    controls.hidden = maxScroll() < 3;
  }
  function slide(direction) {
    const start = track.getBoundingClientRect().left;
    const positions = cards.map(
      (card) => card.getBoundingClientRect().left - start + track.scrollLeft,
    );
    const left =
      direction > 0
        ? (positions.find((x) => x > track.scrollLeft + 3) ?? maxScroll())
        : (positions.reverse().find((x) => x < track.scrollLeft - 3) ?? 0);
    track.scrollTo({
      left: Math.min(maxScroll(), Math.max(0, left)),
      behavior: reduced.matches ? "instant" : "smooth",
    });
  }
  // Native scrolling handles touch and trackpads. Mouse drags settle on the nearest work.
  let gesture = null;
  let ignoreClick = false;
  track.addEventListener("dragstart", event => event.preventDefault());
  track.addEventListener("pointerdown", event => {
    ignoreClick = false;
    if (event.pointerType !== "mouse" || event.button !== 0 || event.ctrlKey || event.metaKey) return;
    gesture = {id:event.pointerId, x:event.clientX, left:track.scrollLeft, dragging:false};
  });
  track.addEventListener("pointermove", event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const distance = gesture.x - event.clientX;
    if (!gesture.dragging) {
      if (Math.abs(distance) < 7) return;
      gesture.dragging = true;
      track.classList.add("dragging");
      track.setPointerCapture(event.pointerId);
    }
    track.scrollLeft = gesture.left + distance;
  });
  function finishDrag(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const wasDragging = gesture.dragging;
    gesture = null;
    if (!wasDragging) return;
    ignoreClick = true;
    const left = track.scrollLeft;
    const origin = track.getBoundingClientRect().left;
    const positions = cards.map(card => Math.min(maxScroll(), left + card.getBoundingClientRect().left - origin));
    const nearest = positions.reduce((a,b) => Math.abs(a-left) <= Math.abs(b-left) ? a : b);
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    track.classList.remove("dragging");
    track.scrollTo({left:nearest,behavior:reduced.matches ? "instant" : "smooth"});
  }
  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  track.addEventListener("click", event => {
    if (ignoreClick && event.detail) {
      event.preventDefault();
      ignoreClick = false;
    }
  }, true);
  let playing = !reduced.matches;
  let inView = false;
  let hovering = false;
  let direction = 1;
  let timer;
  let delay = 1100;
  function spotlight() {
    const start = track.getBoundingClientRect().left;
    const first = cards.find(card => card.getBoundingClientRect().left >= start - 3);
    cards.forEach(card => card.classList.toggle("spotlight",card === first));
  }
  spotlight();
  track.addEventListener("scrollend",spotlight);
  function scheduleAdvance() {
    clearTimeout(timer);
    if (!playing || !inView || hovering || document.hidden || !maxScroll()) return;
    if (track.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) return;
    timer = setTimeout(() => {
      delay = 1750;
      if (track.scrollLeft >= maxScroll() - 2) direction = -1;
      if (track.scrollLeft <= 2) direction = 1;
      slide(direction);
      scheduleAdvance();
    }, delay);
  }
  function setPlaying(value) {
    playing = value;
    playback.textContent = value ? "Ⅱ" : "▶";
    playback.setAttribute("aria-label", value ? "暂停自动轮播" : "播放自动轮播");
    playback.title = playback.getAttribute("aria-label");
    scheduleAdvance();
  }
  playback.addEventListener("click", () => setPlaying(!playing));
  reduced.addEventListener("change", () => setPlaying(!reduced.matches));
  track.addEventListener("pointerenter", event => {
    hovering = event.pointerType === "mouse" || event.pointerType === "pen";
    scheduleAdvance();
  });
  track.addEventListener("pointerleave", () => {
    hovering = false;
    scheduleAdvance();
  });
  track.addEventListener("pointerdown", () => clearTimeout(timer));
  track.addEventListener("pointerup", scheduleAdvance);
  track.addEventListener("pointercancel",scheduleAdvance);
  region.addEventListener("focusin", scheduleAdvance);
  region.addEventListener("focusout", () => queueMicrotask(scheduleAdvance));
  track.addEventListener("scrollend", scheduleAdvance);
  document.addEventListener("visibilitychange", scheduleAdvance);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      scheduleAdvance();
    }, { threshold: 0.35 }).observe(track);
  }
  setPlaying(playing);
  previous.addEventListener("click", () => slide(-1));
  next.addEventListener("click", () => slide(1));
  track.addEventListener("scroll", update, { passive: true });
  track.addEventListener("keydown", (event) => {
    if (
      event.target !== track ||
      !["ArrowLeft", "ArrowRight"].includes(event.key)
    )
      return;
    event.preventDefault();
    slide(event.key === "ArrowRight" ? 1 : -1);
  });
  if (window.ResizeObserver) new ResizeObserver(update).observe(track);
  else window.addEventListener("resize", update);
  update();
})();

(() => {
  if (!("IntersectionObserver" in window)) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const nodes = document.querySelectorAll(
    [
      ".biography .jobs article",
      ".biography .traits article",
      ".school-list article",
      ".libband .headrow",
      ".collection-card",
      "#method .section-head",

      "#skills .section-head",
      ".art-cloud",

      ".page-detail .work-sample",
    ].join(","),
  );
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (
          !entry.isIntersecting ||
          !entry.target.getClientRects().length ||
          entry.target.closest("details:not([open]),[hidden]")
        )
          continue;
        const el = entry.target;
        el.classList.remove("reveal-pending");
        el.classList.add("inview");
        if (!reduced.matches)
          el.animate(
            [
              { opacity: 0.24, translate: "0 8px" },
              { opacity: 1, translate: "0 0" },
            ],
            {
              duration: 340,
              easing: "cubic-bezier(.22,.75,.2,1)",
            },
          );
        observer.unobserve(el);
      }
    },
    { threshold: 0, rootMargin: "0px 0px 24px 0px" },
  );
  nodes.forEach((el) => {
    el.classList.add("reveal-pending");
    observer.observe(el);
  });
  document.addEventListener(
    "toggle",
    (event) => {
      if (!event.target.matches("details[open]")) return;
      for (const el of event.target.querySelectorAll(".reveal-pending")) {
        observer.unobserve(el);
        observer.observe(el);
      }
    },
    true,
  );
})();

(() => {
  const rows = document.querySelectorAll(".metric-line");
  if (!rows.length || !window.IntersectionObserver) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (reduced.matches) continue;
      const values = [...entry.target.querySelectorAll("[data-count]")];
      const start = performance.now();
      function count(now) {
        let finished = true;
        values.forEach((label, index) => {
          const raw = label.dataset.count;
          const progress = reduced.matches ? 1 : Math.max(0, Math.min(1,(now-start-index*45)/620));
          finished &&= progress === 1;
          label.textContent = progress === 1 ? raw :
            (Number(raw)*(1-(1-progress)**3)).toFixed(raw.includes(".") ? 1 : 0);
        });
        if (!finished) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    }
  }, {threshold:.35});
  rows.forEach(row => observer.observe(row));
})();

(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  if (reduced.matches) return;
  const storageKey = "kathy-portfolio:painting";
  function frameOf(element) {
    const {left,top,width,height} = element.getBoundingClientRect();
    return {left,top,width,height};
  }
  const list = document.querySelector(".atlas");
  if (list) {
    list.addEventListener("click", event => {
      const link = event.target.closest(".preview a, .direction-title");
      if (!link || event.button || event.defaultPrevented || event.metaKey ||
          event.ctrlKey || event.shiftKey || event.altKey) return;
      const bounds = frameOf(document.querySelector(".studies"));
      if (bounds.top < 0 || bounds.top + bounds.height > innerHeight) return;
      const visible = document.querySelector(".studies img.active");
      if (!visible || !link.href.endsWith(visible.classList[0].slice(6)+".html")) return;
      try {
        sessionStorage.setItem(storageKey, JSON.stringify({
          to:link.href, time:Date.now(), bounds, viewport:innerWidth
        }));
      } catch { /* Local storage is optional. */ }
    });
    return;
  }
  const art = document.querySelector(".frontispiece figure img");
  if (!art) return;
  let source;
  try {
    source = JSON.parse(sessionStorage.getItem(storageKey));
    sessionStorage.removeItem(storageKey);
  } catch { return; }
  if (source?.to !== location.href || Date.now()-source.time > 3500 ||
      source.viewport !== innerWidth || !source.bounds?.width) return;
  const arrived = performance.now();
  Promise.all([art.decode(), document.fonts.ready]).then(() => {
    if (reduced.matches || performance.now()-arrived > 600 || scrollY > 4) return;
    const preview = art.cloneNode(false);
    preview.removeAttribute("style");
    preview.alt = "";
    preview.setAttribute("aria-hidden","true");
    preview.className = "painting-flight";
    const style = getComputedStyle(art);
    preview.style.objectPosition = style.objectPosition;
    art.style.animation = "none";
    const destination = frameOf(art);
    const first = source.bounds;
    const rect = ({left,top,width,height}) => ({
      left:left+"px", top:top+"px",width:width+"px",height:height+"px",
    });
    document.body.append(preview);
    art.style.visibility = "hidden";
    const animation = preview.animate([rect(first),rect(destination)],{
      duration:360, easing:"cubic-bezier(.22,.75,.2,1)", fill:"both",
    });
    function finish() {
      preview.remove();
      art.style.visibility = "";
      window.removeEventListener("pagehide",finish);
      window.removeEventListener("scroll",finish);
    }
    animation.finished.then(finish,finish);
    window.addEventListener("pagehide",finish,{once:true});
    window.addEventListener("scroll",finish,{once:true,passive:true});
  }).catch(() => {});
})();

// Stable desktop index, with the same descriptions expanding inline on touch screens.
(() => {
  const list = document.querySelector(".index-list");
  if (!list) return;
  const entries = [...list.children];
  const studies = document.querySelector(".studies");
  const photos = [...studies.children];
  const desktop = matchMedia("(min-width:761px)");
  const hover = matchMedia("(hover:hover) and (pointer:fine)");
  const previewBox = document.createElement("div");
  previewBox.className = "study-notes";
  const plates = entries.map(row => row.querySelector(".preview"));
  const buttons = entries.map(row => row.querySelector(".expand-direction"));
  const titles = entries.map(row => row.querySelector(".direction-title"));
  list.after(previewBox);
  let active = 0;
  let pending;
  function select(index) {
    clearTimeout(pending);
    active = index;
    buttons.forEach((button,i) => {
      const chosen = i === index;
      entries[i].classList.toggle("chosen",chosen);
      button.setAttribute("aria-expanded", String(chosen));
      photos[i].classList.toggle("active", chosen || (index < 0 && i === 0));
      plates[i].inert = !chosen;
      plates[i].classList.toggle("selected",chosen);
    });
  }
  function layout() {
    plates.forEach((plate,index) => (desktop.matches ? previewBox : entries[index]).append(plate));
    select(Math.max(0,active));
  }
  function restore() {
    const index = entries.findIndex(row => "#" + row.id === location.hash);
    if (index >= 0) select(index);
  }
  buttons.forEach((button,index) => {
    const title = titles[index];
    title.addEventListener("focus", () => {
      if (desktop.matches && title.matches(":focus-visible")) select(index);
    });
    title.addEventListener("pointerenter", event => {
      if (hover.matches && desktop.matches && event.pointerType === "mouse" &&
          !previewBox.contains(document.activeElement)) {
        clearTimeout(pending);
        pending = setTimeout(() => select(index), 100);
      }
    });
    title.addEventListener("pointerleave", () => clearTimeout(pending));
    title.addEventListener("keydown", event => {
      if (!["ArrowDown","ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      const next = (index+(event.key === "ArrowDown" ? 1 : -1)+titles.length)%titles.length;
      titles[next].focus();
    });
    button.addEventListener("click", () => {
      const collapse = !desktop.matches && index === active;
      select(collapse ? -1 : index);
      if (!desktop.matches) {
        const hash = collapse ? "#work" : "#"+entries[index].id;
        try { history.replaceState(history.state, "", hash); } catch { /* Local URL restrictions. */ }
        if (!collapse) {
          const row = entries[index];
          const reveal = () => {
            if (active !== index) return;
            const bounds = row.getBoundingClientRect();
            if (bounds.top < 65 || bounds.bottom > innerHeight) row.scrollIntoView({block:"nearest"});
          };
          setTimeout(reveal, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 310);
        }
      }
    });
    button.addEventListener("keydown", event => {
      if (!["ArrowDown","ArrowUp"].includes(event.key)) return;
      event.preventDefault();
      const offset = event.key === "ArrowDown" ? 1 : -1;
      buttons[(index+offset+buttons.length)%buttons.length].focus();
    });
  });
  restore();
  layout();
  list.classList.add("ready");
  studies.classList.add("ready");
  desktop.addEventListener("change",layout);
  window.addEventListener("hashchange", restore);
})();

(() => {
  const nav = document.querySelector(".bio-nav");
  if (!nav) return;
  const links = [...nav.children];
  const marker = document.createElement("i");
  marker.setAttribute("aria-hidden", "true");
  nav.append(marker);
  const sections = links.map(a => document.querySelector(a.hash));
  function positionMarker(link) {
    marker.style.transform = "translate(" + link.offsetLeft + "px," + link.offsetTop + "px)";
    marker.style.width = link.offsetWidth + "px";
    marker.style.height = link.offsetHeight + "px";
  }
  if (window.ResizeObserver) {
    const watch = new ResizeObserver(() => positionMarker(links[current] || links[0]));
    links.forEach(link => watch.observe(link));
    watch.observe(nav);
  }
  
  let current = -1;
  let frame = 0;
  function sync() {
    frame = 0;
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < innerHeight*.37) index = i;
    });
    if (index === current) return;
    current = index;
    links.forEach((link,i) => {
      if (index === i) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    });
    const link = links[index];
    positionMarker(link);
    if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth)/2;
  }
  sync();
  window.addEventListener("scroll", () => {
    if (!frame) frame = requestAnimationFrame(sync);
  }, {passive:true});
})();

// The painterly highlights follow the ocean, including when the artwork is cropped.
(() => {
  const canvas = document.querySelector(".tide");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const art = document.querySelector(".sea-art");
  const control = document.querySelector(".still");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const glints = Array.from({length:230}, () => ({
    x:Math.random(), y:.647+Math.random()*.22, phase:Math.random()*Math.PI*2,
    speed:1+Math.random()*1.6, size:.002+Math.random()*.008,
  })).filter(p => p.y < .97 - .32*Math.pow(p.x,2) && (p.x<.62 || p.y>.68));
  let box;
  let time = 0;
  let lastFrame = 0;
  let frame;
  let paused = reduced.matches;
  const pointer = {x:-500,y:-500};
  function resize() {
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = Math.round(canvas.clientWidth*ratio);
    canvas.height = Math.round(canvas.clientHeight*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    box = art.getBoundingClientRect();
    draw();
  }
  function draw() {
    ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
    const {width,height,left,top} = box;
    ctx.fillStyle = "#fff9d9";
    for(const light of glints) {
      const wave = time*light.speed+light.phase;
      const x = left + width*light.x + Math.cos(wave)*3;
      const y = top + height*light.y + Math.sin(wave)*1.5;
      const wind = Math.max(0,1-Math.hypot(pointer.x-x,pointer.y-y)/110);
      const intensity = Math.max(0,Math.sin(wave))**4;
      ctx.globalAlpha = Math.min(.95, intensity*(.66+wind));
      ctx.beginPath();
      ctx.ellipse(x,y,width*light.size*(.38+.6*intensity+wind),.45+intensity*.8,-.11,0,Math.PI*2);
      ctx.fill();
    }
    ctx.strokeStyle = "#223e50";
    ctx.lineCap = "round";
    ctx.globalAlpha = .76;
    // A loose group, with slightly different wingbeats and gliding intervals.
    const compact = canvas.clientWidth/canvas.clientHeight < 1.2;
    for (let i=0;i<3;i++) {
      const scale = Math.min(1.25,Math.max(.5,width/1500)) * [1,.72,.54][i];
      const flap = Math.sin(time*3.6+i)*Math.pow(Math.max(0,Math.cos(time*.83+i)),2);
      const x = canvas.clientWidth * (compact ? .77 : .536) + (Math.sin(time*.24)*30+i*33)*scale;
      const y = canvas.clientHeight * (compact ? .109 : .20) + ([2,-22,8][i]+Math.sin(time*.53+i)*6)*scale;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(scale,scale);
      ctx.rotate(-.14+Math.sin(time*.52+i)*.13);
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-12,-5-6*flap);
      ctx.quadraticCurveTo(-5,-6,0,0);
      ctx.quadraticCurveTo(4,-6,12,-5-6*flap);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    if (now-lastFrame >= 32) {
      time += Math.min(55,now-lastFrame)/1000;
      lastFrame = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(frame);
    control.classList.toggle("paused",paused);
    control.title = paused ? "播放画面动效" : "暂停画面动效";
    control.setAttribute("aria-label",control.title);
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick);
  }
  control.addEventListener("click", () => {paused = !paused;playback()});
  reduced.addEventListener("change", () => {paused = reduced.matches;playback()});
  window.addEventListener("pointermove", event => {
    pointer.x=event.clientX;
    pointer.y=event.clientY;
  }, {passive:true});
  document.addEventListener("visibilitychange",playback);
  window.addEventListener("resize",resize);
  resize();
  playback();
})();
