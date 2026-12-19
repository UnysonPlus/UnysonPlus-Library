// Houses, windows, garage doors and trees, built in code.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {TX} from './tx.js';
import {aged, rows} from './real.js';
export const rnd=(s=>()=>{s=s*16807%2147483647;return s/2147483647})(77);
// the scene is put together in short steps, so the page keeps answering while it is
let since=performance.now();export const rest=async()=>{if(performance.now()-since<6)return;await (window.scheduler?.yield?scheduler.yield():new Promise(r=>setTimeout(r)));since=performance.now()};
export const DOOR=[-5,.1,2.34],WALL=-5; // garage opening (x0,x1,height) and the front wall of the houses
const M={};
export const std=(c,r=.6,o={})=>new T.MeshStandardMaterial({color:c,roughness:r,...o});
const box=(x0,x1,y0,y1,z0,z1,r=0)=>{const g=r?new RoundedBoxGeometry(x1-x0,y1-y0,z1-z0,2,r):new T.BoxGeometry(x1-x0,y1-y0,z1-z0);if(r)delete g.attributes.uv,g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);return g.index?g.toNonIndexed():g};
const mesh=(gs,m,o={})=>{const q=new T.Mesh(Array.isArray(gs)?mergeGeometries(gs):gs,m);q.castShadow=o.cast!==false;q.receiveShadow=true;return q};
// real clapboards: every lap leans out at its lower edge
function siding(x0,x1,h,holes,ridge,z=0){const L=.2,P=[],K=[],UV=[],quad=(a,b,c,d,k,l)=>{P.push(...a,...b,...c,...a,...c,...d);for(const v of[k,k,l,k,l,l])K.push(v,v,v)},mid=(x0+x1)/2,half=(x1-x0)/2,top=ridge||h;
  for(let y=0;y<top-.01;y+=L){const k=y<h?1:1-(y-h)/(ridge-h),xa=mid-half*k,xb=mid+half*k;let seg=[[xa,xb]];
    for(const[a,b,c,d]of holes)if(y+L>c+.02&&y<d-.02)seg=seg.flatMap(([p,q])=>[[p,Math.min(q,a)],[Math.max(p,b),q]].filter(([m,n])=>n-m>.02));
    const n=Math.round(y/L),bd=(n*5+2)%9,uo=(n*.37)%1,v0=1-(27+113.8*(bd+1)-7)/1024,v1=1-(27+113.8*bd+5)/1024;for(const[p,q]of seg){const a=p/1.8+uo,b=q/1.8+uo,vm=v0+(v1-v0)*.8;for(const[s,t]of[[v0,vm],[vm,v1],[v0,v0]])UV.push(a,s,b,s,b,t,a,s,b,t,a,t);quad([p,y,z+.045],[q,y,z+.045],[q,y+L*.8,z+.017],[p,y+L*.8,z+.017],1,.93);quad([p,y+L*.8,z+.017],[q,y+L*.8,z+.017],[q,y+L,z+.01],[p,y+L,z+.01],.93,.22);quad([p,y,z],[q,y,z],[q,y,z+.045],[p,y,z+.045],.2,.35)}}
  const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('color',new T.Float32BufferAttribute(K,3));g.computeVertexNormals();return g}
const WHITE=()=>M.w||=aged(std(0xdedcd2,.5),.6),GLASS=()=>M.g||=std(0x1a2c33,.08,{metalness:.2,envMapIntensity:1.6});
function win(x,y,w,h,z){return{t:[box(x-w/2-.1,x+w/2+.1,y+h,y+h+.14,z,z+.1),box(x-w/2-.14,x+w/2+.14,y-.1,y,z,z+.16),box(x-w/2-.1,x-w/2,y,y+h,z,z+.09),box(x+w/2,x+w/2+.1,y,y+h,z,z+.09),box(x-.025,x+.025,y,y+h,z+.02,z+.07),box(x-w/2,x+w/2,y+h/2-.025,y+h/2+.025,z+.02,z+.07)],g:[box(x-w/2,x+w/2,y,y+h,z-.02,z+.03)]}}
// gable-fronted house. garage: opening with a roll-up door
export function house({w=15,h=5.2,ridge=9,color=0x2a7377,depth=9,garage,windows=[],door,roof=0x3b3f42,doorColor}){const G=new T.Group,x0=-w/2,x1=w/2,holes=[];if(garage)holes.push([garage[0]-.16,garage[1]+.16,0,garage[2]+.16]);
  const paint=new T.Color(color),pale=.2126*paint.r+.7152*paint.g+.0722*paint.b;paint.multiplyScalar(1+Math.max(0,pale-.5)); // the weather darkens a pale wall the most
  G.add(mesh(siding(x0,x1,h,holes,ridge),aged(std(paint,.62,{vertexColors:true,map:TX.planks,normalMap:TX['planks-n'],normalScale:new T.Vector2(1.1,1.1)}),.75)));const tr=[],gl=[];for(const a of windows){const q=win(...a,0);tr.push(...q.t);gl.push(...q.g)}
  tr.push(box(x0-.06,x0+.14,0,h,-.1,.09),box(x1-.14,x1+.06,0,h,-.1,.09));
  if(door!==undefined){tr.push(box(door-.6,door-.48,0,2.2,0,.1),box(door+.48,door+.6,0,2.2,0,.1),box(door-.6,door+.6,2.1,2.24,0,.1));G.add(mesh(box(door-.48,door+.48,0,2.1,-.02,.05,.02),std(0xcf3a0f,.45)));G.add(mesh(box(door-.9,door+.9,-.1,.14,0,1),std(0xaaa69f,.9)))}
  const sl=Math.hypot(w/2,ridge-h),an=Math.atan2(ridge-h,w/2),rf=[],rk=[];
  for(const s of[-1,1]){const a=box(-(sl/2+.35),sl/2+.2,.0,.16,-depth,.5);a.rotateZ(s<0?an:-an);a.translate(s*w/4,(h+ridge)/2+.02,0);rf.push(a);const b=box(-(sl/2+.35),sl/2+.06,-.2,.0,.0,.14);b.rotateZ(s<0?an:-an);b.translate(s*w/4,(h+ridge)/2+.02,.32);rk.push(b)}
  G.add(mesh(rf,rows(std(roof,.95),6.5,1)),mesh([...tr,...rk],WHITE()));if(gl.length)G.add(mesh(gl,GLASS()));
  G.add(mesh([box(x0,x0+.1,0,h,-depth+.5,-.05),box(x1-.1,x1,0,h,-depth+.5,-.05)],rows(std(color,.8),5,0)));
  if(garage){const[a,b,H]=garage;G.add(mesh([box(a-.16,a,0,H+.16,-.1,.12,.01),box(b,b+.16,0,H+.16,-.1,.12,.01),box(a-.16,b+.16,H,2.63,-.1,.12,.01)],WHITE()));
    const wall=std(0xb9bdbb,.9,{side:T.DoubleSide}),dado=std(0x1f6468,.8),D=6.2;G.add(mesh([box(a-.5,a-.4,0,2.7,-D,-.1),box(b+.4,b+.5,0,2.7,-D,-.1),box(a-.5,b+.5,0,2.7,-D-.1,-D),box(a-.5,b+.5,2.7,2.8,-D,-.1)],wall),mesh([box(a-.4,a-.38,0,1.1,-D,-.1),box(b+.38,b+.4,0,1.1,-D,-.1),box(a-.4,b+.4,0,1.1,-D,-D+.02)],dado,{cast:false}),mesh(box(a-.4,b+.4,-.1,.012,-D,0),std(0xa9a69f,.9),{cast:false}));
    const tube=mesh(box((a+b)/2-1.2,(a+b)/2+1.2,2.6,2.66,-2.6,-2.5),new T.MeshBasicMaterial({color:0xfffbe8}),{cast:false});G.add(tube);const li=new T.PointLight(0xfff0d0,9,9,1.6);li.position.set((a+b)/2,2.3,-2.6);G.add(li);
    // door: four slats that run up and back along a track
    const slats=[];for(let r=0;r<4;r++){const gs=[box(a,b,-.289,.289,-.045,.01,.01)],cw=(b-a)/4;for(let c=0;c<4;c++)gs.push(box(a+c*cw+.11,a+(c+1)*cw-.11,-.19,.19,.0,.035,.015));const s=new T.Group;s.add(mesh(gs,doorColor?std(doorColor,.42):WHITE()));if(r===1)s.add(mesh(box((a+b)/2-.12,(a+b)/2+.12,-.2,-.16,.03,.08),std(0x222628,.4,{metalness:.6})));G.add(s);slats.push(s)}
    G.userData.door=p=>slats.forEach((s,r)=>{const d=.2925+r*.585+p*2.5,H0=H-.12;if(d<H0){s.position.set(0,d,-.06);s.rotation.x=0}else{const k=Math.min(1,(d-H0)/.45);s.position.set(0,H0+.22*Math.sin(k*1.57),-.06-Math.max(0,d-H0));s.rotation.x=-1.57*k}});G.userData.door(0);
    for(const x of[b+.75,a-.75]){const q=std(0x20262a,.4,{metalness:.6});G.add(mesh([box(x-.07,x+.07,1.85,2.2,0,.12),new T.CylinderGeometry(.11,.11,.03,20).translate(x,2.12,.22).toNonIndexed()],q));const l=mesh(new T.CylinderGeometry(.07,.07,.24,20).translate(x,1.98,.22),std(0xffe2b0,.4,{emissive:0xffa64a,emissiveIntensity:.9}));G.add(l)}}
  return G}
export function lawn(x0,x1,z0,z1){return box(x0,x1,-.1,.05,z0,z1)}
export {box,mesh};
