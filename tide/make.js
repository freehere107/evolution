import { start, goal, readMap, shortestCrossing } from "./water.js";

const sea = document.querySelector("#sea");
const result = document.querySelector("#result");
const undo = document.querySelector("#undo");
const play = document.querySelector("#try");
const copy = document.querySelector("#copy");
const notice = document.querySelector("#notice");
const manual = document.querySelector("#manual");
const edits = [];
const map = [...(readMap() || "0".repeat(25))];
map[start] = map[goal] = "3";

function render() {
  for (const [index, button] of [...sea.children].entries()) {
    const height = map[index];
    const bank = index === start ? "西岸" : index === goal ? "东岸" : "";
    const place = "第 " + (Math.floor(index / 5) + 1) + " 行第 " + (index % 5 + 1) + " 列";
    button.classList.toggle("open", height === "0");
    button.textContent = bank || (height === "0" ? "·" : height);
    button.setAttribute("aria-label", place + " " + bank + (height === "0" ? "水面" : "高 " + height));
  }
  const limit = shortestCrossing(map);
  result.textContent = limit ? "最短 " + limit + " 回合可渡海。朋友也只有 " + limit + " 回合。" : "暂时过不去。试着补几块石头，或把低处垫高。";
  play.disabled = copy.disabled = !limit;
  undo.disabled = !edits.length;
  manual.hidden = true;
  notice.textContent = "";
  history.replaceState(null, "", "?map=" + map.join(""));
}

map.forEach((_, index) => {
  const tile = document.createElement("button");
  tile.className = "stone";
  tile.disabled = index === start || index === goal;
  tile.style.setProperty("--row", Math.floor(index / 5) + 1);
  tile.style.setProperty("--col", index % 5 + 1);
  tile.onclick = () => {
    const height = document.querySelector('input[name="height"]:checked').value;
    if (map[index] === height) return;
    edits.push({ index, previous: map[index] });
    map[index] = height;
    render();
  };
  sea.append(tile);
});
undo.onclick = () => {
  const { index, previous } = edits.pop();
  map[index] = previous;
  render();
};

function challenge() {
  return new URL("./?map=" + map.join(""), location.href).href;
}

play.onclick = () => { location.href = challenge(); };
copy.onclick = async () => {
  const url = challenge();
  try {
    await navigator.clipboard.writeText(url);
    if (url === challenge()) notice.textContent = "已复制这张海图的挑战链接。";
  } catch {
    if (url !== challenge()) return;
    manual.hidden = false;
    const input = manual.querySelector("input");
    input.value = url;
    input.select();
  }
};
render();
