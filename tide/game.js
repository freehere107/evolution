import { tide, start, goal, canLand, readMap, shortestCrossing } from "./water.js";

// Zero is open water. A stone of height 3 stays dry throughout the tide cycle.
const standardBays = [
  { rows: ["22310", "02021", "33213", "11311", "11022"], limit: 6 },
  { rows: ["12311", "20030", "31033", "11023", "31203"], limit: 12 },
  { rows: ["01120", "11022", "30303", "13202", "13131"], limit: 15 },
];
const map = readMap();
const limit = map && shortestCrossing(map);
const bays = limit ? [{ rows: [map], limit }] : standardBays;
if (limit) {
  document.querySelector("#standard").hidden = true;
  document.querySelector("#custom").hidden = false;
  const design = document.querySelector("#design");
  design.href = "./make.html?map=" + map;
  design.textContent = "改画这座海湾";
} else if (new URLSearchParams(location.search).has("map")) {
  document.querySelector("#standard").prepend("这张海图无效，已打开三湾。 ");
}
const bay = document.querySelector("#bay");
const sea = document.querySelector("#sea");
const forecast = document.querySelector("#forecast");
const wait = document.querySelector("#wait");
const undo = document.querySelector("#undo");
const reset = document.querySelector("#reset");
const next = document.querySelector("#next");
const message = document.querySelector("#message");
const routes = bays.map(() => [start]);

function move(position) {
  routes[bay.selectedIndex].push(position);
  render();
}

function buildBoard() {
  sea.replaceChildren();
  const heights = bays[bay.selectedIndex].rows.join("");
  for (let i = 0; i < heights.length; i++) {
    if (heights[i] === "0") continue;
    const button = document.createElement("button");
    button.className = "stone";
    button.dataset.position = i;
    button.dataset.height = heights[i];
    button.style.setProperty("--row", Math.floor(i / 5) + 1);
    button.style.setProperty("--col", i % 5 + 1);
    button.textContent = (i === goal ? "⚑ " : "") + heights[i];
    button.addEventListener("click", () => move(i));
    sea.append(button);
  }
  render();
}

function render() {
  const route = routes[bay.selectedIndex];
  const position = route.at(-1);
  const turn = route.length - 1;
  const remaining = bays[bay.selectedIndex].limit - turn;
  const current = tide[turn % tide.length];
  const upcoming = tide[(turn + 1) % tide.length];
  const won = position === goal;
  const active = !won && remaining > 0;
  const focusWasOnAction = sea.contains(document.activeElement) || document.activeElement === wait;
  forecast.replaceChildren();
  ["此刻", "下一回合", "再过两回", "再过三回"].forEach((label, offset) => {
    const level = tide[(turn + offset) % tide.length];
    const item = document.createElement("li");
    const value = document.createElement("b");
    value.textContent = level;
    item.style.setProperty("--level", (12 + level * 12) + "%");
    item.append(label, value);
    forecast.append(item);
  });
  let exits = 0;
  for (const button of sea.children) {
    const i = Number(button.dataset.position);
    const height = Number(button.dataset.height);
    const here = position === i;
    button.classList.toggle("here", here);
    button.classList.toggle("wet", height <= current);
    button.disabled = !active || here || !canLand(position, i, height, turn);
    if (!button.disabled) exits++;
    if (here) wait.disabled = !active || !canLand(position, i, height, turn);
    const place = i === start ? "西岸" : i === goal ? "东岸终点" : "";
    const label = "第 " + (Math.floor(i / 5) + 1) + " 行第 " + (i % 5 + 1) + " 列，高 " + height;
    button.setAttribute("aria-label", place + label + (here ? "，当前位置" : ""));
  }
  document.querySelector("#remaining").textContent = "剩余 " + remaining + " 回合";
  undo.disabled = turn === 0;
  reset.disabled = turn === 0;
  next.hidden = !won || bay.selectedIndex === bays.length - 1;
  if (won) {
    message.textContent = "抵达东岸，用了 " + turn + " 回合。";
    if (limit) message.textContent += "你走出了最短路线！";
    else if (routes.every(path => path.at(-1) === goal)) message.textContent += "三处海湾都渡过了！";
  } else if (!active) {
    message.textContent = "渡海时间到了。退一步找条近路，或从西岸重走。";
  } else if (wait.disabled && !exits) {
    message.textContent = "潮水将淹没脚下的石头，四周也无处落脚。退一步重新选路。";
  } else if (wait.disabled) {
    message.textContent = "下一回合这里会被淹没，赶紧离开。";
  } else {
    message.textContent = "下一回合潮位 " + upcoming + "。可以在这里等潮。";
  }
  if (focusWasOnAction && document.activeElement.disabled) {
    const action = sea.querySelector(":enabled") || document.querySelector("#wait:enabled, #next:not([hidden])");
    (action || undo).focus({preventScroll:true});
  }
}

if (limit) bay.selectedIndex = 0;
bay.addEventListener("change", buildBoard);
wait.onclick = () => move(routes[bay.selectedIndex].at(-1));
undo.onclick = () => { routes[bay.selectedIndex].pop(); render(); };
reset.onclick = () => { routes[bay.selectedIndex] = [start]; render(); };
next.onclick = () => { bay.selectedIndex++; buildBoard(); bay.focus(); };
buildBoard();
