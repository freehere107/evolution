import {clock, decodeMenu, foods, scheduleMenu} from "./menus.js";

const initial = decodeMenu(new URL(location.href).searchParams.get("menu")) || {picks:[3,4,5], pace:1};
const choices = document.querySelector("#choices");
const selects = initial.picks.map((id, index) => {
  const label = document.createElement("label");
  label.textContent = "第 " + (index + 1) + " 单";
  const select = document.createElement("select");
  foods.forEach((food, i) => select.add(new Option(food.name, i)));
  select.value = id;
  label.append(select);
  choices.append(label);
  return select;
});
const pace = document.querySelector("#pace");
pace.value = initial.pace;
const launch = document.querySelector("#launch");
const feedback = document.querySelector("#feedback");
const fallback = document.querySelector("#fallback");

function update() {
  const picks = selects.map(s => Number(s.value));
  const recipes = scheduleMenu({picks, pace:Number(pace.value)});
  document.querySelector("#summary-list").replaceChildren(...recipes.map(recipe => {
    const row = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = recipe.name;
    const timing = document.createElement("span");
    timing.textContent = "两面各煎 " + recipe.front + " / " + recipe.back + " 分，最晚 " + clock(recipe.due) + " 出餐";
    row.append(name, timing);
    return row;
  }));
  const url = new URL("./", location.href);
  url.searchParams.set("menu", "1-" + picks.join("") + "-" + pace.value);
  launch.href = url.href;
  feedback.textContent = "";
  fallback.hidden = true;
}
document.querySelector("form").addEventListener("change", update);
document.querySelector("#copy").addEventListener("click", async () => {
  const url = launch.href;
  try {
    await navigator.clipboard.writeText(url);
    feedback.textContent = "菜单链接已复制";
  } catch {
    fallback.hidden = false;
    const field = fallback.querySelector("input");
    field.value = url;
    field.focus();
    field.select();
  }
});
update();
