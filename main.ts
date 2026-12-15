import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// All artwork is drawn here: no fonts, libraries, or external assets.
const W = 1024, H = 1024, S = 2, SW = W * S;
const pixels = new Uint8Array(SW * H * S * 3);
type Point = [number, number];
const ink = '#46352e', gold = '#eeb957', light = '#ffda83', shade = '#cd883a';
function rgb(hex: string): number[] { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
function span(y: number, x0: number, x1: number, c: number[]) {
  if (y < 0 || y >= H * S) return;
  const end = Math.min(SW - 1, Math.floor(x1));
  for (let x = Math.max(0, Math.ceil(x0)); x <= end; x++) {
    const i = (y * SW + x) * 3; pixels[i] = c[0]; pixels[i + 1] = c[1]; pixels[i + 2] = c[2];
  }
}
function poly(points: Point[], color: string) {
  const p = points.map(([x,y]) => [x*S,y*S]); const c = rgb(color);
  const lo = Math.max(0, Math.floor(Math.min(...p.map(p=>p[1]))));
  const hi = Math.min(H*S-1, Math.ceil(Math.max(...p.map(p=>p[1]))));
  for (let y=lo;y<=hi;y++) {
    const xs: number[] = [], scan=y+.5;
    for (let i=0,j=p.length-1;i<p.length;j=i++) {
      const a=p[i],b=p[j];
      if ((a[1]>scan)!==(b[1]>scan)) xs.push(a[0]+(scan-a[1])*(b[0]-a[0])/(b[1]-a[1]));
    }
    xs.sort((a,b)=>a-b);
    for(let i=0;i+1<xs.length;i+=2) span(y,xs[i]-.5,xs[i+1]-.5,c);
  }
}
function ellipse(x:number,y:number,rx:number,ry:number,color:string) {
  const c=rgb(color);
  for(let yy=Math.floor((y-ry)*S);yy<=(y+ry)*S;yy++) {
    const t=(yy+.5-y*S)/(ry*S); if(Math.abs(t)>1) continue;
    const dx=rx*S*Math.sqrt(1-t*t); span(yy,x*S-dx-.5,x*S+dx-.5,c);
  }
}
function line(a:Point,b:Point,width:number,color=ink) {
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
  if(!len) return;
  const nx=-dy/len*width/2,ny=dx/len*width/2;
  poly([[a[0]+nx,a[1]+ny],[b[0]+nx,b[1]+ny],[b[0]-nx,b[1]-ny],[a[0]-nx,a[1]-ny]],color);
  ellipse(...a,width/2,width/2,color); ellipse(...b,width/2,width/2,color);
}
function stroke(p:Point[],width=5,color=ink,closed=false) {
  for(let i=1;i<p.length;i++) line(p[i-1],p[i],width,color);
  if(closed) line(p[p.length-1],p[0],width,color);
}
function shape(p:Point[],color:string,width=6) { poly(p,color); stroke(p,width,ink,true); }
function oval(x:number,y:number,rx:number,ry:number,color:string,w=6) {
  ellipse(x,y,rx,ry,ink); ellipse(x,y,rx-w,ry-w,color);
}
function curve(p:Point[],width=5,color=ink) { stroke(p,width,color); }
// Cubic paths, flattened into small segments for the software rasterizer.
function path(start:Point, segments:number[][]):Point[] {
  let a=start; const out:Point[]=[a];
  for(const v of segments) {
    const [bx,by,cx,cy,dx,dy]=v;
    for(let i=1;i<=24;i++) { const t=i/24,u=1-t; out.push([u*u*u*a[0]+3*u*u*t*bx+3*u*t*t*cx+t*t*t*dx,u*u*u*a[1]+3*u*u*t*by+3*u*t*t*cy+t*t*t*dy]); }
    a=[dx,dy];
  } return out;
}
let seed=1738;
function random(){ seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296; }
function fluff(x:number,y:number,s:number,rotation=0) {
  const p:Point[]=[];
  // A scalloped, single-outline cotton silhouette.
  for(let i=0;i<72;i++) {
    const a=i/72*Math.PI*2, r=1+.16*Math.cos(a*6);
    p.push([x+Math.cos(a+rotation)*s*r,y+Math.sin(a+rotation)*s*.67*r]);
  }
  shape(p,'#fffdf4',2.4);
  curve(path([x-s*.55,y+s*.14],[[x-s*.16,y+s*.45,x+s*.15,y+s*.44,x+s*.4,y+s*.13]]),2,'#d8dfd7');
}

// Warm wall, modest background details, and the floor.
poly([[0,0],[1024,0],[1024,1024],[0,1024]],'#f4e4c8');
poly([[0,785],[1024,785],[1024,1024],[0,1024]],'#cfa27c');
line([0,786],[1024,786],8,'#9a7359');
line([0,798],[1024,798],4,'#edc59b');
for(const y of [870,960]) line([0,y],[1024,y],2,'#b98d69');
for(const [x,y] of [[190,800],[710,870],[390,960]]) line([x,y],[x+35,y+69],2,'#b98d69');
// Framed bone on the wall.
shape([[124,133],[298,133],[298,289],[124,289]],'#ac704b',5);
shape([[137,146],[285,146],[285,276],[137,276]],'#fff4dc',3);
line([181,228],[244,191],19,'#d8ab6e');
for(const [x,y] of [[174,221],[184,237],[239,181],[250,197]]) ellipse(x,y,12,12,'#d8ab6e');
// Lamp stays behind the hero.
line([882,277],[882,672],8,'#725946'); oval(882,679,55,12,'#997853',4);
shape([[831,159],[930,159],[964,293],[798,293]],'#e6ae70',5);
line([819,280],[944,280],3,'#f7d295');
// Rug and soft sofa shadow.
ellipse(518,875,443,103,'#e9cba3');
ellipse(515,840,400,47,'#b18d72');
ellipse(515,834,357,28,'#9e7b65');
// Legs, sofa back, and cushions.
shape([[181,766],[215,766],[207,850],[180,850]],'#775442');
shape([[808,766],[840,766],[850,850],[822,850]],'#775442');
shape(path([143,625],[[119,548,129,406,180,384],[306,358,734,358,843,388],[891,411,888,561,864,645],[667,694,329,691,143,625]]),'#527c78',7);
shape(path([177,575],[[159,511,169,438,203,426],[288,410,390,414,458,426],[482,464,478,548,461,591],[347,604,242,605,177,575]]),'#739a90',5);
shape(path([486,588],[[479,534,478,459,502,425],[602,412,728,416,812,434],[852,475,851,553,830,592],[705,612,586,607,486,588]]),'#739a90',5);
curve(path([194,450],[[268,432,360,433,430,444]]),3,'#91b0a3');
// Seat and rolled arms.
shape(path([147,610],[[319,578,704,577,864,614],[883,662,879,734,852,774],[652,803,323,804,157,772],[137,726,131,664,147,610]]),'#648c82',7);
shape(path([159,673],[[323,650,692,651,853,678],[866,709,864,754,846,775],[653,798,328,798,164,773],[151,746,148,706,159,673]]),'#466e68',5);
shape(path([116,551],[[84,552,79,584,92,617],[109,651,107,725,126,765],[140,783,175,786,192,767],[202,731,183,644,183,602],[181,572,147,546,116,551]]),'#759c90',7);
shape(path([856,599],[[851,564,886,548,911,559],[945,568,947,594,932,626],[915,662,926,732,903,766],[889,786,856,782,840,768],[829,725,843,642,856,599]]),'#759c90',7);
// Ruined cushion: a displaced corner, unmistakable dark opening, frayed torn lip.
shape([[201,622],[389,590],[477,630],[457,712],[242,730],[202,702]],'#9db4a0',6);
shape([[244,641],[277,628],[293,641],[314,615],[334,635],[358,614],[378,637],[407,627],[430,650],[413,677],[384,668],[363,690],[337,673],[312,698],[292,677],[267,689]],'#352e2a',5);
poly([[250,642],[278,638],[292,650],[315,629],[334,645],[358,628],[377,649],[407,640],[421,651],[396,651],[379,660],[359,646],[337,660],[313,648],[292,662],[271,651]],'#f3ead6');
for(const [x,y] of [[260,679],[293,686],[333,684],[373,677],[409,664]]) {
  line([x,y],[x-8,y+16],2,'#e0dac4'); line([x+3,y],[x+8,y+13],2,'#e0dac4');
}
// A hanging upholstery flap and overflowing trail connect the explosion to the floor.
shape([[289,681],[311,698],[337,673],[363,690],[350,727],[328,718],[312,746],[301,715],[280,722]],'#88a38f',4);
line([308,706],[312,729],2,'#dce0c9');
fluff(286,655,29); fluff(342,644,31); fluff(386,661,24);
fluff(272,688,22,.3); fluff(263,714,18,-.4);
fluff(276,748,15,.6); fluff(252,783,22,.1);
fluff(279,807,20,.4); fluff(330,820,18,-.3);
// Proud tail, curving away from the body and up.
shape(path([646,681],[[715,713,782,677,777,609],[776,580,797,560,811,574],[851,626,821,707,772,738],[729,765,669,754,634,727],[623,710,627,688,646,681]]),gold,6);
curve(path([689,725],[[749,738,799,684,801,622]]),4,shade);
// Upright dog torso, haunches, and chest bib.
shape(path([493,479],[[463,520,461,564,447,620],[418,649,427,716,456,735],[509,756,624,759,674,734],[703,699,677,645,655,619],[649,551,629,506,613,478],[573,456,530,457,493,479]]),gold,7);
ellipse(473,686,34,45,'#d99b44'); ellipse(648,688,34,45,'#d99b44');
shape(path([510,489],[[525,477,586,477,606,497],[620,532,611,554,623,579],[604,577,606,601,591,615],[574,605,570,635,550,644],[543,621,521,625,516,604],[493,603,505,578,490,568],[508,551,495,517,510,489]]),'#ffe3a0',3);
// Long straight forelegs make the innocent posture read immediately.
shape(path([492,581],[[486,628,487,674,482,711],[465,720,463,740,484,748],[503,754,530,751,541,741],[546,707,537,645,540,614]]),gold,5);
shape(path([585,608],[[580,651,581,706,582,737],[595,754,637,755,652,741],[662,727,647,714,634,709],[634,663,633,626,627,584]]),gold,5);
curve([[490,732],[491,743]],3); curve([[505,733],[506,746]],3);
curve([[612,733],[613,747]],3); curve([[628,731],[629,745]],3);
// Head silhouette and relaxed hanging ears.
shape(path([462,350],[[462,291,507,258,557,260],[621,255,665,295,663,354],[679,403,652,467,615,488],[581,515,520,507,483,477],[452,447,439,395,462,350]]),gold,7);
shape(path([474,318],[[438,304,411,339,414,380],[414,418,425,456,450,479],[464,492,482,481,487,463],[471,417,490,360,474,318]]),'#ce8d3c',6);
curve(path([451,340],[[433,369,438,420,454,448]]),4,'#b87833');
shape(path([641,317],[[675,307,703,341,700,382],[699,420,687,457,665,474],[649,487,636,475,636,457],[649,419,629,355,641,317]]),'#ce8d3c',6);
curve(path([665,339],[[683,367,676,414,662,444]]),4,'#b87833');
// Forehead glow, cheek tufts, lifted muzzle.
ellipse(552,331,64,51,'#f8c86c');
poly([[477,402],[465,422],[480,420],[474,440],[494,432]],gold);
poly([[637,400],[652,420],[639,418],[646,438],[625,430]],gold);
// Calm, half-lidded eyes and confident brows.
curve(path([492,369],[[503,361,515,361,524,367]]),5,'#a46a2e');
curve(path([586,366],[[596,359,612,358,621,365]]),5,'#a46a2e');
curve(path([491,389],[[501,383,516,383,525,389]]),5);
curve(path([584,388],[[596,382,610,382,619,387]]),5);
ellipse(510,390,4,5,ink); ellipse(598,389,4,5,ink);
// Closed mouth, high chin: not a panting or apologetic dog.
shape(path([504,409],[[520,391,539,398,551,402],[566,394,589,394,608,409],[634,432,617,461,594,470],[568,484,526,479,507,463],[485,448,483,428,504,409]]),light,4);
shape(path([535,407],[[542,402,561,402,570,406],[574,410,565,424,553,426],[544,426,533,417,535,407]]),'#40352f',3);
ellipse(548,409,7,2,'#8d8170');
curve(path([553,426],[[552,430,553,433,553,436],[539,440,524,440,513,437]]),4);
curve(path([553,436],[[568,440,588,438,599,433]]),4);
curve(path([532,466],[[547,471,569,473,587,465]]),3,'#ce9b4d');
// Airborne stuffing, with loose fibers and a few motion marks.
for(const [x,y,s] of [[209,461,21],[291,391,17],[367,506,26],[337,307,16],[737,398,22],[805,477,17],[742,256,14],[405,210,14],[217,765,22],[312,804,29],[395,846,19],[717,802,29],[796,854,21],[150,885,15],[582,897,18],[858,921,17]] as number[][]) fluff(x,y,s,random()*2);
for(let i=0;i<24;i++) {
  const x=170+random()*690,y=805+random()*127;
  ellipse(x,y,2+random()*3,1.5+random()*2,'#fffaf0');
}
curve(path([294,472],[[283,454,285,440,289,429]]),2,'#a99880');
curve(path([752,340],[[763,326,766,311,762,301]]),2,'#a99880');
curve(path([352,798],[[367,791,378,790,388,791]]),2,'#a99880');
// Damning evidence, perched on an entirely unbothered head.
fluff(537,266,23,-.2); fluff(569,264,15,.4);
fluff(624,559,15,.2);
// A few cotton strands escaping the torn cushion.
curve(path([259,625],[[245,603,249,588,238,580]]),2,'#fffdf4');
curve(path([387,622],[[407,600,419,602,422,586]]),3,'#fffdf4');

// Box-filter antialiasing into a standard 8-bit RGB PNG.
const raw=Buffer.alloc((W*3+1)*H);
for(let y=0;y<H;y++) for(let x=0;x<W;x++) for(let c=0;c<3;c++) {
  let n=0;
  for(let yy=0;yy<S;yy++) for(let xx=0;xx<S;xx++) n+=pixels[((y*S+yy)*SW+x*S+xx)*3+c];
  raw[y*(W*3+1)+1+x*3+c]=Math.round(n/(S*S));
}
const table=new Uint32Array(256);
for(let n=0;n<256;n++){ let c=n; for(let k=0;k<8;k++) c=(c&1)?0xedb88320^(c>>>1):c>>>1; table[n]=c>>>0; }
function crc32(b:Buffer){ let c=0xffffffff; for(const v of b)c=table[(c^v)&255]^(c>>>8); return (c^0xffffffff)>>>0; }
function chunk(type:string,data:Buffer){
  const name=Buffer.from(type),out=Buffer.alloc(data.length+12);
  out.writeUInt32BE(data.length,0);name.copy(out,4);data.copy(out,8);
  out.writeUInt32BE(crc32(Buffer.concat([name,data])),out.length-4);return out;
}
const header=Buffer.alloc(13);header.writeUInt32BE(W,0);header.writeUInt32BE(H,4);header[8]=8;header[9]=2;
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]);
if(png.length>1024*1024) throw new Error(`PNG exceeds 1 MiB: ${png.length}`);
const dir=process.env.MAKEFUN_OUTPUT_DIR||'/output';mkdirSync(dir,{recursive:true});writeFileSync(join(dir,'entry.png'),png);
console.log(`entry.png: ${png.length} bytes; ${W}x${H}`);
