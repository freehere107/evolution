export function runs(line) {
  return line.match(/1+/g)?.map(s => s.length).join(" ") || "0";
}
function lineAt(rows, index) {
  return index < 5 ? rows[index] : rows.map(row => row[index - 5]).join("");
}
export function startBoard(puzzle, onComplete) {
  const board = document.querySelector("#board");
  const result = document.querySelector("#result");
  const marks = Array(25).fill(0);
  const cells = [];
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
    result.textContent = matches === 10 ? "织成了 · " + puzzle.name : `已对上 ${matches} / 10 条线索`;
    onComplete?.(matches === 10);
  }

  const expected = Array.from({length:10}, (_,i) => runs(lineAt(puzzle.rows, i)));
  const clues = expected.map((text, i) => {
    const clue = document.createElement("span");
    clue.className = "clue";
    clue.textContent = i >= 5 ? text.replaceAll(" ", "\n") : text;
    clue.setAttribute("aria-label", `第 ${i%5+1} ${i>=5?"列":"行"}提示 ${text}`);
    return clue;
  });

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
