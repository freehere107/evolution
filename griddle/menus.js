export const foods = [
  {name:"蜂蜜吐司", kind:"toast", front:1, back:1},
  {name:"玉米松饼", kind:"cake", front:2, back:1},
  {name:"香草薯饼", kind:"potato", front:2, back:2},
  {name:"莓果法吐", kind:"toast", front:2, back:3},
  {name:"芝麻烧饼", kind:"cake", front:3, back:1},
  {name:"南瓜煎饼", kind:"potato", front:1, back:3}
];

export const shifts = ["赶早班", "街坊班", "慢早班"];

export function decodeMenu(value) {
  if (!value || !/^1-[0-5]{3}-[0-2]$/.test(value)) return null;
  const [, dishes, pace] = value.split("-");
  return {picks:Array.from(dishes, Number), pace:Number(pace)};
}

export function scheduleMenu({picks, pace}) {
  const freeAt = [0, 0];
  return picks.map(id => {
    const food = foods[id];
    const pan = freeAt[0] <= freeAt[1] ? 0 : 1;
    freeAt[pan] += food.front + food.back;
    return {...food, due:freeAt[pan] + pace};
  });
}

export function clock(minute) {
  const hours = (7 + Math.floor(minute / 60)) % 24;
  return [hours, minute % 60].map(value => String(value).padStart(2, "0")).join(":");
}
