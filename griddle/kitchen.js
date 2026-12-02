import {clock, decodeMenu, foods, scheduleMenu, shifts} from "./menus.js";

const menuCode = new URL(location.href).searchParams.get("menu");
const menu = decodeMenu(menuCode);
const recipes = menu ? scheduleMenu(menu) : foods.slice(0, 3).map((food, index) => ({...food, due:[3,4,7][index]}));
if (menu) {
  document.querySelector("#shift").textContent = "定制菜单 · " + shifts[menu.pace];
  document.querySelector("#design").href = "./menu.html?menu=" + menuCode;
  document.querySelector("#design").textContent = "改这份菜单";
}
const shades = ["#f6d99b", "#ebb15e", "#cd8245", "#8e502f", "#51372d"];
const byId = id => document.getElementById(id);
let minute, orders, pans, selected;

function reset() {
  minute = 0;
  selected = 0;
  orders = recipes.map(recipe => ({...recipe, state:"待下锅", counts:[0,0], side:0}));
  pans = [null,null];
  byId("receipt").hidden = true;
  update("选一张早餐单，在空锅里下锅。");
}

function action(label, onClick) {
  const button = document.createElement("button");
  button.textContent = label;
  button.onclick = onClick;
  return button;
}

function serve(order, panIndex) {
  order.score = Number(order.counts[0] === order.front) + Number(order.counts[1] === order.back) + Number(minute <= order.due);
  order.served = minute;
  order.state = "已出餐";
  pans[panIndex] = null;
  update(order.name + "已装盘，本单得到 " + order.score + " / 3 枚印章。");
  if (orders.every(item => item.state === "已出餐")) {
    const receipt = byId("receipt");
    const rows = orders.map(item => {
      const row = document.createElement("li");
      row.textContent = item.name + " · " + clock(item.served) + " · 实煎 " + item.counts.join(" / ") + " 分 · " + item.score + " 枚印章";
      return row;
    });
    receipt.querySelector("ul").replaceChildren(...rows);
    receipt.querySelector("strong").textContent = "今日共得 " + orders.reduce((sum,item) => sum + item.score,0) + " / 9 枚印章";
    receipt.hidden = false;
    byId("restart").focus();
  }
}

function renderPan(order, index) {
  const pan = document.createElement("div");
  pan.className = "pan";
  const name = document.createElement("strong");
  name.textContent = (index ? "右锅" : "左锅") + " · " + (order?.name || "空锅");
  const skillet = document.createElement("div");
  skillet.className = "skillet";
  skillet.setAttribute("aria-hidden","true");
  const status = document.createElement("p");
  const actions = document.createElement("div");
  actions.className = "actions";
  if (!order) {
    status.textContent = "等待下锅";
    const start = action("下锅", () => {
      pans[index] = orders[selected];
      pans[index].state = "锅中";
      selected = orders.findIndex(item => item.state === "待下锅");
      update("已下锅，按「过一分钟」开始加热。");
    });
    start.disabled = selected < 0;
    actions.append(start);
  } else {
    const food = document.createElement("div");
    food.className = "food";
    food.dataset.food = order.kind;
    food.style.setProperty("--color",shades[Math.min(order.counts[order.side], shades.length - 1)]);
    skillet.append(food);
    status.textContent = (order.side ? "反面" : "正面") + "已煎 " + order.counts[order.side] + " 分";
    if (!order.side) {
      actions.append(action("翻面", () => { order.side = 1; update(order.name + "已翻面。"); }));
    } else {
      actions.append(action("装盘", () => serve(order,index)));
    }
  }
  pan.append(name,skillet,status,actions);
  return pan;
}

function update(message) {
  byId("clock").textContent = clock(minute);
  const tickets = orders.map((order,i) => {
    const button = action("",() => { selected = i; update("已选" + order.name + "，请在一口空锅下锅。"); });
    const title = document.createElement("strong");
    title.textContent = order.name + " · " + order.state;
    const recipe = document.createElement("small");
    recipe.textContent = "正面 " + order.front + " 分 / 反面 " + order.back + " 分 · 最晚 " + clock(order.due);
    button.append(title,recipe);
    button.setAttribute("aria-pressed", String(i === selected));
    button.disabled = order.state !== "待下锅";
    return button;
  });
  byId("orders").replaceChildren(...tickets);
  byId("pans").replaceChildren(...pans.map(renderPan));
  byId("advance").disabled = !pans.some(Boolean);
  byId("notice").textContent = message;
}
byId("advance").onclick = () => {
  minute++;
  for (const order of pans) if (order) order.counts[order.side]++;
  update("炉时前进了一分钟。");
};
byId("restart").onclick = reset;
reset();
