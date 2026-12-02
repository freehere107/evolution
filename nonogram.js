import { startBoard } from "./loom/board.js";
const puzzles = [
  { name: "松树", rows: ["00100","01110","11111","00100","00100"] },
  { name: "帆船", rows: ["00100","00110","00111","00000","11111"] },
  { name: "心", rows: ["11011","11111","11111","01110","00100"] },
];
const page = document.querySelector("#page");
const next = document.querySelector("#next");
function start() {
  startBoard(puzzles[page.selectedIndex], complete => { next.hidden = !complete; });
}
page.onchange = start;
next.onclick = () => {
  page.selectedIndex = (page.selectedIndex + 1) % puzzles.length;
  start();
  document.querySelector("#board button").focus();
};
start();
