const canvas = document.getElementById("canvas");
const imageInput = document.getElementById("imageInput");
const snapshotsSelect = document.getElementById("snapshots");

let state = loadState() || {
  pins: [],
  scale: 1,
  offsetX: 0,
  offsetY: 0
};

let history = [];
let future = [];

/* ---------- Utilities ---------- */
function save() {
  localStorage.setItem("board", JSON.stringify(state));
}

function loadState() {
  return JSON.parse(localStorage.getItem("board"));
}

function pushHistory() {
  history.push(JSON.stringify(state));
  future.length = 0;
}

/* ---------- Rendering ---------- */
function render() {
  canvas.innerHTML = "";
  canvas.style.transform =
    `translate(${state.offsetX}px, ${state.offsetY}px) scale(${state.scale})`;

  state.pins.forEach(pin => {
    const el = document.createElement("div");
    el.className = "pin";
    el.style.left = pin.x + "px";
    el.style.top = pin.y + "px";
    el.dataset.id = pin.id;

    if (pin.type === "text") {
      const ta = document.createElement("textarea");
      ta.value = pin.content;
      ta.oninput = () => {
        pin.content = ta.value;
        save();
      };
      el.appendChild(ta);
    } else {
      const img = document.createElement("img");
      img.src = pin.content;
      el.appendChild(img);
    }

    enableDrag(el, pin);
    canvas.appendChild(el);
  });

  save();
}

/* ---------- Drag ---------- */
function enableDrag(el, pin) {
  let startX, startY;

  el.onmousedown = e => {
    startX = e.clientX - pin.x;
    startY = e.clientY - pin.y;

    document.onmousemove = e => {
      pin.x = (e.clientX - startX);
      pin.y = (e.clientY - startY);
      render();
    };

    document.onmouseup = () => {
      document.onmousemove = null;
      pushHistory();
    };
  };
}

/* ---------- Pin Creation ---------- */
document.getElementById("addText").onclick = () => {
  pushHistory();
  state.pins.push({
    id: Date.now(),
    type: "text",
    x: 200,
    y: 200,
    content: ""
  });
  render();
};

document.getElementById("addImage").onclick = () => {
  imageInput.click();
};

imageInput.onchange = e => {
  const file = e.target.files[0];
  const reader = new FileReader();

  reader.onload = () => {
    pushHistory();
    state.pins.push({
      id: Date.now(),
      type: "image",
      x: 200,
      y: 200,
      content: reader.result
    });
    render();
  };
  reader.readAsDataURL(file);
};

/* ---------- Undo / Redo ---------- */
document.getElementById("undo").onclick = () => {
  if (!history.length) return;
  future.push(JSON.stringify(state));
  state = JSON.parse(history.pop());
  render();
};

document.getElementById("redo").onclick = () => {
  if (!future.length) return;
  history.push(JSON.stringify(state));
  state = JSON.parse(future.pop());
  render();
};

/* ---------- Zoom & Pan ---------- */
canvas.onwheel = e => {
  e.preventDefault();
  state.scale += e.deltaY * -0.001;
  state.scale = Math.min(Math.max(0.5, state.scale), 2);
  render();
};

let pan = false, px, py;
canvas.onmousedown = e => {
  if (e.target !== canvas) return;
  pan = true;
  px = e.clientX;
  py = e.clientY;
};

document.onmousemove = e => {
  if (!pan) return;
  state.offsetX += e.clientX - px;
  state.offsetY += e.clientY - py;
  px = e.clientX;
  py = e.clientY;
  render();
};

document.onmouseup = () => pan = false;

/* ---------- Snapshots ---------- */
document.getElementById("saveSnap").onclick = () => {
  const name = prompt("Snapshot name:");
  if (!name) return;

  const snaps = JSON.parse(localStorage.getItem("snaps") || "{}");
  snaps[name] = state;
  localStorage.setItem("snaps", JSON.stringify(snaps));
  loadSnapshots();
};

function loadSnapshots() {
  snapshotsSelect.innerHTML = "";
  const snaps = JSON.parse(localStorage.getItem("snaps") || "{}");

  Object.keys(snaps).forEach(name => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    snapshotsSelect.appendChild(opt);
  });
}

snapshotsSelect.onchange = () => {
  const snaps = JSON.parse(localStorage.getItem("snaps"));
  state = snaps[snapshotsSelect.value];
  history = [];
  future = [];
  render();
};

/* ---------- Init ---------- */
loadSnapshots();
render();
