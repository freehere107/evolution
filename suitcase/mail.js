import { makeRoute, itemTypes } from "./puzzle.js";

export const side = 4;
export const sample = "0001220123312331";
export const landscapes = ["海岸", "森林", "雪山"];
const letters = "ABCD";
const stamp = "#case1/";
const forbiddenText = /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u;

export function checkLayout(layout) {
  if (layout.length !== side * side || !/^[0-3]+$/.test(layout)) return "请给十六格都选好物件。";
  for (let id = 0; id < letters.length; id++) {
    const cells = Array.from(layout, (value, cell) => value === String(id) ? cell : -1).filter(cell => cell >= 0);
    const name = itemTypes[id][0];
    if (cells.length < 2 || cells.length > 6) return name + "需要占 2 至 6 格。";
    const reached = new Set([cells[0]]);
    for (const cell of reached) {
      for (const next of cells) {
        const distance = Math.abs(next % side - cell % side) + Math.abs(Math.floor(next / side) - Math.floor(cell / side));
        if (distance === 1) reached.add(next);
      }
    }
    if (reached.size !== cells.length) return "请把" + name + "的格子沿边连成一件。";
  }
  return "";
}

export function issue(draft) {
  const fault = checkLayout(draft.layout);
  if (fault) return fault;
  if (!draft.name.trim() || draft.name.length > 12 || forbiddenText.test(draft.name)) return "请写下目的地，最多 12 个字。";
  if (draft.note.length > 36 || forbiddenText.test(draft.note)) return "留言最多 36 个字，请使用单行文字。";
  if (!Number.isInteger(draft.scene) || !landscapes[draft.scene]) return "请选择一种行李签图案。";
  return "";
}

export function mailLink(draft, base) {
  if (issue(draft)) return null;
  const url = new URL("./", base);
  url.hash = stamp + [draft.layout, draft.scene, encodeURIComponent(draft.name.trim()), encodeURIComponent(draft.note.trim())].join("/");
  return url.href;
}

export function readMail(hash) {
  if (!hash.startsWith(stamp) || hash.length > 800) return null;
  const fields = hash.slice(stamp.length).split("/");
  if (fields.length !== 4 || !/^[012]$/.test(fields[1])) return null;
  try {
    const draft = { layout: fields[0], scene: Number(fields[1]), name: decodeURIComponent(fields[2]), note: decodeURIComponent(fields[3]) };
    if (issue(draft)) return null;
    const layout = draft.layout.replace(/[0-3]/g, id => letters[Number(id)]).match(/.{4}/g);
    const route = makeRoute({ layout, name: draft.name, subtitle: "朋友寄来的行李箱", code: "AIR", turns: [1, 3, 2, 1] });
    return { ...draft, route };
  } catch { return null; }
}
