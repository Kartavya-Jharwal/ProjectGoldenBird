import {readings} from "./readings.js";
const main = document.querySelector("main");
const page = document.body.dataset.page;
const office = "../portfolio/?perspective=garden#/office/";
const key = "familybizness:selected-demo-profile";
const role = localStorage.getItem(key);
// Align with gardenLeaders in app-navigation: Patriarch, Family Board, Managing Director
// (office-role-3 is the legacy CEO id consolidated to Managing Director).
const allowed = ["office-role-0", "office-role-1", "office-role-2", "office-role-3"].includes(role);

const root = document.documentElement;
const embedded = window !== window.parent && document.referrer.startsWith(location.origin + "/");
function syncTheme() {
  if (!embedded) {
    root.dataset.angan = localStorage.getItem("goldenbird:garden:appearance") || "light";
    return;
  }
  const host = parent.document.documentElement;
  const style = getComputedStyle(host);
  root.dataset.angan = host.classList.contains("dark") ? "dark" : "light";
  localStorage.setItem("goldenbird:garden:appearance", root.dataset.angan);
  const roles = {background:"background", surface:"muted", text:"foreground", muted:"muted-foreground", border:"border"};
  for (const [local, token] of Object.entries(roles)) {
    const value = style.getPropertyValue("--" + token).trim();
    if (CSS.supports("color", value)) root.style.setProperty("--office-" + local, value);
  }
}
syncTheme();
if (embedded) {
  new MutationObserver(syncTheme).observe(parent.document.documentElement, {
    attributes:true, attributeFilter:["class","style","data-theme"]
  });

}

function checkSession() {
  if (localStorage.getItem(key) !== role) location.reload();
}
window.addEventListener("storage", checkSession);
window.addEventListener("pageshow", checkSession);
const seal = '<img class="brand-seal" src="/assets/brand/logo.svg" width="40" height="40" alt="" aria-hidden="true">';
if (!allowed) {
  main.innerHTML = `<section class="gate">${seal}<h1>Angan · The Garden</h1>
    <p>Choose a Family Patriarch, Family Board or Managing Director profile to enter the knowledge tree.</p>
    <a target="_top" href="${office}garden">Open the family office →</a></section>`;
} else {
  await render();
}

async function render() {
  const {nodes, weeks, articles, citation, noteKey, sourceLink} = await import("./resources.js");
  const params = new URLSearchParams(location.search);
  main.innerHTML = '<section id="view"></section>';
  if (embedded) {
    main.addEventListener("click", event => {
      const link = event.target.closest("a");
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const url = new URL(link.href);
      const match = url.pathname.match(/\/garden\/(index|volumes|archive|curriculum|bibliography|record)\.html$/);
      if (url.origin !== location.origin || !match || link.hasAttribute("data-standalone")) return;
      event.preventDefault();
      const suffix = match[1] === "index" ? "" : "/" + match[1];
      parent.location.hash = "/office/garden" + suffix + url.search + url.hash;
    });
    main.insertAdjacentHTML("beforeend", '<a data-standalone target="_blank" rel="noopener" aria-label="Open in new tab" class="detach" href="">↗</a>');
    main.querySelector(".detach").href = location.href;
  } else {
    main.insertAdjacentHTML("afterbegin", `<details class="directory"><summary>${seal} Angan</summary>
      <nav><a href="index.html">Graph</a><a href="archive.html">Archive</a><a href="volumes.html">Volumes</a>
      <a href="curriculum.html">Curriculum</a><a href="bibliography.html">Bibliography</a>
      <a href="${office}home">Golden Bird Family Office ↗</a></nav></details>`);
  }
  const view = document.querySelector("#view");
  if (page === "index") {
    document.body.classList.add("graph");
    const {graph} = await import("./graph.js");
    const begin = graph(view, nodes, office);
    if (!params.has("node")) {
      const splash = document.createElement("button");
      splash.className = "splash";
      splash.innerHTML = `<span>${seal}<b>Angan</b>The Garden · knowledge tree to the charter</span>`;
      main.append(splash);
      function enter() {
        if (!splash.isConnected) return;
        splash.remove();
        begin();
      }
      splash.onclick = enter;
      setTimeout(enter, 1200);
    } else begin();
    return;
  }
  view.className = "reader";
  const files = nodes.filter(n => n.event);
  const historyKey = item => "goldenbird:garden:history:" + item.id;
  function historyFor(item) {
    return JSON.parse(localStorage.getItem(historyKey(item)) || "[]");
  }
  if (page === "archive") {
    view.innerHTML = `<h1>Family archive</h1>
      <div class="toolbar"><input type="search" aria-label="Search archive" placeholder="Event, year, collection or owner">
      <select aria-label="Charter article"><option value="">All articles</option>${articles.map((title,i) => `<option value="${i+1}">${i+1}. ${title}</option>`).join("")}</select>
      <select aria-label="Record status"><option>All</option><option>Filed</option><option>Review</option><option>Archived</option></select></div>
      <output></output><section></section>`;
    const query = view.querySelector("input");
    const [article,status] = view.querySelectorAll("select");
    article.value = params.get("article") || "";
    const rows = files.map(file => ({file, state:historyFor(file).at(-1)?.state || "Filed"})).reverse();
    function listFiles() {
      const matches = rows.filter(({file,state}) =>
        (!article.value || [file.article,file.also].includes(Number(article.value))) && (status.value === "All" || state === status.value) &&
        [file.event,file.title,file.year,file.owner,file.text].join(" ").toLowerCase().includes(query.value.trim().toLowerCase()));
      view.querySelector("output").textContent = matches.length + " records";
      view.querySelector("section").innerHTML = matches.map(({file,state}) =>
        `<article><small>Art. ${file.article}${file.also && file.also !== file.article ? ", "+file.also : ""} / ${file.year} / ${file.owner} / ${state}</small>
        <h2><a href="record.html?id=${file.id}">${file.title}</a></h2>
        <a href="index.html?node=${file.id}">Locate in graph</a></article>`).join("");
    }
    window.addEventListener("storage", event => {
      if (event.key?.startsWith("goldenbird:garden:history:")) {
        for (const row of rows) row.state = historyFor(row.file).at(-1)?.state || "Filed";
        listFiles();
      }
    });
    query.oninput = article.onchange = status.onchange = listFiles;
    listFiles();
    return;
  }
  if (page === "record") {
    const item = nodes.find(node => node.id === params.get("id"));
    if (!item) {
      view.textContent = "Record unavailable.";
      return;
    }
    const source = sourceLink(item,office);
    view.innerHTML = `<small>Angan · ${item.volume ? "Volume "+item.volume : item.author || item.owner || "Family office"}</small>
      <h1>${item.title}</h1><p>${item.text}</p><p class="metadata"></p>
      <div class="note-links"><a href="index.html?node=${item.id}">Locate in graph</a>
      <a href="${source}" ${item.url ? 'target="_blank" rel="noopener"' : item.route ? 'target="_top"' : ''}>${item.url ? "Read original ↗" : item.volume ? "Read section" : item.route ? "Open workspace" : item.week ? "Open week" : "Family archive"}</a></div>
      <label class="annotation">My note<textarea rows="7" placeholder="Write a note about this resource"></textarea></label>
      <small role="status">Notes stay in this browser.</small>
      <h2>Connected notes · ${item.neighbors.length}</h2>
      <div class="backlinks">${item.neighbors.map(n => `<a href="record.html?id=${n.id}">${n.title}</a>`).join("")}</div>`;
    const editor = view.querySelector("textarea");
    editor.value = localStorage.getItem(noteKey(item)) || "";
    editor.oninput = () => {
      const status = view.querySelector('[role="status"]');
      try {
        if (editor.value) localStorage.setItem(noteKey(item),editor.value);
        else localStorage.removeItem(noteKey(item));
        status.textContent = "Saved in this browser";
      } catch {
        status.textContent = "Could not save. Copy your note before leaving.";
      }
    };
    if (item.event) {
      const history = historyFor(item);
      const state = history.at(-1)?.state || "Filed";
      view.insertAdjacentHTML("afterbegin", `<a href="archive.html?article=${item.article}">Art. ${item.article} / ${articles[item.article-1]}</a><br>`);
      view.querySelector(".metadata").textContent = [item.year, item.owner, state].join(" / ");
      view.insertAdjacentHTML("beforeend", `<h2>Record history</h2><ol></ol>
        <form><label>Reason for change <input required maxlength="240" name="reason"></label>
        <button value="Filed">Restore to file</button><button value="Review">Request review</button>
        <button value="Archived">Archive</button></form>`);
      const form = view.querySelector("form");
      form.querySelector('[value="' + state + '"]').hidden = true;
      for (const change of history) {
        const row = document.createElement("li");
        row.textContent = [change.date, change.state, change.reason].join(" / ");
        view.querySelector("ol").append(row);
      }
      form.onsubmit = e => {
        e.preventDefault();
        const reason = form.elements.reason.value.trim();
        if (!reason) return;
        const change = {date:new Date().toLocaleString(), reason, state:e.submitter.value};
        localStorage.setItem(historyKey(item), JSON.stringify([...historyFor(item),change]));
        location.reload();
      };
    }
    return;
  }
  if (page === "volumes") {
    const {volumes} = await import("./volumes.js");
    const current = params.get("part");
    view.innerHTML = `<small>Angan · Source texts</small><h1>The Family Business Field</h1>
      <a href="bibliography.html">Reference list →</a>`;
    for (const volume of volumes) {
      const chosen = volume.sections.find(part => part.id === current);
      if (current && !chosen && nodes.some(n => n.volume && n.id === current)) continue;
      view.insertAdjacentHTML("beforeend", `<article><h2>Volume ${volume.number}</h2>
        <details ${chosen ? "" : "open"}><summary>${chosen ? "Contents" : volume.sections[0].title}</summary>
        <ol>${volume.sections.map((part,i) => `<li><a href="volumes.html?part=${part.id}">${i ? part.title : "Introduction"}</a></li>`).join("")}</ol></details></article>`);
      if (!chosen) continue;
      const node = nodes.find(n => n.id === current);
      const next = volume.sections[volume.sections.indexOf(chosen)+1];
      view.insertAdjacentHTML("beforeend", `<a href="volumes.html">← Both volumes</a>
        <article class="manuscript"><h2>${chosen.title}</h2>${chosen.html}</article>
        <h3>Related readings</h3>${node.neighbors.filter(n => n.url).map(n => `<p><a target="_blank" rel="noopener" href="${n.url}">${n.title} ↗</a></p>`).join("")}
        <a href="index.html?node=${current}">Explore connections</a>
        ${next ? `<p><a href="volumes.html?part=${next.id}">Next · ${next.title} →</a></p>` : ""}`);
    }
    return;
  }
  if (page === "curriculum") {
    const terms = ["Family, ownership and enterprise", "Governance and succession", "The office and its capital", "Estate, continuity and review"];
    view.innerHTML = `<small>16 weeks · The Family Business Field</small><h1>Family business and wealth management</h1>
      <p>Bring the records scattered across family chats, accountants’ files and advisers’ reports into a working family office. Each term pairs published work with a project drawn from your own family, and each week maps to a constitution article so the syllabus converges on the charter.</p>
      <ol>${terms.map((title,i) => `<li><a href="#week${4*i+1}">Weeks ${4*i+1}–${4*i+4} · ${title}</a></li>`).join("")}</ol>
      <a href="bibliography.html">Full bibliography →</a>` +
      weeks.map(w => `<article id="week${w.number}"><small>Week ${w.number} · ${terms[Math.floor((w.number-1)/4)]}</small>
        <h2>${w.title}</h2><p>${w.task}</p>
        <h3>Reading seminar</h3><p>${nodes.filter(n => n.volume && n.links.includes("week"+w.number)).map(n => `<a href="volumes.html?part=${n.id}">${n.title}</a>`).join("<br>")}</p>
        <ul>${readings.filter(r => r.number === w.number).map(r => `<li><small>${r.region} · ${r.journal || r.author}</small><br><a target="_blank" rel="noopener" href="${r.url}">${r.title} ↗</a></li>`).join("")}</ul>
        <a href="archive.html?article=${w.article}">Art. ${w.article} / ${articles[w.article-1]}</a><br>
        <a href="bibliography.html?week=${w.number}">Citations</a>
        <a href="index.html?node=week${w.number}">In graph</a></article>`).join("");
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return;
  }
  view.innerHTML = `<small>Research, practice, legislation and judgments</small>
    <h1>Bibliography</h1><a href="volumes.html">The Family Business Field · Volumes II and IV</a><div class="toolbar"><input type="search" placeholder="Title, author or jurisdiction" aria-label="Search bibliography">
    <select aria-label="Week"><option value="">All weeks</option>${weeks.map(w => `<option value="${w.number}">Week ${w.number}</option>`).join("")}</select>
    <select aria-label="Collection"><option value="">All collections</option>${[...new Set(readings.map(r => r.collection))].map(region => `<option>${region}</option>`).join("")}</select> <select aria-label="Jurisdiction"><option value="">All jurisdictions</option>${[...new Set(readings.filter(r => r.collection === "Law").map(r => r.region))].map(region => `<option>${region}</option>`).join("")}</select>
    <select aria-label="Citation style"><option>APA 7</option><option>Harvard</option><option>MLA 9</option></select></div><div id="papers"></div>`;
  const input = view.querySelector("input");
  const [week,collection,jurisdiction,style] = view.querySelectorAll("select");
  week.value = params.get("week") || "";
  function list() {
    const matches = readings.filter(r => (!jurisdiction.value || r.region === jurisdiction.value) && (!collection.value || collection.value === r.collection) && (!week.value || r.number === Number(week.value)) &&
      [r.author,r.title,r.region,r.year,r.journal,weeks[r.number-1].title].join(" ").toLowerCase().includes(input.value.trim().toLowerCase()));
    view.querySelector("#papers").innerHTML = matches.map(r => `<article><small>${r.region}</small>
      <p>${citation(r,style.value)}</p>
      <a href="curriculum.html#week${r.number}">Week ${r.number}</a>
      <a target="_blank" rel="noopener" href="${r.url}">Read original</a>
      <a href="index.html?node=${r.id}">In graph</a></article>`).join("") || "No matching references.";
  }
  input.oninput = week.onchange = collection.onchange = jurisdiction.onchange = style.onchange = list;
  list();
}
