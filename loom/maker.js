import { runs, startBoard } from "./board.js";

const candidates = Array.from({length: 32}, (_, value) => value.toString(2).padStart(5, "0"));
const clues = line => candidates.filter(bits => runs(bits) === runs(line));

// Match row candidates while pruning every column whose prefix is impossible.
function hasUniqueSolution(rows) {
  const rowOptions = rows.map(clues);
  const columnOptions = [...rows[0]].map((_, col) => clues(rows.map(row => row[col]).join("")));
  let found = 0;
  function visit(prefixes, depth) {
    if (depth === 5) { found++; return; }
    for (const row of rowOptions[depth]) {
      const next = prefixes.map((prefix, col) => prefix + row[col]);
      if (next.every((p, col) => columnOptions[col].some(option => option.startsWith(p)))) {
        visit(next, depth + 1);
        if (found > 1) return;
      }
    }
  }
  visit(Array(5).fill(""), 0);
  return found === 1;
}

const ink = Array(25).fill("0");
const drawing = document.querySelector("#drawing");
const share = document.querySelector("#share");
const link = document.querySelector("#share-url");
const issue = document.querySelector("#issue");
const check = document.querySelector("#check");
function checkDrawing() {
  const any = ink.includes("1");
  const unique = any && hasUniqueSolution(ink.join("").match(/.{5}/g));
  check.textContent = !any ? "点格子开始画，再点一次擦除。" : unique ? "这幅图有唯一解，可以寄出。" : "这些线索能拼出几幅图。试着添一格或擦一格。";
  issue.disabled = !unique;
  share.hidden = true;
}
ink.forEach((_, i) => {
  const cell = document.createElement("button");
  cell.className = "cell";
  cell.setAttribute("aria-label", "画纸第 " + (Math.floor(i / 5) + 1) + " 行第 " + (i % 5 + 1) + " 列");
  cell.setAttribute("aria-pressed", "false");
  cell.onclick = () => {
    ink[i] = ink[i] === "0" ? "1" : "0";
    cell.dataset.state = ink[i];
    cell.setAttribute("aria-pressed", String(ink[i] === "1"));
    checkDrawing();
  };
  drawing.append(cell);
});
issue.onclick = () => {
  const url = new URL("./", location.href);
  url.hash = "n1-" + parseInt(ink.join(""), 2).toString(16);
  link.value = url.href;
  document.querySelector("#try").href = url.href;
  document.querySelector("#copied").textContent = "";
  share.hidden = false;
};
document.querySelector("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    document.querySelector("#copied").textContent = "谜题链接已复制。";
  } catch {
    link.focus(); link.select();
    document.querySelector("#copied").textContent = "请复制选中的谜题链接。";
  }
};
function showMode() {
  const match = /^#n1-([0-9a-f]{1,7})$/.exec(location.hash);
  const value = match ? parseInt(match[1], 16) : 0;
  const rows = value > 0 && value < 2**25 ? value.toString(2).padStart(25, "0").match(/.{5}/g) : null;
  const valid = !!rows && hasUniqueSolution(rows);
  document.querySelector("#author").hidden = valid;
  document.querySelector("#player").hidden = !valid;
  if (valid) startBoard({name:"来信中的图案", rows});
  else {
    checkDrawing();
    if (location.hash) check.textContent = "这个谜题链接无效，可以在这里重新制谜。";
  }
}
window.addEventListener("hashchange", showMode);
showMode();
