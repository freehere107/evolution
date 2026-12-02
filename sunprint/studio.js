const paper = document.querySelector("#paper");
const ctx = paper.getContext("2d");
const angle = document.querySelector("#angle");
const cursor = document.querySelector("#cursor");
const status = document.querySelector("#status");
const specimens = [
  {kind:"fern", x:295, y:495, angle:-25},
  {kind:"flower", x:505, y:700, angle:24},
];
let kind = "fern";
let printed = false;
let position = {x:400, y:500};

function stem(x, y, bend, width = 3) {
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.quadraticCurveTo(bend, y / 2, x, y);
  ctx.stroke();
}
function leaf(x,y,rotation,length,width) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0,0);
  ctx.bezierCurveTo(-width, -length*.3, -width*.45, -length*.76, 0,-length);
  ctx.bezierCurveTo(width*.65,-length*.7,width,-length*.25,0,0);
  ctx.fill();
  ctx.restore();
}
function specimen({kind, x, y, angle}) {
  ctx.save();
  ctx.translate(x,y);
  ctx.rotate(angle*Math.PI/180);
  ctx.translate(0,115);
  ctx.fillStyle = ctx.strokeStyle = printed ? "#e0ecd5" : "#486e47";
  ctx.lineCap = "round";
  if (kind === "fern") {
    stem(0,-330,0,4);
    for(let n=0;n<18;n++) {
      const length=17+80*Math.pow(1-n/18,.8);
      for(const side of [-1,1]) {
        ctx.save(); ctx.translate(0,-34-n*16); ctx.rotate(side*.99);
        stem(0,-length,0,2);
        for(let k=0;k<8;k++) {
          const size=length*(1-k/9)*.21;
          leaf(0,-length*k/8,-.67,size,size*.2);
          leaf(0,-length*k/8,.67,size,size*.2);
        }
        ctx.restore();
      }
    }
  } else if(kind === "willow") {
    stem(0,-305,0,4);
    for(let n=0;n<11;n++) leaf(0,-25-n*23,n%2 ? .85 : -.8,100-n*4,15-n*.6);
  } else {
    for(const [x,y,bend] of [[-68,-175,-25],[12,-273,-18],[72,-211,34],[-30,-217,10]]) {
      stem(x,y,bend,3);
      for(let petal=0;petal<8;petal++) leaf(x,y,petal*Math.PI/4,21,7);
      ctx.beginPath(); ctx.arc(x,y,5,0,2*Math.PI); ctx.fill();
    }
    leaf(0,-55,.75,65,12); leaf(0,-82,-.85,59,10);
  }
  ctx.restore();
}
function draw() {
  ctx.fillStyle = printed ? "#f3eddc" : "#ece7c7";
  ctx.fillRect(0,0,paper.width,paper.height);
  ctx.save();
  ctx.beginPath(); ctx.rect(25,25,750,950); ctx.clip();
  const wash = ctx.createLinearGradient(0,0,800,1000);
  wash.addColorStop(0,printed ? "#285b86" : "#c9d8ae");
  wash.addColorStop(.48,printed ? "#174676" : "#dbe1bc");
  wash.addColorStop(1,printed ? "#112d54" : "#b9ceab");
  ctx.fillStyle=wash; ctx.fillRect(0,0,800,1000);
  specimens.forEach(specimen);
  // Keep the paper grain stationary while the arrangement changes.
  let seed=73;
  function grain(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  ctx.fillStyle=printed ? "#e3ebdc45" : "#526d4533";
  for(let i=0;i<7200;i++) ctx.fillRect(grain()*800,grain()*1000,1.4,1.4);
  ctx.restore();
  document.querySelector("#undo").disabled = !specimens.length;
  document.querySelector("#expose").disabled = !specimens.length;
  status.textContent = printed ? "已显影，印相上有 " + specimens.length + " 枝标本。" : "纸上有 " + specimens.length + " 枝标本。";
}
function place() { specimens.push({kind,...position,angle:Number(angle.value)}); draw(); }
document.querySelectorAll("[data-kind]").forEach(button => {
  button.onclick = () => {
    kind = button.dataset.kind;
    document.querySelectorAll("[data-kind]").forEach(b=>b.setAttribute("aria-pressed", String(b===button)));
  };
});
angle.oninput = () => { document.querySelector("#degrees").value = angle.value + "°"; };
paper.onclick = event => {
  if(printed) return;
  const rect = paper.getBoundingClientRect();
  position={x:(event.clientX-rect.left)*800/rect.width,y:(event.clientY-rect.top)*1000/rect.height};
  cursor.hidden=true; place();
};
paper.onkeydown = event => {
  if(printed) return;
  const delta={ArrowLeft:[-32,0],ArrowRight:[32,0],ArrowUp:[0,-32],ArrowDown:[0,32]}[event.key];
  if(delta) {
    event.preventDefault();
    position.x=Math.max(25,Math.min(775,position.x+delta[0]));
    position.y=Math.max(25,Math.min(975,position.y+delta[1]));
    cursor.style.left=position.x/8+"%";cursor.style.top=position.y/10+"%";cursor.hidden=false;
  } else if(event.key==="Enter" || event.key===" ") {event.preventDefault();place();}
};
paper.onblur = () => {cursor.hidden=true;};
document.querySelector("#undo").onclick = () => {specimens.pop(); draw();};
function phase(showPrint) {
  printed=showPrint; cursor.hidden=true;
  document.querySelector("#arrange").hidden=printed;
  document.querySelector("#printed").hidden=!printed;
  document.querySelector("#sheet").textContent=printed ? "蓝晒印相" : "感光纸";
  paper.tabIndex=printed ? -1 : 0;
  paper.classList.toggle("done",printed);
  paper.setAttribute("aria-label",printed ? "已显影的蓝晒印相" : "标本摆放纸面");
  draw();
  document.querySelector(printed ? "#save" : "[aria-pressed=true]").focus();
}
document.querySelector("#expose").onclick=()=>phase(true);
document.querySelector("#resume").onclick=()=>phase(false);
document.querySelector("#save").onclick=()=>{
  const link=document.createElement("a");link.download="日影-蓝晒.png";link.href=paper.toDataURL("image/png");link.click();
};
draw();
