// stacks things in the trailer by their real shape: each thing has a map of its top and its underside on a 7 cm grid
export const C=.07,BX=3.5,BZ=1.46,NX=Math.floor(BX/C),NZ=Math.floor(BZ/C);
export function maps(tris,yaw){ // tris: Float32Array of triangle corners, standing on y=0, centred
  const co=Math.cos(yaw),si=Math.sin(yaw);let a=1e9,b=-1e9,c=1e9,d=-1e9;const P=new Float32Array(tris.length);
  for(let i=0;i<tris.length;i+=3){const x=tris[i]*co+tris[i+2]*si,z=-tris[i]*si+tris[i+2]*co;P[i]=x;P[i+1]=tris[i+1];P[i+2]=z;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,z);d=Math.max(d,z)}
  const w=Math.max(1,Math.ceil((b-a)/C-.15)),h=Math.max(1,Math.ceil((d-c)/C-.15)),t=new Float32Array(w*h).fill(-1),u=new Float32Array(w*h).fill(9);
  for(let i=0;i<P.length;i+=9){const n=Math.min(14,1+Math.ceil(Math.max(Math.abs(P[i]-P[i+3]),Math.abs(P[i]-P[i+6]),Math.abs(P[i+3]-P[i+6]),Math.abs(P[i+2]-P[i+5]),Math.abs(P[i+2]-P[i+8]),Math.abs(P[i+5]-P[i+8]))/C*1.5));
    for(let p=0;p<=n;p++)for(let q=0;q<=n-p;q++){const r=n-p-q,X=(P[i]*p+P[i+3]*q+P[i+6]*r)/n,Y=(P[i+1]*p+P[i+4]*q+P[i+7]*r)/n,Z=(P[i+2]*p+P[i+5]*q+P[i+8]*r)/n,k=Math.max(0,Math.min(h-1,Math.floor((Z-c)/C)))*w+Math.max(0,Math.min(w-1,Math.floor((X-a)/C)));if(Y>t[k])t[k]=Y;if(Y<u[k])u[k]=Y}}
  return{w,h,t,u,yaw,cx:(a+b)/2,cz:(c+d)/2,top:Math.max(...t)}}
export function pack(list,IT){const H=new Float32Array(NX*NZ),out={};
  for(const k of list){let best=null,bc=1e9;for(const m of IT[k].maps){if(m.w>NX||m.h>NZ)continue;
      for(let z=0;z<=NZ-m.h;z++)for(let x=0;x<=NX-m.w;x++){let y=0;for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){const q=j*m.w+i;if(m.t[q]<0)continue;const v=H[(z+j)*NX+x+i]-m.u[q];if(v>y)y=v}
        let gap=0,n=0;for(let j=0;j<m.h;j+=2)for(let i=0;i<m.w;i+=2){const q=j*m.w+i;if(m.t[q]<0||m.u[q]>.15)continue;n++;gap+=Math.min(.6,y+m.u[q]-H[(z+j)*NX+x+i])}
        const c=y+m.top*.55+gap/Math.max(1,n)*1.5+(IT[k].tall?z:NZ-m.h-z)*.012+x*.0015;if(c<bc){bc=c;best={m,x,y,z}}}}
    if(!best)continue;const{m,x,y,z}=best;for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){const q=j*m.w+i;if(m.t[q]>=0)H[(z+j)*NX+x+i]=Math.max(H[(z+j)*NX+x+i],y+m.t[q])}
    const s=IT[k].tw||0;out[k]={x:-BX/2+(x+m.w/2)*C-m.cx,y:Math.max(0,y-.02),z:-BZ/2+(z+m.h/2)*C-m.cz,yaw:m.yaw+(y>.2?s:s*.35)}}
  return out}
