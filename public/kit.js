// Shapes, colours, the kampung and the character bodies. Built from simple solids, no model files.
import * as T from 'three';
import {LOOK} from './foes.js';
export {T};
export const C={navy:0x17324d,red:0xe03a2b,white:0xf6fbf7,yellow:0xffd25e,blue:0x2b7fb8,green:0x2b9c6c,roof:0xc24a2c,mint:0x7ed1a7,black:0x1a1412,sk1:0xb0693f,sk2:0xc98c60,sk3:0x8f5532,sk4:0xb97a50};
let SEG=20;export const detail=n=>{SEG=n};
const V=(a)=>new T.Vector3(...a);
export const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.72,...o});
export function mesh(g,m,p,parent,r){const x=new T.Mesh(g,m.isMaterial?m:M(m));if(p)x.position.set(...p);if(r)x.rotation.set(...r);x.castShadow=x.receiveShadow=true;parent&&parent.add(x);return x}
export function limb(p,a,b,r,m,r2){a=V(a);b=V(b);const d=b.clone().sub(a),L=d.length();const g=new T.CylinderGeometry(r2??r,r,L,SEG);const x=mesh(g,m,null,p);x.position.copy(a).addScaledVector(d,.5);x.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
 mesh(new T.SphereGeometry(r,SEG,SEG*.7|0),m,a.toArray(),p);mesh(new T.SphereGeometry(r2??r,SEG,SEG*.7|0),m,b.toArray(),p);return x}
export function tex(w,h,f,rep){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t}
const hex=c=>'#'+c.toString(16).padStart(6,'0');
const batik=()=>tex(128,128,(g)=>{g.fillStyle='#8a4b1f';g.fillRect(0,0,128,128);g.fillStyle='#ffd25e';g.beginPath();g.moveTo(64,14);g.lineTo(106,64);g.lineTo(64,114);g.lineTo(22,64);g.fill();g.fillStyle='#5e3010';g.beginPath();g.arc(64,64,20,0,7);g.fill();g.fillStyle='#ffd25e';g.beginPath();g.arc(64,64,8,0,7);g.fill();g.fillStyle='#d98b3a';for(const[x,y]of[[0,0],[128,0],[0,128],[128,128]]){g.beginPath();g.arc(x,y,16,0,7);g.fill()}},[7,3]);
const plaid=()=>tex(128,128,(g)=>{g.fillStyle='#2b7fb8';g.fillRect(0,0,128,128);g.fillStyle='#17486b99';g.fillRect(0,0,50,128);g.fillRect(0,0,128,50);g.fillStyle='#bfe0ee';g.fillRect(80,0,8,128);g.fillRect(0,80,128,8)},[8,4]);
const flor=(bg)=>tex(256,256,(g)=>{g.fillStyle=bg;g.fillRect(0,0,256,256);for(const[x,y]of[[60,60],[190,190]]){g.fillStyle='#f6fbf7';for(let i=0;i<5;i++){g.beginPath();g.arc(x+22*Math.cos(i*1.257),y+22*Math.sin(i*1.257),17,0,7);g.fill()}g.fillStyle='#ffd25e';g.beginPath();g.arc(x,y,13,0,7);g.fill()}},[5,4]);
export function racket(col){const g=new T.Group();limb(g,[0,-.1,0],[0,.12,0],.027,M(col));limb(g,[0,.12,0],[0,.42,0],.012,M(C.white,{metalness:.3,roughness:.3}));
 const h=new T.Group();h.position.y=.6;h.scale.set(1,1.22,1);g.add(h);mesh(new T.TorusGeometry(.155,.016,12,48),M(col,{roughness:.35}),null,h);
 const s=M(C.white);for(let i=-5;i<=5;i++){const x=i*.026,l=Math.sqrt(.155**2-x*x);const a=new T.CylinderGeometry(.0024,.0024,2*l,5);mesh(a,s,[x,0,0],h);mesh(a,s,[0,x,0],h,[0,0,Math.PI/2])}return g}
export function shuttle(s=1){const g=new T.Group();mesh(new T.SphereGeometry(.045,20,14),M(C.yellow),[0,0,0],g);mesh(new T.CylinderGeometry(.047,.047,.02,20),C.red,[0,.012,0],g);
 const f=M(0xffffff,{side:T.DoubleSide,emissive:0x8899a0,emissiveIntensity:.35});for(let i=0;i<12;i++){const a=i/12*6.283;const p=new T.Group();p.rotation.y=a;g.add(p);const q=mesh(new T.PlaneGeometry(.052,.17),f,[0,.11,.075],p);q.rotation.x=.36}
 mesh(new T.TorusGeometry(.066,.004,6,30),M(0x9db7b4),[0,.08,0],g,[Math.PI/2,0,0]);g.scale.setScalar(s);return g}
export const POSE={
 ready:{hp:.62,kL:[.2,.34,.1],fL:[.23,.07,0],kR:[-.2,.34,.1],fR:[-.23,.07,0],eL:[.45,.86,.12],hL:[.4,.98,.36],eR:[-.46,.86,.1],hR:[-.44,1.0,.36],rr:[.25,0,.3]},
 proud:{hp:.64,kL:[.15,.35,.03],fL:[.17,.07,0],kR:[-.15,.35,.03],fR:[-.17,.07,0],eL:[.5,.84,-.04],hL:[.27,.68,.16],eR:[-.46,.84,.06],hR:[-.5,1.06,.24],rr:[.05,0,.18]},
 smash:{hp:.64,kL:[.28,.46,.18],fL:[.24,.16,-.1],kR:[-.2,.42,-.1],fR:[-.34,.28,-.42],eL:[.5,1.12,.12],hL:[.62,1.42,.24],eR:[-.46,1.24,.0],hR:[-.5,1.58,.12],rr:[.35,0,.12]},
 win:{hp:.64,kL:[.17,.35,.05],fL:[.2,.07,0],kR:[-.17,.35,.03],fR:[-.2,.07,0],eL:[.5,1.16,.06],hL:[.5,1.52,.14],eR:[-.48,1.16,.04],hR:[-.52,1.5,.1],rr:[.05,0,.2]}};
export function person(k,pose='ready',o={}){
 const P={...POSE[pose],...o.pose},g=new T.Group();
 const skin={raka:C.sk1,sari:C.sk2,satpam:C.sk3,rt:C.sk4,ningsih:C.sk2,jamu:C.sk1,bocah:C.sk1,balita:C.sk2}[k]??LOOK[k].skin;const Lk=LOOK[k];const S=M(skin,{roughness:.6});
 const fem=['sari','ningsih','jamu'].includes(k)||!!Lk?.fem, player=k=='raka'||k=='sari';
 const col={raka:C.red,sari:C.red,satpam:C.white,rt:C.roof,ningsih:0xd9487d,jamu:0x8d5fc0,bocah:C.yellow,balita:0xff9f5a}[k]??Lk.col;const child=k=='bocah'||k=='balita';
 const topM=k=='rt'?M(0xffffff,{map:batik()}):k=='ningsih'?M(0xffffff,{map:flor('#d9487d')}):M(o.tint||col);
 const long=k=='rt'||k=='ningsih'||k=='jamu';const bare=k=='raka'||Lk?.sleeve=='none';
 // legs
 const pants=k=='satpam'?M(C.navy):null;
 if(!o.rig)for(const s of['L','R']){const sx=s=='L'?1:-1,kn=P['k'+s],ft=P['f'+s],h=[sx*.12,P.hp,0];
  limb(g,h,kn,.098,pants||S,.082);limb(g,kn,ft,.08,pants||S,.062);
  if(player||child){const t=.55,mid=h.map((v,i)=>v+(kn[i]-v)*t);limb(g,h,mid,.135,M(k=='bocah'?C.blue:k=='balita'?C.mint:C.navy),.14)}
  const fg=new T.Group();fg.position.set(...ft);if(pose=='smash')fg.rotation.x=s=='R'?1.2:.5;fg.rotation.y=sx*.25;g.add(fg);
  if(k=='satpam'){const b=mesh(new T.SphereGeometry(.1,20,14),M(0x111c22,{roughness:.3}),[0,-.01,.05],fg);b.scale.set(.85,.62,1.45)}
  else if(player){const b=mesh(new T.SphereGeometry(.1,20,14),C.white,[0,0,.05],fg);b.scale.set(.85,.65,1.4);const q=mesh(new T.SphereGeometry(.103,20,14),k=='raka'?C.blue:C.yellow,[0,-.035,.05],fg);q.scale.set(.87,.35,1.42);limb(g,ft,[ft[0]+(kn[0]-ft[0])*.35,ft[1]+(kn[1]-ft[1])*.35,ft[2]+(kn[2]-ft[2])*.35],.072,M(C.white),.076)}
  else{const b=mesh(new T.SphereGeometry(.085,20,14),S,[0,-.005,.05],fg);b.scale.set(.85,.55,1.4);const q=mesh(new T.SphereGeometry(.1,20,14),C.yellow,[0,-.045,.05],fg);q.scale.set(.9,.22,1.45);mesh(new T.TorusGeometry(.066,.014,8,20,Math.PI),C.blue,[0,-.03,.07],fg)}
 }
 // torso
 const tg=new T.Group();tg.scale.z=.78;g.add(tg);const w=fem?.94:1,b=P.hp;g.userData={skin:S,top:topM,w,child,player};
 const prof=[[.0,b-.09],[.17,b-.08],[.235*w,b-.01],[(fem?.215:.24)*w,b+.12],[.262*w,b+.3],[.25*w,b+.4],[.19,b+.47],[.1,b+.5],[0,b+.5]].map(p=>new T.Vector2(...p));
 mesh(new T.LatheGeometry(prof,40),topM,null,tg);
 if(child){mesh(new T.CylinderGeometry(.243,.226,.13,40),k=='bocah'?C.blue:C.mint,[0,b-.03,0],tg);const st=mesh(new T.CylinderGeometry(.268,.263,.05,40),C.white,[0,b+.27,0],tg);const st2=mesh(new T.CylinderGeometry(.262,.256,.05,40),C.white,[0,b+.17,0],tg)}
 if(player){mesh(new T.CylinderGeometry(.242*w,.225,.13,40),C.navy,[0,b-.03,0],tg);
  const num=tex(256,256,(c)=>{c.font='150px "Bowlby One"';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f6fbf7';c.fillText(k=='raka'?'17':'8',128,138)});
  for(const a of[0,Math.PI]){const q=mesh(new T.CylinderGeometry(.268*w,.25*w,.27,24,1,true,-.52+a,1.04),new T.MeshStandardMaterial({map:num,transparent:true,roughness:.8}),[0,b+.23,0],tg);q.castShadow=false}
 }
 if(k=='satpam'){mesh(new T.CylinderGeometry(.248,.248,.07,40),0x111c22,[0,b+.0,0],tg);mesh(new T.BoxGeometry(.09,.07,.02),C.yellow,[0,b,.25],tg);limb(g,[0,b+.44,.165],[0,b+.17,.205],.022,M(C.navy),.036);mesh(new T.CylinderGeometry(.04,.04,.015,5),C.yellow,[.13,b+.32,.185],g,[1.45,0,0])}
 if(k=='rt')mesh(new T.LatheGeometry([[.25,b+.06],[.265,b-.05],[.27,b-.3],[.285,.12],[.0,.12]].map(p=>new T.Vector2(...p)),40),M(0xffffff,{map:plaid(),side:T.DoubleSide}),null,tg);
 if(k=='ningsih')mesh(new T.LatheGeometry([[.2,b+.1],[.27,b-.05],[.33,b-.3],[.37,.17],[.0,.17]].map(p=>new T.Vector2(...p)),40),topM,null,tg);
 if(k=='jamu'){mesh(new T.LatheGeometry([[.22,b+.1],[.262,b-.05],[.25,b-.14]].map(p=>new T.Vector2(...p)),40),topM,null,tg).material.side=T.DoubleSide;mesh(new T.LatheGeometry([[.235,b],[.25,b-.14],[.24,.3],[.225,.12],[.0,.12]].map(p=>new T.Vector2(...p)),40),M(0xffffff,{map:batik()}),null,tg);const sash=mesh(new T.TorusGeometry(.262,.035,12,40),C.yellow,[0,b+.2,0],tg,[Math.PI/2,.62,0]);sash.scale.z=1.4}
 // arms
 const ay=b+.41;if(o.rig)for(const x of[-1,1])mesh(new T.SphereGeometry(bare?.082:.092,20,14),bare?S:k=='sari'?M(C.white):topM,[x*.235*w,ay,0],g);else for(const s of['L','R']){const sx=s=='L'?1:-1,sh=[sx*.235*w,ay,0],e=P['e'+s],h=P['h'+s];
  limb(g,sh,e,.068,S,.06);limb(g,e,h,.06,S,.05);mesh(new T.SphereGeometry(.073,20,14),S,h,g);
  if(k!='raka'){const t=long&&k!='rt'?1:.62,m=sh.map((v,i)=>v+(e[i]-v)*t);limb(g,sh,m,.088,k=='sari'?M(C.white):topM,k=='sari'?.092:.09);if(t==1)limb(g,e,e.map((v,i)=>v+(h[i]-v)*.7),.088,topM,.078)}
  else mesh(new T.SphereGeometry(.078,20,14),S,sh,g)}
 if(!o.noRacket&&!o.rig){const r=racket({raka:C.yellow,sari:C.yellow,satpam:C.blue,rt:C.yellow,ningsih:C.mint,jamu:C.red}[k]);r.position.set(...P.hR);r.rotation.set(...P.rr);g.add(r)}
 // head
 const H=new T.Group();H.name='head';H.position.set(0,b+.79,.02);if(P.head)H.rotation.set(...P.head);g.add(H);
 limb(g,[0,b+.44,0],[0,b+.6,.01],.085,S);
 const hd=mesh(new T.SphereGeometry(.32,48,36),S,null,H);hd.scale.set(1,.98,.94);
 const on=(yaw,pit,r=.3)=>[Math.sin(yaw)*Math.cos(pit)*r,Math.sin(pit)*r*.98,Math.cos(yaw)*Math.cos(pit)*r*.94];
 if(k!='ningsih'&&!Lk?.veil)for(const x of[-1,1]){const e=mesh(new T.SphereGeometry(.07,20,14),S,[x*.315,-.03,0],H);e.scale.set(.55,1,.8)}
 if(o.headScale)H.scale.setScalar(o.headScale);const tough=Lk?!!Lk.tough:k!='sari'&&k!='jamu'&&!child;
 for(const x of[-1,1]){const y=.0,e=mesh(new T.SphereGeometry(.068,28,20),M(0xffffff,{roughness:.25}),on(x*.38,y,.29),H);e.scale.set(.85,1.12,.55);e.rotation.y=x*.38;
  const p=mesh(new T.SphereGeometry(.04,24,18),M(0x20130e,{roughness:.15}),on(x*.36,y-.01,.325),H);p.scale.set(.85,1.1,.4);p.rotation.y=x*.36;p.castShadow=false;
  const hl=mesh(new T.SphereGeometry(.011,10,8),new T.MeshBasicMaterial({color:0xffffff}),on(x*.36+.05,y+.06,.343),H);hl.castShadow=false;
  const bc=k=='rt'?0x8a8a8a:Lk?.brow??0x1f1410,i=tough?-.07:.05;limb(H,on(x*.18,.3+(tough?-.04:.02),.325),on(x*.55,.3+(tough?.07:-.0),.322),fem?.012:.018,M(bc));
  if(fem){limb(H,on(x*.53,.12,.33),on(x*.66,.2,.338),.009,M(0x1f1410));const c=mesh(new T.SphereGeometry(.05,20,14),M(0xe58070,{transparent:true,opacity:.55}),on(x*.62,-.3,.297),H);c.scale.set(1,.7,.4);c.rotation.y=x*.62;c.castShadow=false}}
 const nose=mesh(new T.SphereGeometry(.036,20,14),S,on(0,-.14,.32),H);nose.scale.set(1.1,.85,.8);
 if(k=='satpam'||k=='rt'||Lk?.stache){const mc=M(k=='rt'?0x8a8a8a:Lk?.stache??0x1a1412);for(const x of[-1,1])limb(H,on(x*.05,-.32,.325),on(x*.36,-.42,.322),.034,mc,.014);limb(H,on(-.14,-.56,.312),on(.14,-.56,.312),.011,M(0x5a1a16))}
 else{const sh=new T.Shape();sh.moveTo(-.1,.02);sh.quadraticCurveTo(0,-.02,.1,.02);sh.quadraticCurveTo(.07,-.085,0,-.085);sh.quadraticCurveTo(-.07,-.085,-.1,.02);
  const m=mesh(new T.ShapeGeometry(sh,20),new T.MeshStandardMaterial({color:k=='ningsih'||k=='jamu'?0x9e1f30:Lk?.lips??0x5a1a16,side:T.DoubleSide}),on(0,-.44,.325),H,[.42,0,0]);m.castShadow=false;
  const ts=new T.Shape();ts.moveTo(-.082,.012);ts.quadraticCurveTo(0,-.024,.082,.012);ts.lineTo(.068,-.02);ts.quadraticCurveTo(0,-.05,-.068,-.02);const t=mesh(new T.ShapeGeometry(ts,20),new T.MeshStandardMaterial({color:0xffffff,side:T.DoubleSide}),on(0,-.435,.331),H,[.42,0,0]);t.castShadow=false}
 const hair=M(C.black,{roughness:.5});
 const cap=(r,th,rx,m=hair)=>mesh(new T.SphereGeometry(r,48,28,0,6.2832,0,th),m,[0,.012,-.012],H,[rx,0,0]);
 if(k=='bocah'){cap(.345,1.3,-.2);cap(.348,1.8,-.8);for(let i=-3;i<=3;i++)mesh(new T.SphereGeometry(.075,16,12),hair,[i*.07,.22-.012*i*i*.5,.235-.012*i*i],H).scale.set(.8,1.1,.6)}
 if(k=='balita'){cap(.335,1.05,-.45);limb(H,[0,.31,.02],[.03,.43,.05],.05,hair,.02);limb(H,[0,.31,.02],[-.06,.41,.04],.04,hair,.015);mesh(new T.TorusGeometry(.045,.02,10,20),C.red,[0,.33,.02],H,[Math.PI/2,0,0]);for(const x of[-1,1]){const c=mesh(new T.SphereGeometry(.06,20,14),M(0xf08a78,{transparent:true,opacity:.6}),on(x*.62,-.32,.297),H);c.scale.set(1,.75,.4);c.rotation.y=x*.62;c.castShadow=false}}
 if(k=='raka'){cap(.345,1.45,-.42);for(const[x,z,h,rx,rz]of[[0,.06,.22,.25,0],[-.13,.03,.19,.15,.45],[.13,.03,.19,.15,-.45],[-.06,-.1,.2,-.35,.2],[.09,-.1,.2,-.35,-.25],[0,.18,.17,.75,0]])mesh(new T.ConeGeometry(.095,h,14),hair,[x,.36,z],H,[rx,0,rz])}
 if(k=='sari'){cap(.345,1.42,-.2);cap(.35,1.95,-.95);for(const x of[-1,1])limb(H,[x*.29,.14,.12],[x*.325,-.12,.08],.05,hair,.018);const f=mesh(new T.SphereGeometry(.13,24,18),hair,[.12,.245,.19],H);f.scale.set(1.5,.55,.8);f.rotation.z=-.5;const f2=mesh(new T.SphereGeometry(.11,24,18),hair,[-.13,.255,.18],H);f2.scale.set(1.3,.55,.8);f2.rotation.z=.5;
  mesh(new T.TorusGeometry(.06,.028,12,24),C.yellow,[.1,.29,-.31],H,[.3,1.1,0]);const pt=[[.08,.3,-.3,.1],[.24,.31,-.36,.13],[.4,.18,-.38,.13],[.47,-.02,-.36,.1],[.45,-.2,-.31,.045]];for(let i=0;i<4;i++)limb(H,pt[i].slice(0,3),pt[i+1].slice(0,3),pt[i][3],hair,pt[i+1][3])
  for(const x of[-1,1])mesh(new T.SphereGeometry(.02,12,10),C.yellow,[x*.335,-.115,.02],H)}
 if(player){const hb=mesh(new T.TorusGeometry(.328,.03,14,60),C.white,[0,.125,-.01],H,[Math.PI/2-.16,0,0]);hb.scale.set(1.0,.97,1.5);if(k=='raka'){for(const x of[-1,1])limb(H,[0,.07,-.35],[x*.1,-.08,-.43],.028,M(C.white),.045)}}
 if(k=='jamu'){cap(.342,1.28,-.17);cap(.347,1.95,-.95);for(const x of[-1,1]){const q=mesh(new T.SphereGeometry(.17,28,20),hair,[x*.14,.225,.14],H);q.scale.set(1.15,.55,.75);q.rotation.z=-x*.55}mesh(new T.SphereGeometry(.15,28,20),hair,[0,.2,-.36],H);const f=new T.Group();f.position.set(.27,.17,-.13);H.add(f);for(let i=0;i<5;i++)mesh(new T.SphereGeometry(.036,14,10),C.white,[.04,.045*Math.cos(i*1.257),.045*Math.sin(i*1.257)],f);mesh(new T.SphereGeometry(.026,14,10),C.yellow,[.065,0,0],f);for(const x of[-1,1])mesh(new T.SphereGeometry(.022,12,10),C.yellow,[x*.335,-.115,.02],H)}
 if(k=='rt'){mesh(new T.CylinderGeometry(.285,.318,.27,48),M(0x14181c,{roughness:.95}),[0,.26,-.03],H,[-.1,0,0]);const s=mesh(new T.SphereGeometry(.333,40,24,0,6.283,1.35,.55),M(0x8a8a8a),[0,0,-.03],H);s.scale.z=.9}
 if(k=='satpam'){mesh(new T.CylinderGeometry(.33,.322,.12,48),0x0b2030,[0,.19,-.02],H,[-.1,0,0]);const c=mesh(new T.CylinderGeometry(.41,.335,.14,48),C.navy,[0,.31,-.035],H,[-.02,0,0]);const c2=mesh(new T.SphereGeometry(.41,48,20,0,6.283,0,1.57),C.navy,[0,.378,-.037],H);c2.scale.y=.17;const br=mesh(new T.CylinderGeometry(.3,.3,.022,40,1,false,-1.15,2.3),M(0x0a0f13,{roughness:.2}),[0,.135,.1],H,[.24,0,0]);const z=mesh(new T.CylinderGeometry(.06,.06,.03,5),M(C.yellow,{metalness:.4,roughness:.3}),[0,.31,.345],H,[1.75,0,0])}
 if(k=='ningsih'||Lk?.veil){const vc=Lk?.veil??C.mint,hj=M(vc);const sh=new T.SphereGeometry(.375,56,40);const a=sh.attributes.position;/* push face opening */for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);if(z>0){const q=Math.hypot(x/.265,(y+.02)/.275);if(q<1)a.setZ(i,z-.26*(1-q**6))}}sh.computeVertexNormals();mesh(sh,hj,[0,.015,-.045],H);
  mesh(new T.LatheGeometry((Lk?[[.36,-.24],[.34,-.14],[.29,-.02],[.2,.06]]:[[.2,.06],[.29,-.02],[.34,-.14],[.36,-.24]]).map(p=>new T.Vector2(...p)),48),M(vc,{side:T.DoubleSide}),[0,-.25,-.02],H).scale.z=.88;const br=mesh(new T.SphereGeometry(.03,14,10),C.yellow,[0,-.34,.29],H)}
 Lk?.wear({T,H,tg,g,b,w,S,topM,mesh,limb,cap,hair,on,M,tex,batik});
 g.traverse(x=>{if(x.isMesh&&x.material.transparent)x.castShadow=false});return g}
export function glow(c,s,op=.8){const t=tex(128,128,(g)=>{const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.25,'rgba(255,255,255,.4)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128)});const sp=new T.Sprite(new T.SpriteMaterial({map:t,color:c,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false}));sp.scale.setScalar(s);sp.userData.glow={c,s,op};return sp}
function plant(p,x,z,s=1){const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(s);p.add(g);mesh(new T.CylinderGeometry(.2,.14,.3,20),C.roof,[0,.15,0],g);const m=M(0x3fae6b,{side:T.DoubleSide});for(let i=0;i<11;i++){const q=new T.Group();q.position.y=.3;q.rotation.set(0,i*2.4,0);g.add(q);const l=mesh(new T.SphereGeometry(.09,12,8),m,[0,.26,.12+.02*(i%4)],q,[.55+.12*(i%3),0,0]);l.scale.set(.8,3.2,.22)}}
function house(p,side,z,o){const g=new T.Group();const x=side*o.x;g.position.set(x,0,z);g.rotation.y=side<0?Math.PI/2:-Math.PI/2;p.add(g);const W=o.w,D=3,Ht=2.7;
 mesh(new T.BoxGeometry(W,Ht,D),M(o.c),[0,Ht/2,-D/2],g);mesh(new T.BoxGeometry(W+.02,.35,D+.04),M(o.c2),[0,.175,-D/2],g);
 // roof
 const rm=M(o.roof,{roughness:.85});const rf=new T.Group();rf.position.set(0,Ht-.1,.55);rf.rotation.x=.58;g.add(rf);mesh(new T.BoxGeometry(W+.5,.1,2.6),rm,[0,0,-1.2],rf);
 for(let i=0;i<W*3.4;i++)limb(rf,[-W/2-.2+i*.3,.05,.08],[-W/2-.2+i*.3,.05,-2.45],.06,rm);
 const win=(wx,y,w,h)=>{mesh(new T.BoxGeometry(w+.16,h+.16,.08),M(0xf6fbf7),[wx,y,.02],g);const q=mesh(new T.BoxGeometry(w,h,.05),M(0xffd25e,{emissive:0xffb63e,emissiveIntensity:1.25}),[wx,y,.05],g);q.castShadow=false;mesh(new T.BoxGeometry(.05,h,.05),0xf6fbf7,[wx,y,.07],g);mesh(new T.BoxGeometry(w,.05,.05),0xf6fbf7,[wx,y,.07],g);const s=glow(0xffb040,2.4,.3);s.position.set(wx,y,.3);g.add(s)};
 const door=(dx)=>{mesh(new T.BoxGeometry(.95,2.05,.08),0xf6fbf7,[dx,1.02,.02],g);mesh(new T.BoxGeometry(.8,1.95,.07),o.door,[dx,.98,.05],g);mesh(new T.SphereGeometry(.04,12,10),C.yellow,[dx+.28,1,.11],g)};
 if(o.warung){const q=mesh(new T.BoxGeometry(2.4,1.15,.05),M(0xffd25e,{emissive:0xffb63e,emissiveIntensity:.95}),[-.3,1.55,.03],g);mesh(new T.BoxGeometry(2.6,.12,.5),0x8a4b1f,[-.3,.95,.2],g);mesh(new T.BoxGeometry(2.5,.9,.12),0xb9ac7c,[-.3,.45,.1],g);
  const cs=[C.red,C.mint,C.blue,C.white,0xf08a3c];for(let i=0;i<9;i++){mesh(new T.CylinderGeometry(.075,.075,.24,16),cs[i%5],[-1.35+i*.26,1.14,.22],g);mesh(new T.CylinderGeometry(.08,.08,.04,16),C.white,[-1.35+i*.26,1.28,.22],g);mesh(new T.BoxGeometry(.19,.26,.04),cs[(i+2)%5],[-1.35+i*.26,1.92,.14],g)}
  const aw=new T.Group();aw.position.set(-.3,2.3,.02);aw.rotation.x=.45;g.add(aw);for(let i=0;i<8;i++)mesh(new T.BoxGeometry(.36,.05,1.15),i%2?C.white:C.blue,[-1.26+i*.36,0,.55],aw);const s=glow(0xffb040,4,.3);s.position.set(-.3,1.6,.7);g.add(s)}
 else{win(-W*.24,1.55,.95,.95);door(W*.2)}
}
function palm(p,x,z,h=6){const g=new T.Group();g.position.set(x,0,z);p.add(g);const tr=M(0x4a3a2c);let a=[0,0,0];for(let i=1;i<=6;i++){const b=[.03*i*i,h*i/6,0];limb(g,a,b,.17-.012*i,tr);a=b}const m=M(0x2c7a52,{side:T.DoubleSide});for(let i=0;i<9;i++){const q=new T.Group();q.position.set(...a);q.rotation.y=i*.7;g.add(q);let c=[0,0,0];for(let j=1;j<=5;j++){const d=[0,.5*Math.sin(j*.62)-.05*j*j*.55,j*.5];const s=limb(q,c,d,.05,m);const l=mesh(new T.BoxGeometry(.62-.07*j,.03,.5),m,[0,(c[1]+d[1])/2,(c[2]+d[2])/2],q);l.rotation.x=-Math.atan2(d[1]-c[1],.5);c=d}}for(let i=0;i<4;i++)mesh(new T.SphereGeometry(.17,16,12),0x8a9a3c,[a[0]+.24*Math.cos(i*1.6),a[1]-.2,.24*Math.sin(i*1.6)],g)}
export function world(o={}){const s=new T.Scene();s.background=tex(4,512,(g)=>{const r=g.createLinearGradient(0,0,0,512);r.addColorStop(0,'#0b2433');r.addColorStop(.45,'#12384a');r.addColorStop(.75,'#23606c');r.addColorStop(1,'#2f7480');g.fillStyle=r;g.fillRect(0,0,4,512)});s.fog=new T.Fog(0x1b4b5a,14,46);
 s.add(new T.HemisphereLight(0x9fc9e8,0x4a5a48,1.25));const d=new T.DirectionalLight(0xfff0d0,2.3);d.position.set(...(o.key||[4,9,7]));d.castShadow=true;d.shadow.mapSize.set(2048,2048);d.name='key';Object.assign(d.shadow.camera,{left:-6,right:6,top:8,bottom:-7,near:.5,far:30});d.shadow.radius=6;d.shadow.bias=-.0004;d.shadow.normalBias=.02;s.add(d);const rim=new T.DirectionalLight(0x7fc8ff,1.3);rim.position.set(-5,6,-8);s.add(rim);
 const ng=new T.Group();ng.name='net';s.add(ng);{for(const x of[-2.75,2.75]){limb(ng,[x,0,0],[x,1.45,0],.05,M(0x8a4b1f));mesh(new T.CylinderGeometry(.2,.24,.22,20),C.yellow,[x,.11,0],ng)}
  const nt=tex(1100,150,(g)=>{g.strokeStyle='rgba(246,251,247,.85)';g.lineWidth=2.4;for(let x=0;x<=1100;x+=20){g.beginPath();g.moveTo(x,0);g.lineTo(x,150);g.stroke()}for(let y=0;y<=150;y+=18.7){g.beginPath();g.moveTo(0,y);g.lineTo(1100,y);g.stroke()}});const n=mesh(new T.PlaneGeometry(5.5,.72),new T.MeshStandardMaterial({map:nt,transparent:true,side:T.DoubleSide}),[0,1.02,0],ng);n.castShadow=false;mesh(new T.BoxGeometry(5.5,.08,.03),C.white,[0,1.4,0],ng)}
 if(!o.noMoon){const mp=o.moon||[4.2,11.5,-30];const m=new T.Mesh(new T.SphereGeometry(2.1,40,30),new T.MeshBasicMaterial({color:0xf7eec0,fog:false,toneMapped:false}));m.position.set(...mp);m.name='moon';s.add(m);const gl=glow(0xf3e2a0,11,.4);gl.material.fog=false;gl.userData.keep=true;gl.name='moonglow';gl.position.set(...mp);s.add(gl)}
 for(const z of[1.5,-5]){const l=new T.PointLight(0xffb865,16,11,1.7);l.name='lamp';l.position.set(0,3.6,z);s.add(l)}
 return s}
export function floor(s,o={}){
 mesh(new T.PlaneGeometry(60,80),o.ground??0x587f86,[0,-.02,0],s,[-Math.PI/2,0,0]).castShadow=false;
 const court=tex(1024,2048,(g)=>{g.fillStyle=o.court??'#2b9c6c';g.fillRect(0,0,1024,2048);for(let i=0;i<2600;i++){g.fillStyle=Math.random()>.5?'rgba(255,255,255,.016)':'rgba(0,40,20,.025)';g.beginPath();g.arc(Math.random()*1024,Math.random()*2048,Math.random()*26,0,7);g.fill()}g.strokeStyle='#f6fbf7';g.lineWidth=20;g.strokeRect(40,40,944,1968);g.beginPath();g.moveTo(40,680);g.lineTo(984,680);g.moveTo(40,1368);g.lineTo(984,1368);g.moveTo(512,40);g.lineTo(512,680);g.moveTo(512,1368);g.lineTo(512,2008);g.stroke()});
 mesh(new T.PlaneGeometry(5.4,11),new T.MeshStandardMaterial({map:court,roughness:.85}),[0,.005,0],s,[-Math.PI/2,0,0]).castShadow=false;}
export function string(s,z,y,flags){let prev=null;const n=flags?13:9;for(let i=0;i<=n;i++){const t=i/n,px=-3.6+7.2*t,py=y-.9*4*t*(1-t);if(prev)limb(s,prev,[px,py,z],.012,M(0x07202b));prev=[px,py,z];if(i&&i<n){if(flags){const sh=new T.Shape();sh.moveTo(-.2,0);sh.lineTo(.2,0);sh.lineTo(0,-.42);const f=mesh(new T.ShapeGeometry(sh),M(i%2?C.red:C.white,{side:T.DoubleSide}),[px,py,z],s,[.12,0,.1*(i%3-1)]);f.userData.flag=true;f.castShadow=false}else{mesh(new T.CylinderGeometry(.04,.05,.1,12),0x07202b,[px,py-.06,z],s);const b=new T.Mesh(new T.SphereGeometry(.085,18,14),new T.MeshBasicMaterial({color:0xffdf8a,toneMapped:false}));b.position.set(px,py-.17,z);s.add(b);const g=glow(0xffb63e,.95,.75);g.position.copy(b.position);s.add(g)}}}}
export function kampung(s){floor(s);
 const x=3.35;house(s,-1,4.75,{x,w:4.2,c:0x3a8f96,c2:0x1f5f68,roof:C.roof,door:0x8a4b1f});house(s,-1,-.8,{x,w:4.6,c:0xe8c27a,c2:0xb98a45,roof:0xa83b22,door:0x2b7fb8});house(s,-1,-6,{x,w:4.6,c:0xd98a7a,c2:0xa85a4c,roof:C.roof,door:C.navy});
 house(s,1,4.35,{x,w:4.4,c:0xe2d9b4,c2:0xa89a68,roof:0xa83b22,warung:1});house(s,1,-1.6,{x,w:4.6,c:0x7fb7a0,c2:0x4a8069,roof:C.roof,door:0xa83b22});house(s,1,-6.8,{x,w:4.6,c:0x6f9fc0,c2:0x44708e,roof:0xa83b22,door:0x8a4b1f});
 // end house
 const e=new T.Group();e.position.set(0,0,-13);s.add(e);const eh=new T.Group();e.add(eh);house(eh,0,0,{x:0,w:6,c:0xcfd8c0,c2:0x8a9a80,roof:C.roof,door:0x2b7fb8});eh.children[0].rotation.y=0;
 palm(s,-4.6,-13,6.5);palm(s,5.2,-15,7.6);palm(s,-7.5,-5,7);
 for(const[a,b,c]of[[-3.05,3.05,1],[-3.1,1.05,.8],[3.1,.3,1],[3.05,-3.6,1.1],[-3.05,-3.3,1],[3.1,-4.6,.8],[-3.1,-7.6,1]])plant(s,a,b,c);
 for(const a of[[-2,4.5,1],[-5,4.6,0],[-8,4.5,1]])string(s,...a)}
export {house,palm,plant};
export function trophy(){const g=new T.Group(),m=M(0xffc93c,{metalness:.55,roughness:.25,emissive:0x8a5a00,emissiveIntensity:.35});mesh(new T.LatheGeometry([[0,.16],[.05,.17],[.12,.24],[.17,.36],[.185,.5],[.165,.5],[.1,.3],[0,.25]].map(p=>new T.Vector2(...p)),40),m,null,g);mesh(new T.CylinderGeometry(.03,.06,.12,20),m,[0,.12,0],g);mesh(new T.CylinderGeometry(.12,.14,.09,24),0x8a4b1f,[0,.03,0],g);for(const x of[-1,1])mesh(new T.TorusGeometry(.085,.02,12,28),m,[x*.21,.38,0],g);return g}

export function bicycle(){const g=new T.Group(),f=M(C.red,{roughness:.3}),bk=M(0x14181c),st=M(0xc8d2d4,{metalness:.5,roughness:.3});
 for(const z of[-.45,.62]){mesh(new T.TorusGeometry(.27,.045,14,44),bk,[0,.31,z],g,[0,Math.PI/2,0]);mesh(new T.TorusGeometry(.235,.012,8,40),st,[0,.31,z],g,[0,Math.PI/2,0]);for(let i=0;i<6;i++)mesh(new T.CylinderGeometry(.006,.006,.47,5),st,[0,.31,z],g,[i*Math.PI/6,0,0]);mesh(new T.SphereGeometry(.035,12,10),st,[0,.31,z],g)}
 limb(g,[0,.31,.02],[0,.66,-.12],.028,f);limb(g,[0,.31,.02],[0,.72,.44],.032,f);limb(g,[0,.6,-.09],[0,.76,.42],.032,f);limb(g,[0,.31,.02],[0,.31,-.45],.022,f);limb(g,[0,.62,-.1],[0,.31,-.45],.022,f);
 limb(g,[0,.31,.62],[0,.93,.4],.03,st);limb(g,[-.27,.98,.42],[.27,.98,.42],.022,st);for(const x of[-1,1]){limb(g,[x*.2,.98,.42],[x*.32,.98,.42],.034,M(C.yellow))}
 const se=mesh(new T.SphereGeometry(.12,20,14),bk,[0,.69,-.13],g);se.scale.set(.85,.45,1.35);mesh(new T.CylinderGeometry(.09,.09,.02,24),st,[.05,.31,.02],g,[0,0,Math.PI/2]);
 for(const[x,y,z]of[[.12,.24,.16],[-.12,.4,-.1]]){limb(g,[x*.5,.31,.02],[x*.6,y,z],.014,st);mesh(new T.BoxGeometry(.11,.03,.08),bk,[x*1.1,y,z],g)}
 mesh(new T.BoxGeometry(.3,.19,.2),M(0xc98f4a),[0,.84,.66],g);mesh(new T.BoxGeometry(.33,.03,.23),M(0x8a4b1f),[0,.94,.66],g);
 limb(g,[0,.55,-.5],[0,1.5,-.62],.009,st);const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(-.34,.1);sh.lineTo(0,.2);mesh(new T.ShapeGeometry(sh),M(C.red,{side:T.DoubleSide}),[0,1.3,-.6],g,[0,-Math.PI/2,0]);return g}
export function ball(r=.17){const t=tex(256,128,(g)=>{const c=['#e03a2b','#f6fbf7','#2b7fb8','#f6fbf7','#ffd25e','#f6fbf7'];c.forEach((x,i)=>{g.fillStyle=x;g.fillRect(i*256/6,0,43,128)})});return mesh(new T.SphereGeometry(r,32,24),new T.MeshStandardMaterial({map:t,roughness:.35}))}
