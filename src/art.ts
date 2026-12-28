import type {Book} from './model'
export function artwork(b:Book,spine=false){
const c=document.createElement('canvas')
c.width=spine?96:324;c.height=480
const g=c.getContext('2d')!
g.fillStyle=b.color;g.fillRect(0,0,c.width,480)
g.fillStyle=g.strokeStyle='#ffe0a1';g.lineWidth=3;g.textAlign='center'
if(spine){
for(const y of [18,26,420,451,459])g.fillRect(0,y,96,4)
g.translate(37,224);g.rotate(Math.PI/2)
g.font='bold 39px Georgia';g.fillText(b.title,0,0,360)
}else{
g.strokeRect(12,12,300,456);g.strokeRect(20,20,284,440)
g.beginPath();g.arc(162,279,64,0,Math.PI*2);g.fill()
g.save();g.translate(162,279)
for(let i=0;i<32;i++){g.rotate(Math.PI/16);g.fillRect(-1,71,2,i%2?11:22)}
g.restore()
g.fillStyle=b.color;g.beginPath();g.moveTo(87,319);g.lineTo(132,264);g.lineTo(158,296);g.lineTo(186,249);g.lineTo(242,319);g.fill()
g.fillStyle='#fff2cf';g.font='bold 35px Georgia'
const lines=['']
for(const word of b.title.split(' ')){if(lines.at(-1)&&g.measureText(lines.at(-1)+' '+word).width>256&&lines.length<4)lines.push('');lines[lines.length-1]+=(lines.at(-1)?' ':'')+word}
lines.forEach((s,i)=>g.fillText(s,162,116+(i-(lines.length-1)/2)*37,254))
g.font='22px Georgia';g.fillText(b.author,162,427,254)
}
const grad=g.createLinearGradient(0,0,c.width,0)
grad.addColorStop(0,'#0005');grad.addColorStop(.06,'#fff2');grad.addColorStop(.1,'#0002');grad.addColorStop(.14,'#0000');grad.addColorStop(.95,'#0000');grad.addColorStop(1,'#0004')
g.fillStyle=grad;g.fillRect(0,0,c.width,480)
return c
}
