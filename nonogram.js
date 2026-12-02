const puzzles = [
  { name: "松树", rows: ["00100","01110","11111","00100","00100"] },
  { name: "帆船", rows: ["00100","00110","00111","00000","11111"] },
  { name: "心", rows: ["11011","11111","11111","01110","00100"] },
];
const page = document.querySelector("#page");
const board = document.querySelector("#board");
const result = document.querySelector("#result");
const next = document.querySelector("#next");
let marks, expected, clues, cells;

function runs(line) {
  return line.match(/1+/g)?.map(s => s.length).join(" ") || "0";
}
function lineAt(rows, index) {
  return index < 5 ? rows[index] : rows.map(row => row[index - 5]).join("");
}
function update() {
  const rows = Array.from({length:5}, (_, r) => marks.slice(5*r, 5*r+5).join(""));
  let matches = 0;
  clues.forEach((clue, i) => {
    const done = runs(lineAt(rows, i)) === expected[i];
    clue.classList.toggle("done", done);
    if (done) matches++;
  });
  cells.forEach((cell, i) => {
    const mark = marks[i];
    cell.dataset.state = mark;
    cell.textContent = mark === 2 ? "×" : "";
    cell.setAttribute("aria-label", `第 ${Math.floor(i/5)+1} 行第 ${i%5+1} 列，${["未标","填墨","标空"][mark]}`);
    cell.disabled = matches === 10;
  });
  result.textContent = matches === 10 ? "织成了 · " + puzzles[page.selectedIndex].name : `已对上 ${matches} / 10 条线索`;
  next.hidden = matches !== 10;
}
function start() {
  const puzzle = puzzles[page.selectedIndex];
  marks = Array(25).fill(0);
  expected = Array.from({length:10}, (_,i) => runs(lineAt(puzzle.rows, i)));
  clues = expected.map((text, i) => {
    const clue = document.createElement("span");
    clue.className = "clue";
    clue.textContent = i >= 5 ? text.replaceAll(" ", "\n") : text;
    clue.setAttribute("aria-label", `第 ${i%5+1} ${i>=5?"列":"行"}提示 ${text}`);
    return clue;
  });
  cells = [];
  board.replaceChildren(document.createElement("span"), ...clues.slice(5));
  for (let i=0; i<25; i++) {
    if (i%5 === 0) board.append(clues[Math.floor(i/5)]);
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.onclick = () => {
      const brush = Number(document.querySelector("input[name=brush]:checked").value);
      marks[i] = marks[i] === brush ? 0 : brush;
      update();
    };
    cells.push(cell);
    board.append(cell);
  }
  update();
}
page.onchange = start;
next.onclick = () => { page.selectedIndex = (page.selectedIndex+1) % puzzles.length; start(); cells[0].focus(); };
start();
