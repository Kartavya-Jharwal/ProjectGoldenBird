import {arbor} from "./arbor.js";
import {collections, edges, byId, noteKey, sourceLink} from "./resources.js";
export function graph(view, nodes, office) {
  const kinds = ["internal", "external", "shortcut"];
  view.innerHTML = `<div class="intro">
    <h1>Angan</h1>
    <p>Sources, readings and family records branch as a knowledge tree. Tree mode gathers them into an arborescence that converges on the family constitution at the centre.</p>
  </div>
  <div class="workspace">
  <section class="map" aria-label="Family connections">
    <div class="graph-tools">
      <button id="settings" aria-expanded="false" aria-controls="inspector">Settings &#8964;</button>
      <input aria-label="Find a node" placeholder="Search" type="search">
      <button id="browse" aria-expanded="false">Index</button><div class="modes"><button id="lake" aria-pressed="true">Network</button><button id="threads" aria-pressed="false">Threads</button><button id="focus" aria-pressed="false" title="Arborescence converging on the constitution">Tree</button></div>
    </div>
    <div id="thread-stage"><canvas id="net" aria-label="Angan graph"></canvas><div id="labels"></div></div>
    <div class="zoom"><output></output><button aria-label="Zoom out">&minus;</button><button>Fit</button><button aria-label="Zoom in">+</button></div>
    <aside id="inspector" hidden></aside>
  </section>
  <section hidden class="library" aria-label="Resource index"></section>
  </div>
  <footer>Graph adapted from Nirmana</footer>`;
  const $ = selector => view.querySelector(selector);
  const stage = $("#thread-stage");
  const canvas = $("#net");
  const ctx = canvas.getContext("2d");
  const panel = $("aside");
  const search = $("input");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const config = {Gravity: 35, Repulsion: 45, Distance: 55, Labels: 48};
  const enabled = new Set(kinds);
  let focus = false, zoom = 1, dx = 0, dy = 0, selected, drag;
  let width, height, start = -Infinity;

  let visible = nodes, strands = edges;
  let angle = 0;
  const output = $("output");
  const palette = getComputedStyle(stage);
  let gold, muted;
  function refreshColors() {
    gold = palette.getPropertyValue("--garden-gold");
    muted = palette.getPropertyValue("--garden-wire");
  }
  refreshColors();
  new MutationObserver(refreshColors).observe(document.documentElement, {attributes:true});
  const charter = byId.get("charter");
  const outputCount = () => {
    output.textContent = visible.length + " resources · " + strands.length + " links";
  };
  outputCount();

  const library = $(".library");
  function browse(open) {
    library.hidden = !open;
    $("#browse").setAttribute("aria-expanded", String(open));
  }
  $("#browse").onclick = () => browse(library.hidden);
  const groups = [
    ["The Family Business Field", n => n.volume],
    ["Family collections", n => n.hub],
    ["Research and practice", n => n.collection === "Research" || n.collection === "Practice"],
    ["Law and jurisprudence", n => n.collection === "Law"],
    ["Curriculum", n => n.week && !n.url],
    ["Constitution", n => n.clause || n === charter],
    ["Family records", n => n.id.startsWith("entry-")],
    ["Source notes", n => n.id.startsWith("source-")],
    ["Office workspaces", n => n.kind === "shortcut"]
  ];
  function index(matches) {
    library.innerHTML = "<h2>Resource index</h2>";
    for (const [title, test] of groups) {
      const items = matches.filter(test);
      if (!items.length) continue;
      const section = document.createElement("details");
      section.innerHTML = `<summary>${title}<small>${items.length}</small></summary>`;
      section.ontoggle = () => {
        if (!section.open || section.childElementCount > 1) return;
        for (const n of items) {
          const button = document.createElement("button");
          const meta = n.url ? n.region + " · " + n.author : n.owner || n.year;
          button.innerHTML = (meta ? "<small>" + meta + "</small>" : "") + n.title;
          button.onclick = () => {
            inspect(n);
            $(".map").scrollIntoView({block:"nearest"});
          };
          section.append(button);
        }
      };
      library.append(section);
      section.open = Boolean(search.value.trim()) && library.children.length === 2;
    }
    if (!matches.length) library.append("No matching resources.");
  }

  function show(html) {
    $(".map").style.setProperty("--panel-top", $(".graph-tools").offsetHeight + "px");
    panel.hidden = false;
    panel.innerHTML = '<button class="close" aria-label="Close">×</button>' + html;
    panel.scrollTop = 0;
    $(".close").onclick = close;
  }
  function close() {
    $("#settings").setAttribute("aria-expanded","false");
    panel.hidden = true;
    selected = null;
    nodes.forEach(n => n.dot.classList.remove("outside-local"));
  }
  function inspect(node) {
    if (node.dot.hidden) {
      search.value = "";
      enabled.add(node.kind);
      filter();
    }
    $("#settings").setAttribute("aria-expanded","false");
    selected = node;
    if (!width) return requestAnimationFrame(() => inspect(node));
    dx = (width > 760 ? 160 : 0) - (node.screenX ?? node.x) * zoom * width * .46;
    dy = -(node.screenY ?? node.y) * zoom * height * .46;
    const href = sourceLink(node,office);
    const origin = node.url ? node.journal || node.author : node.owner || "Family office";
    show(`<small>${node.url ? node.region : node.year || node.kind} / ${origin}</small><h2>${node.title}</h2><p>${node.text}</p>
      <p class="excerpt"></p>
      <p><a class="action" href="record.html?id=${node.id}">Expand note →</a></p>
      <a target="_blank" rel="noopener" href="${href}">${node.volume ? "Read section" : node.url ? "Read original" : node.route ? "Open workspace" : node.kind === "internal" && node.week ? "Open week" : "Family archive"} ↗</a>
      ${node.article ? `<p><a href="archive.html?article=${node.article}">Records under Article ${node.article}</a></p>` : ""}
      <h3>Connected resources</h3><div class="related"></div>`);
    $(".excerpt").textContent = localStorage.getItem(noteKey(node)) || "";
    const related = [...node.neighbors].sort((a,b) => Number(Boolean(b.url))-Number(Boolean(a.url)));
    const local = new Set([node, ...related]);
    nodes.forEach(n => { n.dot.classList.toggle("outside-local", !local.has(n)); });
    related.forEach(other => {
      const link = document.createElement("button");
      link.textContent = other.url ? other.region + " / " + other.title : other.title;
      link.onclick = () => inspect(other);
      $(".related").append(link);
    });
  }

  nodes.forEach((node, i) => {
    const dot = document.createElement("button");
    dot.dataset.id = node.id;
    dot.className = "dot " + node.kind;
    dot.innerHTML = "<span>" + node.title + "</span>";
    dot.setAttribute("aria-label", node.title);
    dot.onclick = () => inspect(node);
    $("#labels").append(dot);
    const category = node.url ? (node.collection !== "Law" ? "paper" : "case")
      : node.clause || node === charter ? "rule" : node.route ? "link"
      : node.week || node.hub ? "study" : node.root ? "entry" : "link";
    dot.style.color = "var(--garden-" + category + ")";
    const phase = i*2.399963;
    node.heightSeed = (i*.754877666)%1;
    const group = node.group ?? (node.article || 1)-1;
    const direction = group * 2.399963;
    const radius = .16 + ((group*.414214)%1)**1.35*.69;
    const scatter = .026 + .36*((i*.754877)%1)**3;
    const x = radius*Math.cos(direction) + scatter*Math.cos(phase);
    const y = radius*Math.sin(direction) + scatter*Math.sin(phase);
    Object.assign(node, {dot, phase, x, y, home:[x,y], vx:0, vy:0});
    const weight = Math.min(1.55, .12 + Math.sqrt(node.neighbors.length)*.069);
    dot.style.setProperty("--weight", weight);
  });
  function measure() {
    for (const n of nodes) {
      if (n.dot.hidden) continue;
      n.size = n.dot.offsetWidth;
      n.labelWidth = n.dot.firstChild.offsetWidth;
    }
  }
  measure();

  function filter() {
    if (selected) close();
    fit();
    const query = search.value.trim().toLowerCase();
    const matches = nodes.filter(n => enabled.has(n.kind) &&
      [n.title,n.text,query && localStorage.getItem(noteKey(n)),n.owner,n.event,n.year,n.region,n.collection,n.author,n.journal,n.article && "Article "+n.article,collections[n.group]?.title]
        .join(" ").toLowerCase().includes(query));
    index(matches);
    const context = new Set(matches);
    if (query) for (const n of matches) for (const other of n.neighbors) {
      if (enabled.has(other.kind)) context.add(other);
    }
    nodes.forEach(n => { n.dot.hidden = !context.has(n); });
    measure();
    visible = nodes.filter(n => !n.dot.hidden);
    strands = edges.filter(([a,b]) => !a.dot.hidden && !b.dot.hidden);
    outputCount();
  }
  search.oninput = () => { browse(true); filter(); };
  search.onkeydown = e => {
    if (e.key === "Enter") library.querySelector("button")?.click();
  };
  $("#settings").onclick = () => {
    if ($("#settings").getAttribute("aria-expanded") === "true") return close();
    selected = null;
    nodes.forEach(n => n.dot.classList.remove("outside-local"));
    $("#settings").setAttribute("aria-expanded","true");
    show("<h2>Graph settings</h2>" + kinds.map(k =>
      `<label class="${k}"><input type="checkbox" value="${k}" ${enabled.has(k) ? "checked" : ""}> ${k}</label>`).join("") +
      Object.entries(config).map(([name,value]) =>
        `<label>${name}<input type="range" name="${name}" value="${value}"></label>`).join(""));
    panel.querySelectorAll("input").forEach(input => input.oninput = () => {
      if (input.type === "range") {
        config[input.name] = Number(input.value);
        if (reduced.matches && !focus) for (let step=0;step<40;step++) simulate();
      }
      else {
        if (input.checked) enabled.add(input.value);
        else enabled.delete(input.value);
        filter();
      }
    });
  };

  function fit() { zoom = 1; dx = dy = 0; }
  function scale(factor, x=0, y=0) {
    const next = Math.max(.4, Math.min(8, zoom * factor));
    dx = x + (dx-x)*next/zoom;
    dy = y + (dy-y)*next/zoom;
    zoom = next;
  }
  $(".zoom").onclick = e => {
    if (e.target.tagName !== "BUTTON") return;
    if (e.target.textContent === "Fit") fit();
    else scale(e.target.textContent === "+" ? 1.2 : 1/1.2);
  };
  stage.onwheel = e => {
    e.preventDefault();
    const rect = stage.getBoundingClientRect();
    scale(Math.exp(-e.deltaY*.0015), e.clientX-rect.left-width/2, e.clientY-rect.top-height/2);
  };
  document.addEventListener("pointerdown", event => {
    if (!panel.hidden && !event.target.closest("aside, #settings, .modes, .dot")) close();
  });
  const pointers = new Map();
  let pinchDistance = 0;
  function pinch() {
    const [a,b] = pointers.values();
    return Math.hypot(a.x-b.x, a.y-b.y);
  }
  stage.onpointerdown = e => {
    pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (pointers.size === 2) {
      drag = null;
      pinchDistance = pinch();
      stage.setPointerCapture(e.pointerId);
      return;
    }
    if (e.target.closest("button")) return;
    drag = {x:e.clientX-dx, y:e.clientY-dy, dx, dy};
    stage.setPointerCapture(e.pointerId);
  };
  stage.onpointermove = e => {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, {x:e.clientX, y:e.clientY});
    if (pointers.size === 2) {
      const distance = pinch();
      if (pinchDistance) scale(distance/pinchDistance);
      pinchDistance = distance;
      return;
    }
    if (drag) { dx = e.clientX-drag.x; dy = e.clientY-drag.y; }
  };
  stage.onpointerup = stage.onpointercancel = stage.onlostpointercapture = e => {
    if (e.type === "pointerup" && drag && Math.hypot(dx-drag.dx,dy-drag.dy)<4) {
      const rect = stage.getBoundingClientRect();
      let nearest, best = e.pointerType === "touch" ? 17 : 8;
      for (const n of visible) {
        const d = Math.hypot(e.clientX-rect.left-n.left,e.clientY-rect.top-n.top);
        if (n.spread>.1 && d < best) { best=d; nearest=n; }
      }
      if (nearest) inspect(nearest);
    }
    pointers.delete(e.pointerId);
    drag = null;
  };
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") close();
    if (e.target.tagName === "INPUT") return;
    if (e.key === "ArrowUp") dy += 30;
    if (e.key === "ArrowDown") dy -= 30;
    if (e.key === "ArrowLeft") dx += 30;
    if (e.key === "ArrowRight") dx -= 30;
    if (e.key === "+") scale(1.2);
    if (e.key === "-") scale(1/1.2);
  });

  const tree = arbor(nodes,edges,charter);
  let mode = "lake", initialBlend = 0, currentBlend = 0, threadMix = 0, fromThreads = 0;
  $(".modes").onclick = event => {
    if (event.target.tagName !== "BUTTON" || event.target.id === mode) return;
    initialBlend = currentBlend;
    fromThreads = threadMix;
    mode = event.target.id;
    focus = mode !== "lake";
    start = performance.now();
    opened = -Infinity;
    for (const n of nodes) n.from = [n.screenX ?? n.x,n.screenY ?? n.y];
    for (const button of $(".modes").children) button.setAttribute("aria-pressed",String(button.id === mode));
    stage.classList.toggle("focused",focus);
    stage.classList.toggle("filaments",mode === "threads");
  };

  // A spatial grid bounds repulsion work to adjacent cells.
  function simulate() {
    const grid = new Map();
    const cell = .13;
    for (const n of nodes) {
      const key = Math.floor(n.x/cell)*100 + Math.floor(n.y/cell);
      if (!grid.has(key)) grid.set(key, []);
      grid.get(key).push(n);
    }
    for (const n of nodes) {
      if (n === charter) { n.x = n.y = 0; continue; }
      const gravity = .009 + config.Gravity*.00065;
      n.vx += (n.home[0]-n.x)*gravity;
      n.vy += (n.home[1]-n.y)*gravity;
      const key = Math.floor(n.x/cell)*100 + Math.floor(n.y/cell);
      for (const offset of [-101,-100,-99,-1,0,1,99,100,101]) {
        const near = grid.get(key+offset);
        if (!near) continue;
        for (const other of near) {
          if (n === other) continue;
          const x = n.x-other.x, y = n.y-other.y;
          const distance = Math.hypot(x,y);
          if (distance >= cell) continue;
          const force = (.000001+config.Repulsion*.000000095)*(1-distance/cell)/(distance*distance+.00001);
          n.vx += x*force;
          n.vy += y*force;
        }
      }
      for (const other of n.neighbors) {
        const x = other.x-n.x, y = other.y-n.y;
        const pull = .0038 * (1 - config.Distance*.008/Math.max(.001,Math.hypot(x,y))) / n.neighbors.length;
        n.vx += x*pull;
        n.vy += y*pull;
      }
      n.x = Math.max(-.97,Math.min(.97,n.x+(n.vx *= .74)));
      n.y = Math.max(-.97,Math.min(.97,n.y+(n.vy *= .74)));
    }
  }
  for (let i=0;i<55;i++) simulate();
  for (const n of nodes) {
    n.lakeX = n.x;
    n.lakeY = n.y;
  }
  let previous = 0;
  let opened;
  const smooth = value => {
    const t = Math.max(0, Math.min(1,value));
    return t*t*(3-2*t);
  };
  function draw(time) {
    requestAnimationFrame(draw);
    if (!width || time-previous < 32) return;
    const elapsed = Math.min(65,time-previous);
    previous = time;
    const progress = reduced.matches ? 1 : smooth((time-start)/1600);
    const intro = reduced.matches ? 1 : Math.min(1,(time-opened)/3100);
    const hover = selected || byId.get(stage.querySelector(".dot:hover, .dot:focus-visible")?.dataset.id);
    if (!focus && !reduced.matches && !hover && !drag && time - start < 2400) simulate();
    if (focus && !hover && !reduced.matches) angle += elapsed*.000088;
    const aspect = height/width;
    const blend = initialBlend + (Number(mode === "focus")-initialBlend)*progress;
    currentBlend = blend;
    threadMix = fromThreads + (Number(mode === "threads")-fromThreads)*progress;
    tree.project(angle,Math.min(1,aspect*1.17));
    for (const n of nodes) {
      if (!focus) {
        n.lakeX = n.x;
        n.lakeY = n.y;
      }
      const spread = n === charter || focus ? 1 : smooth((intro-n.delay*.59)/.41);
      const sourceX = n.from?.[0] ?? n.lakeX;
      const sourceY = n.from?.[1] ?? n.lakeY;
      const level = n === charter ? 0 : (n.root ? 1 : -1)*(.13+.86*Math.sqrt(n.heightSeed));
      const filament = Math.sin(n.phase+angle+level*1.7)*(.038+.89*level*level)*Math.min(1,aspect*.91);
      const targetX = mode === "threads" ? filament : focus ? n.tip.u : (n.lakeX+.065)*Math.min(.97,aspect*1.65);
      const targetY = mode === "threads" ? level : focus ? n.tip.y : n.lakeY;
      n.screenX = (sourceX+(targetX-sourceX)*progress)*spread;
      n.screenY = (sourceY+(targetY-sourceY)*progress)*spread;
      n.spread = spread;
      if (n.dot.hidden) continue;
      n.left = width/2 + dx + zoom*n.screenX*width*.46;
      n.top = height/2 + dy + zoom*n.screenY*height*.46;
      n.dot.style.transform = `translate(${n.left}px,${n.top}px) translate(-50%,-50%)`;
      const active = n === hover || Boolean(hover?.neighbors.includes(n));
      n.dot.classList.toggle("active", active);
      n.dot.style.setProperty("--visibility", spread*(active || n === charter ? 1 : hover ? .23 : .98-blend*.16));
      n.dot.style.pointerEvents = spread < .1 ? "none" : "";
    }
    const occupied = [];
    const priority = hover ? [hover, ...visible.filter(n => n !== hover)] : visible;
    for (const n of priority) {
      const label = n.dot.firstChild;
      const important = n === hover || n === charter;
      if (label.style.visibility !== "hidden") label.style.visibility = "hidden";
      if (zoom < 1.35 || n.spread < 1 || progress < .95) continue;
      if (!important && !n.hub && !n.week && zoom*config.Labels < 110) continue;
      if (n.left < 0 || n.left > width || n.top < 0 || n.top > height) continue;
      if (n.labelWidth > width-8) continue;
      const left = Math.max(4, Math.min(width-n.labelWidth-4, n.left-n.labelWidth/2));
      const right = left+n.labelWidth;
      for (const offset of [19,-38,35,-54]) {
        const top = n.top + offset;
        const bottom = top + 20;
        if (top < 0 || bottom > height) continue;
        if (occupied.some(b => left < b[2]+8 && right > b[0]-8 && top < b[3] && bottom > b[1])) continue;
        label.style.left = (left + n.labelWidth/2 - n.left + n.size/2) + "px";
        label.style.top = (offset + n.size/2) + "px";
        label.style.visibility = "visible";
        occupied.push([left, top, right, bottom]);
        break;
      }
    }
    ctx.clearRect(0,0,width,height);
    ctx.lineWidth = .8;

    const cx = width/2+dx, cy = height/2+dy;
    const sx = zoom*width*.46, sy = zoom*height*.46;
    if (blend === 1) {
      tree.paint(ctx,strands,hover,gold,cx,cy,sx,sy);
      return;
    }
    for (const edge of strands) {
      const [a,b] = edge;
      const active = hover === a || hover === b;
      ctx.lineWidth = active ? 1.25 : .55;
      const reveal = Math.min(a.spread,b.spread);
      if (!reveal) continue;
      const comparison = a.url && b.url;
      const distance = Math.hypot(a.lakeX-b.lakeX, a.lakeY-b.lakeY);
      const density = comparison ? .45 : .049 + .23*Math.exp(-distance*3.5);
      ctx.strokeStyle = active || blend+threadMix > .4 ? gold : muted;
      ctx.globalAlpha = reveal*(active ? .95 : hover ? .028 : density*(1-blend-threadMix)+.066*blend+.033*threadMix);
      ctx.beginPath();
      ctx.moveTo(a.left,a.top);
      if (threadMix > .001) {
        const seed = a.phase + b.phase;
        for (let j=1;j<14;j++) {
          const t = j/14;
          const y = a.screenY+(b.screenY-a.screenY)*t;
          const pinch = .038 + .89*y*y;
          const envelope = Math.sin(t*Math.PI);
          const stretch = a.screenX/(.038+.89*a.screenY**2)*(1-t)+b.screenX/(.038+.89*b.screenY**2)*t;
          const wave = Math.sin(seed+angle+4*y)*.38+.16*Math.sin(seed*3+j*1.42);
          const x = a.left+(b.left-a.left)*t;
          const bundled = cx+sx*pinch*(stretch+envelope*wave*Math.min(1,aspect));
          ctx.lineTo(x+(bundled-x)*threadMix,cy+sy*(y+.057*envelope*Math.sin(j*.77+seed)*threadMix));
        }
        ctx.lineTo(b.left,b.top);
      } else if (blend < .001) ctx.lineTo(b.left,b.top);
      else {
        const path = edge.path;
        for (let j=1;j<path.length-1;j++) {
          const t = j/(path.length-1);
          const x = a.left+(b.left-a.left)*t;
          const y = a.top+(b.top-a.top)*t;
          ctx.lineTo(x+(cx+sx*path[j].u-x)*blend,y+(cy+sy*path[j].y-y)*blend);
        }
        ctx.lineTo(b.left,b.top);
      }
      ctx.stroke();
    }
  }
  new ResizeObserver(() => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    canvas.width = width * devicePixelRatio;
    canvas.height = height * devicePixelRatio;
    measure();
    ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
  }).observe(stage);
  return function begin() {
    index(nodes);
    const initial = byId.get(new URLSearchParams(location.search).get("node"));
    opened = initial ? -Infinity : performance.now();
    requestAnimationFrame(draw);
    if (initial) inspect(initial);
  };
}
