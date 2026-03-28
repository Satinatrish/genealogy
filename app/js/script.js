const tree = document.getElementById("tree");
const searchInput = document.getElementById("search");
const svg = document.getElementById("connections");

let people = [];

/* =========================
   LOAD DATA
========================= */
fetch("data.json")
  .then(res => res.json())
  .then(data => {
    people = data.people;
    assignGenerations();
    loadImages().then(() => {
      render();
      setTimeout(drawConnections, 100); // wait for layout
    });
  });

/* =========================
   GENERATIONS
========================= */
function assignGenerations() {
  function getLevel(p) {
    if (!p.parent) return 0;
    const parent = people.find(x => x.id === p.parent);
    return 1 + getLevel(parent);
  }

  people.forEach(p => {
    p.level = getLevel(p);
  });
}

/* =========================
   LOAD IMAGES
========================= */
async function loadImages() {
  const res = await fetch(`https://randomuser.me/api/?results=${people.length}`);
  const data = await res.json();

  people.forEach((p, i) => {
    p.img = data.results[i].picture.medium;
  });
}

/* =========================
   RENDER TREE
========================= */
function render() {
  tree.innerHTML = "";

  const levels = {};

  people.forEach(p => {
    if (!levels[p.level]) levels[p.level] = [];
    levels[p.level].push(p);
  });

  Object.keys(levels).forEach(level => {
    const row = document.createElement("div");
    row.className = "level";

    levels[level].forEach(person => {
      const div = document.createElement("div");
      div.className = "person";

      div.innerHTML = `
        <img src="${person.img}" class="avatar gen-${level}">
        <div class="name">${person.name}</div>
        <div class="years">${person.years || ""}</div>
      `;

      div.addEventListener("click", () => highlight(person.id));

      person.element = div;
      row.appendChild(div);
    });

    tree.appendChild(row);
  });
}

/* =========================
   SVG DEFINITIONS (ARROWS)
========================= */
function setupDefs() {
  svg.innerHTML = `
    <defs>
      <marker id="arrowhead" markerWidth="10" markerHeight="7"
        refX="10" refY="3.5" orient="auto">
        <polygon points="0 0, 10 3.5, 0 7" fill="#bbb"/>
      </marker>
    </defs>
  `;
}

/* =========================
   DRAW CONNECTIONS
========================= */
function drawConnections() {
  setupDefs();

  // Parent → Child arrows
  people.forEach(child => {
    if (!child.parent) return;

    const parent = people.find(p => p.id === child.parent);

    const line = createLine(
      getCenter(parent.element),
      getCenter(child.element),
      "link arrow"
    );

    child.linkElement = line;
    svg.appendChild(line);
  });

  // Marriage connectors
  people.forEach(p => {
    if (p.spouse && p.id < p.spouse) {
      const spouse = people.find(x => x.id === p.spouse);

      const line = createLine(
        getCenter(p.element),
        getCenter(spouse.element),
        "marriage"
      );

      svg.appendChild(line);

      // Heart icon
      const midX = (getCenter(p.element).x + getCenter(spouse.element).x) / 2;
      const midY = (getCenter(p.element).y + getCenter(spouse.element).y) / 2;

      const heart = document.createElementNS("http://www.w3.org/2000/svg", "text");
      heart.setAttribute("x", midX);
      heart.setAttribute("y", midY);
      heart.setAttribute("class", "heart");
      heart.textContent = "❤";

      svg.appendChild(heart);
    }
  });
}

/* =========================
   HELPERS
========================= */
function getCenter(el) {
  const rect = el.getBoundingClientRect();
  const parentRect = tree.getBoundingClientRect();

  return {
    x: rect.left - parentRect.left + rect.width / 2,
    y: rect.top - parentRect.top + rect.height / 2
  };
}

function createLine(p1, p2, className) {
  const line = document.createElementNS("http://www.w3.org/2000/svg", "line");

  line.setAttribute("x1", p1.x);
  line.setAttribute("y1", p1.y);
  line.setAttribute("x2", p2.x);
  line.setAttribute("y2", p2.y);
  line.setAttribute("class", className);

  return line;
}

/* =========================
   HIGHLIGHT LOGIC
========================= */
function highlight(id) {
  clearHighlight();

  const ids = new Set([
    id,
    ...getAncestors(id),
    ...getDescendants(id)
  ]);

  // Highlight nodes
  people.forEach(p => {
    if (ids.has(p.id)) {
      p.element.classList.add("highlight");
    }
  });

  // Highlight lines
  people.forEach(child => {
    if (!child.parent) return;

    if (ids.has(child.id) && ids.has(child.parent)) {
      child.linkElement?.classList.add("highlight-line");
    }
  });
}

/* =========================
   TREE TRAVERSAL
========================= */
function getAncestors(id) {
  const p = people.find(x => x.id === id);
  if (!p || !p.parent) return [];
  return [p.parent, ...getAncestors(p.parent)];
}

function getDescendants(id) {
  let result = [];

  people.forEach(p => {
    if (p.parent === id) {
      result.push(p.id);
      result = result.concat(getDescendants(p.id));
    }
  });

  return result;
}

/* =========================
   CLEAR HIGHLIGHT
========================= */
function clearHighlight() {
  people.forEach(p => p.element.classList.remove("highlight"));

  document.querySelectorAll(".link, .marriage").forEach(line => {
    line.classList.remove("highlight-line");
  });
}

/* =========================
   SEARCH
========================= */
searchInput.addEventListener("input", () => {
  const val = searchInput.value.toLowerCase();
  const person = people.find(p =>
    p.name.toLowerCase().includes(val)
  );

  if (person) highlight(person.id);
});