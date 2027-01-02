(function(){
const $=id=>document.getElementById(id), app=$('app');
if(!window.THREE){app.innerHTML='<p style="color:#fff;padding:20px">המשחק לא נטען. בדקו את החיבור לאינטרנט ופתחו שוב.</p>';app.style.width='100%';return;}
/* ---------- save ---------- */
const def={money:5,streak:0,last:'',skin:{body:'#ffd9bd',hair:'#6b3fa0',style:'long',eyes:'#2f7de0',shirt:'#ff5fae',pants:'#4457c9',acc:'none'},owned:[],car:null,limo:false,furn:[],inv:{},pet:null};
let S=JSON.parse(JSON.stringify(def));
let saveKey='arielcity',cloudOn=false,saveT=0;
const readLocal=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
{const v=readLocal(saveKey);if(v)S=Object.assign(S,v);}
const save=()=>{try{localStorage.setItem(saveKey,JSON.stringify(S))}catch(e){}if(cloudOn&&!saveT)saveT=setTimeout(flush,4000);};
// תמונות מהגלריה ומהמצלמה נשארות במכשיר ולא עולות לענן
const hasPics=v=>{const t=JSON.stringify(v);return !!t&&t.includes('data:image');};
function flush(){clearTimeout(saveT);saveT=0;if(!cloudOn)return;const o={};for(const k in S)if(k!=='soc'&&!hasPics(S[k]))o[k]=S[k];const t=JSON.stringify(o);if(t.length<200000)Net.putSave(t).catch(e=>console.warn('save',e));}
const dayStr=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
let dailyMsg='';
function daily(){const now=new Date(),t=dayStr(now);if(S.last===t)return;const y=new Date(now);y.setDate(y.getDate()-1);
 S.streak=S.last===dayStr(y)?S.streak+1:1;S.last=t;S.money+=2;save();
 dailyMsg='יום '+S.streak+' ברצף! קיבלת 2 מונים, ובוילה יש '+floorsTxt(S.streak);}
const floorsTxt=n=>n===1?'קומה אחת':n+' קומות';
const moneyTxt=n=>n===1?'מון אחד':n+' מונים';
daily();
/* ---------- 3D basics ---------- */
const R=new THREE.WebGLRenderer({antialias:true});R.setPixelRatio(localStorage.getItem('ac-lite')==='1'?1:Math.min(devicePixelRatio,2));app.prepend(R.domElement);
const cam=new THREE.PerspectiveCamera(50,2,.1,400);
let lite=false;try{lite=localStorage.getItem('ac-lite')==='1'}catch(e){}
function setLite(v){lite=v;scaleQ=1;try{localStorage.setItem('ac-lite',v?'1':'0')}catch(e){}R.setPixelRatio(v?1:Math.min(devicePixelRatio,2));if(sun)sun.castShadow=!v;resize();}
R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const col=c=>new THREE.Color(c).convertSRGBToLinear();
const mats={};const toon=c=>mats[c]||(mats[c]=new THREE.MeshStandardMaterial({color:col(c),roughness:.65,metalness:.04}));
const std=o=>{if(o.color)o.color=col(o.color);if(o.emissive)o.emissive=col(o.emissive);return new THREE.MeshStandardMaterial(o);};
const glow=c=>new THREE.MeshBasicMaterial({color:col(c)});
const gloss=c=>mats['g'+c]||(mats['g'+c]=std({color:c,roughness:.18,metalness:.55}));
const glass=std({color:'#9fd4ee',roughness:.05,metalness:.3,transparent:true,opacity:.35});
const srgb=t=>{t.encoding=THREE.sRGBEncoding;return t;};
function tex(kind,base,rx,ry){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');{const q=new THREE.Color(base),h={};q.getHSL(h);q.setHSL(h.h,Math.min(1,h.s*1.3),Math.min(.92,h.l*1.06));base='#'+q.getHexString();}g.fillStyle=base;g.fillRect(0,0,256,256);
 if(kind==='grass')for(let x=32;x<256;x+=64)for(let y=32;y<256;y+=64){const a=(f,o,d)=>{g.fillStyle=f;g.beginPath();g.arc(x+d,y+d,o,0,7);g.fill();};a('rgba(0,0,0,.2)',20,3);a(base,20,0);a('rgba(255,255,255,.16)',20,0);a(base,16,1);}
 else for(let i=0;i<(kind==='plaster'?0:900);i++){g.fillStyle=i%2?'rgba(255,255,255,.07)':'rgba(0,0,0,.09)';const x=Math.random()*256,y=Math.random()*256;g.fillRect(x,y,kind==='grass'?2:3,kind==='grass'?6:3);}
 g.strokeStyle='rgba(0,0,0,.28)';g.lineWidth=2;
 if(kind==='wood')for(let y=0;y<256;y+=32){g.strokeRect(0,y,256,32);g.strokeRect((y*5)%256,y,128,32);}
 if(kind==='plaster'){g.strokeStyle='rgba(0,0,0,.12)';for(let y=0;y<256;y+=32)for(let x=0;x<256;x+=64)g.strokeRect(x+(y/32%2)*32,y,64,32);}
 if(kind==='tile')for(let x=0;x<256;x+=64)for(let y=0;y<256;y+=64)g.strokeRect(x,y,64,64);
 const t=srgb(new THREE.CanvasTexture(c));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=4;return new THREE.MeshStandardMaterial({map:t,roughness:kind==='tile'?.35:.85});}
function mesh(p,geo,mat,x,y,z){const m=new THREE.Mesh(geo,typeof mat==='string'?toon(mat):mat);m.position.set(x,y,z);p.add(m);
 if(!m.material.isMeshBasicMaterial){m.castShadow=!m.material.transparent;m.receiveShadow=true;}return m;}
const box=(p,w,h,d,c,x,y,z)=>mesh(p,new THREE.BoxGeometry(w,h,d),c,x,y,z);
const ball=(p,r,c,x,y,z)=>mesh(p,r<.16?new THREE.SphereGeometry(r,8,6):r<.6?new THREE.SphereGeometry(r,12,9):new THREE.SphereGeometry(r,24,18),c,x,y,z);
const cyl=(p,a,b,h,c,x,y,z)=>mesh(p,new THREE.CylinderGeometry(a,b,h,20),c,x,y,z);
function sign(p,text,x,y,z,bg,w=6){const c=document.createElement('canvas');c.width=512;c.height=128;const g=c.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,512,128);g.lineWidth=12;g.strokeStyle='#2a0f3d';g.strokeRect(6,6,500,116);
 g.fillStyle='#fff';g.font='900 64px Rubik,Arial';g.direction='rtl';g.textAlign='center';g.textBaseline='middle';{const m=g.measureText(text).width;if(m>455)g.font='900 '+Math.floor(64*455/m)+'px Rubik,Arial';}g.lineWidth=10;g.strokeText(text,256,68);g.fillText(text,256,68);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:srgb(new THREE.CanvasTexture(c)),toneMapped:false}));s.scale.set(w,w/4,1);s.position.set(x,y,z);p.add(s);return s;}
/* ---------- characters ---------- */
// כל דמות מאוחדת לחמישה חלקים: גוף, שתי ידיים ושתי רגליים
function packParts(g,keep){const body=new THREE.Group();g.children.filter(c=>!keep.includes(c)).forEach(c=>body.add(c));bake(body);keep.forEach(bake);g.add(body);return g;}
function person(k){const g=k.block?blockPerson(k):softPerson(k);backWear(g,k);return packParts(g,[...g.userData.legs,...g.userData.arms]);}
function softPerson(k){const g=new THREE.Group();
 const limb=(p,a,b,h,m,y)=>{cyl(p,a,b,h,m,0,y-h/2,0);ball(p,a,m,0,y,0);ball(p,b,m,0,y-h,0);};
 const cuff='#'+new THREE.Color(k.pants).lerp(new THREE.Color('#ffffff'),.35).getHexString();
 const legs=[-.17,.17].map(x=>{const l=new THREE.Group();l.position.set(x,1.25,0);g.add(l);ball(l,.16,k.pants,0,0,0);cyl(l,.16,.145,.55,k.pants,0,-.27,0);cyl(l,.145,.18,.55,k.pants,0,-.8,0);cyl(l,.2,.2,.13,cuff,0,-1.04,0);
  const f=ball(l,.13,'#f6f6f4',0,-1.16,.09);f.scale.set(1.05,.75,1.8);box(l,.25,.05,.46,'#dcdcd8',0,-1.22,.09);return l;});
 const hip=cyl(g,.25,.3,.3,k.pants,0,1.29,0);hip.scale.z=.68;
 const belt=cyl(g,.256,.256,.09,'#17171c',0,1.45,0);belt.scale.z=.7;box(g,.11,.08,.04,gloss('#e0b84a'),0,1.45,.18);
 if(k.crop){const m=cyl(g,.25,.23,.28,k.body,0,1.6,0);m.scale.z=.62;}
 const low=k.crop?1.7:1.48,h=2.22-low,chest=cyl(g,.33,k.crop?.31:.27,h,k.shirt,0,low+h/2,0);chest.scale.z=.6;const sh=ball(g,.33,k.shirt,0,2.2,0);sh.scale.set(1.08,.38,.6);
 const arms=[-1,1].map(q=>{const a=new THREE.Group();a.position.set(q*.42,2.16,0);a.rotation.z=q*.1;g.add(a);cyl(a,.11,.12,.26,k.shirt,0,-.11,0);ball(a,.11,k.shirt,0,.02,0);limb(a,.078,.065,.44,k.body,-.2);limb(a,.065,.048,.36,k.body,-.64);const hd=ball(a,.078,k.body,0,-1.08,0);hd.scale.set(.8,1.2,.6);return a;});
 cyl(g,.095,.105,.2,k.body,0,2.34,0);
 if(k.neck){const n=mesh(g,new THREE.TorusGeometry(.13,.009,8,24),gloss('#e0b84a'),0,2.22,.1);n.rotation.x=1.15;ball(g,.028,gloss('#e0b84a'),0,2.15,.22);}
 /* head: built around y=2.71 and then enlarged */
 const hg=new THREE.Group();hg.scale.setScalar(1.35);hg.position.y=2.77-1.35*2.71;g.add(hg);
 const head=ball(hg,.31,k.body,0,2.71,0);head.scale.set(.95,1.08,.95);
 [-.108,.108].forEach(x=>{const w=ball(hg,.078,'#ffffff',x,2.7,.253);w.scale.set(1,1.08,.45);const ir=ball(hg,.055,k.eyes,x,2.695,.279);ir.scale.z=.5;mesh(hg,new THREE.SphereGeometry(.03,10,8),glow('#140a06'),x,2.695,.3);mesh(hg,new THREE.SphereGeometry(.013,8,6),glow('#ffffff'),x+.022,2.72,.327);
  const la=box(hg,.15,.018,.03,'#1c100a',x,2.782,.285);la.rotation.z=-x*1.1;const br=box(hg,.12,.022,.03,k.hair,x,2.858,.272);br.rotation.z=-x*.7;const ear=ball(hg,.055,k.body,x*2.75,2.68,0);ear.scale.z=.6;
  if(k.hoops){const hp=mesh(hg,new THREE.TorusGeometry(.04,.008,8,18),gloss('#e0b84a'),x*2.9,2.6,.03);hp.rotation.y=.4;}});
 ball(hg,.025,k.body,0,2.63,.29);
 const lips=ball(hg,.05,k.lip||'#c4676e',0,2.545,.268);lips.scale.set(1.35,.38,.5);
 (k.blush?[-.17,.17]:[]).forEach(x=>{const b=ball(hg,.05,k.blush,x,2.61,.238);b.scale.set(1,.55,.35);});
 if(k.shade)[-.108,.108].forEach(x=>{const b=ball(hg,.06,k.shade,x,2.805,.255);b.scale.set(1.25,.3,.5);});
 const cap=mesh(hg,new THREE.SphereGeometry(.34,28,18,0,Math.PI*2,0,Math.PI*.42),k.hair,0,2.75,-.02);cap.rotation.x=-.38;cap.scale.set(1.02,1.14,1.05);
 const bk=ball(hg,.31,k.hair,0,2.74,-.08);bk.scale.set(1.04,1.08,.92);
 [-1,1].forEach(q=>{const f=ball(hg,.13,k.hair,q*.17,2.95,.19);f.scale.set(1.35,.55,.6);f.rotation.z=-q*.55;});
 const lock=(x,y0,y1,z,r,ph)=>{const n=Math.round((y0-y1)/.09);for(let i=0;i<=n;i++){const u=i/n;ball(hg,r*(1-u*.35),k.hair,x+Math.sin(u*7+ph)*.035,y0-(y0-y1)*u,z+Math.cos(u*7+ph)*.02).scale.set(.92,1.9,.85);}};
 if(k.style==='long'){[-.27,-.14,0,.14,.27].forEach((x,i)=>lock(x,2.68,1.78+Math.abs(x)*.3,-.22,.12,i*1.7));[-1,1].forEach(q=>{lock(q*.33,2.82,1.95,-.02,.085,q*2);lock(q*.36,2.55,1.85,-.13,.1,q);});}
if(k.style==='bun'){ball(hg,.2,k.hair,0,3.14,-.1);}
 if(k.style==='braids')[-1,1].forEach(q=>{for(let i=0;i<9;i++)ball(hg,.1-i*.005,k.hair,q*(.3+(i%2)*.025),2.6-i*.1,-.02);ball(hg,.05,'#ff5fae',q*.3,1.7,-.02);});
 if(k.style==='tails')[-.37,.37].forEach(x=>lock(x,2.75,2.05,-.08,.11,x*9));
 if(k.style==='spiky')for(let i=-2;i<=2;i++){const c=cyl(hg,0,.09,.25,k.hair,i*.12,3.12-Math.abs(i)*.05,0);c.rotation.z=-i*.3;}
 if(k.acc==='pinkhat'){const cap=mesh(hg,new THREE.SphereGeometry(.39,26,16,0,Math.PI*2,0,Math.PI*.38),'#ff6fc0',0,2.8,-.02);cap.rotation.x=-.25;cap.scale.set(1.04,1.15,1.05);
  [-1,1].forEach(q=>{ball(hg,.16,'#ff6fc0',q*.36,3.02,0);const paw=ball(hg,.14,'#ffe27a',q*.5,2.93,.04);paw.scale.set(.85,1.15,.6);const f=cyl(hg,.085,.095,1.15,'#ff6fc0',q*.37,2.32,.08);f.scale.z=.5;const inr=cyl(hg,.045,.05,1.05,'#ffe0ee',q*.37,2.3,.13);inr.scale.z=.3;const end=ball(hg,.12,'#ffe27a',q*.37,1.7,.09);end.scale.z=.6;});}
 if(k.acc==='crown'){cyl(hg,.19,.16,.11,gloss('#ffd45e'),0,3.13,0);[-.14,0,.14].forEach(x=>cyl(hg,0,.05,.12,gloss('#ffd45e'),x,3.23,0));}
 if(k.acc==='ears')[-.2,.2].forEach(x=>{const c=cyl(hg,0,.11,.22,k.hair,x,3.1,0);c.rotation.z=-x;});
 if(k.acc==='bow'){[-.09,.09].forEach(x=>{const c=cyl(hg,0,.09,.17,'#ff2f6d',x+.14,3.06,.12);c.rotation.z=x>0?Math.PI/2:-Math.PI/2;});ball(hg,.05,'#ff2f6d',.14,3.06,.12);}
  if(k.nails)arms.forEach(a=>ball(a,.042,k.nails,0,-1.165,.02));
 g.userData={legs,arms};return g;}
const PETS={cat:['חתלתול',2,'#ffb057'],dog:['כלבלב',3,'#c98d5b'],bunny:['ארנבון',5,'#ffffff'],uni:['חד קרן',7,'#e6c8ff']};
let petMesh=function(t){const g=new THREE.Group(),c=PETS[t][2];const b=ball(g,.36,c,0,.42,0);b.scale.z=1.3;ball(g,.31,c,0,.85,.38);
 [-.11,.11].forEach(x=>mesh(g,new THREE.SphereGeometry(.05,8,8),glow('#2a0f3d'),x,.9,.67));
 [-.18,.18].forEach(x=>{if(t==='bunny'){const e=ball(g,.09,c,x,1.3,.32);e.scale.y=3;}else if(t==='dog'){const e=ball(g,.12,'#8a5a33',x*1.6,.86,.35);e.scale.y=1.8;}else cyl(g,0,.12,.24,c,x,1.17,.34);});
 if(t==='uni')cyl(g,0,.07,.45,'#ffd45e',0,1.3,.5);
 [-.18,.18].forEach(x=>[-.22,.25].forEach(z=>cyl(g,.08,.08,.26,c,x,.13,z)));ball(g,.13,t==='uni'?'#ff8fd0':c,0,.6,-.55);return g;}
function carMesh(t){const g=new THREE.Group(),L=t==='limo'?7:4,c=gloss({red:'#c8102e',blue:'#1668c4',mint:'#2fb8a0',limo:'#14141c'}[t]),h=L/2;
 const prof=(pts,w,m,y)=>{const sh=new THREE.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1]));const geo=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:3});geo.translate(0,0,-w/2);const o=mesh(g,geo,m,0,y,0);o.rotation.y=-Math.PI/2;return o;};
 prof([[-h,0],[h,0],[h,.45],[h-.7,.65],[-h+.4,.72],[-h,.55]],1.7,c,.45);
 prof([[-h+.7,0],[h-1.1,0],[h-1.9,.6],[-h+1.2,.62]],1.5,std({color:'#1c2c3c',roughness:.05,metalness:.8}),1.2);
 box(g,1.55,.08,L-3,c,0,1.87,-.33);
 [-1,1].forEach(x=>[-h+.75,h-.75].forEach(z=>{const w=cyl(g,.45,.45,.3,'#141414',x*.92,.45,z);w.rotation.z=Math.PI/2;const r=cyl(g,.25,.25,.32,gloss('#d8d8e0'),x*.93,.45,z);r.rotation.z=Math.PI/2;}));
 [-.6,.6].forEach(x=>{mesh(g,new THREE.BoxGeometry(.35,.16,.05),glow('#fff6c8'),x,.85,h+.1);mesh(g,new THREE.BoxGeometry(.35,.16,.05),glow('#ff2a2a'),x,.85,-h-.1);});return g;}
/* ---------- places ---------- */
let scene,place,spots=[],solids=[],bounds,anims=[],floor=0;
const me=new THREE.Group();let avatar,car,driving=false,pet;
let seated=null;
function dress(){if(avatar)me.remove(avatar);avatar=person(S.skin);me.add(avatar);}
dress();
function setPet(){if(pet&&pet.parent)pet.parent.remove(pet);pet=null;if(S.pet&&scene){pet=petMesh(S.pet);pet.position.copy(me.position);pet.position.x+=1.5;scene.add(pet);}}
const spot=(x,z,r,label,fn,go)=>spots.push({x,z,r,label,fn,go});
let walls=[];
function wall(w,h,d,c,x,y,z,nx,nz){const m=box(scene,w,h,d,c,x,y,z);walls.push({m,nx,nz,x,z});return m;}
function room(w,d,fm,wc){box(scene,w,.2,d,fm,0,-.1,0);wall(w,6,.3,wc,0,3,-d/2,0,-1);wall(w,6,.3,wc,0,3,d/2,0,1);wall(.3,6,d,wc,-w/2,3,0,-1,0);wall(.3,6,d,wc,w/2,3,0,1,0);
 bounds=[-w/2+.8,w/2-.8,-d/2+.8,d/2-.8];}
const lamp=(x,y,z,c,i,dist)=>{const l=new THREE.PointLight(col(c),i,dist,2);l.position.set(x,y,z);scene.add(l);};
const door=(x,z)=>{box(scene,2.4,.06,1.2,'#ffd45e',x,.03,z);const f=()=>goto('city',place);spot(x,z,1.8,hub==='ship'?'חזרה לספינה':'חזרה לעיר',f,true);autos.push({x,z,f});};
const PH=[
 {n:'בוקר',a:[.82,.92,1],b:[.62,.83,1],c:[.4,.68,.98],t:[.2,.45,.85],s:[1,.95,.8],fog:'#bcd8f2',h1:'#dceaff',h2:'#8a8a6a',hi:.85,sc:'#fff4e0',si:1.5,star:0},
 {n:'שקיעה',a:[1,.55,.24],b:[.94,.36,.46],c:[.45,.27,.62],t:[.08,.12,.36],s:[1,.85,.5],fog:'#d9788a',h1:'#b9a0e8',h2:'#8a5a48',hi:.75,sc:'#ffab62',si:1.5,star:0},
 {n:'לילה',a:[.12,.14,.34],b:[.07,.09,.25],c:[.04,.05,.17],t:[.01,.02,.08],s:[.8,.85,1],fog:'#14183c',h1:'#5a68b0',h2:'#20243a',hi:.55,sc:'#8fa8ff',si:.6,star:1}];
const skyU={a:{value:new THREE.Vector3()},b:{value:new THREE.Vector3()},c:{value:new THREE.Vector3()},t:{value:new THREE.Vector3()},s:{value:new THREE.Vector3()},star:{value:0}};
let born=Date.now();let phase=0,hemi;const phaseNow=()=>S.sky??Math.floor((Date.now()-born)/600000)%3;
function applyPhase(){const q=PH[phase];['a','b','c','t','s'].forEach(k=>skyU[k].value.set(...q[k]));skyU.star.value=q.star;nightLook();
 if(!scene||!scene.userData.out)return;hemi.color.copy(col(q.h1));hemi.groundColor.copy(col(q.h2));hemi.intensity=q.hi;sun.color.copy(col(q.sc));sun.intensity=q.si;if(scene.fog)scene.fog.color.copy(col(q.fog));}
function sky(){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;uniform vec3 a,b,c,t,s;uniform float star;void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 k=mix(a,b,smoothstep(0.,.14,h));k=mix(k,c,smoothstep(.12,.36,h));k=mix(k,t,smoothstep(.34,.8,h));float u=dot(d,normalize(vec3(-.45,.11,-1.)));k+=s*(pow(max(u,0.),180.)*.6+smoothstep(.9985,.999,u));vec3 g=floor(d*120.);float r=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);k+=vec3(star*step(.996,r)*step(.03,d.y));gl_FragColor=vec4(k,1.);}'});
 const d=new THREE.Mesh(new THREE.SphereGeometry(190,32,20),m);scene.add(d);anims.push(()=>d.position.copy(cam.position));}
function sea(z){const m=std({color:'#3b5f8a',roughness:.12,metalness:.75});const w=mesh(scene,new THREE.PlaneGeometry(400,170),m,0,-.25,z);w.rotation.x=-Math.PI/2;w.castShadow=false;}
function palm(x,z){let px=x;for(let i=0;i<5;i++){cyl(scene,.17-i*.012,.2-i*.012,1,'#7a5836',px,.5+i*.95,z);px+=i*.035;}
 for(let i=0;i<8;i++){const a=i*Math.PI/4;const l=sph(scene,1,i%2?'#2f7d3a':'#3d9446',px+Math.cos(a)*1.1,4.85,z+Math.sin(a)*1.1);l.scale.set(1.35,.07,.3);l.rotation.set(0,-a,-.3);}
 ball(scene,.22,'#6b4420',px,4.8,z);}
function streetLamp(x,z){cyl(scene,.07,.11,4,'#2c2c38',x,2,z);mesh(scene,new THREE.SphereGeometry(.24,12,10),gl('#ffe2a0'),x,4.1,z);}
const DOORS={luna:[-68,-4],palace:[68,-4],ship:[68,16],airport:[40,20.5],school:[-39,20.5],hotel:[42,-4.5],gym:[-42,-4.5],beach:[28,20],cinema:[-16,-7.5],mall:[16,-7.5],villa:[-16,21],aqua:[16,22.5],cars:[0,13]};
const NAMES={camp:'מחנה קיץ',farm:'חווה',space:'טיסה לחלל',island:'אי הכעורים',holidays:'כיכר החגים',menora:'היכל מנורה',garden:'הגינה',studio:'סטודיו לציור',kaurhome:'בית הכעורים',theater:'התאטרון',safari:'הספארי',resort:'אטרקציות המלון',sea:'מצפה השמיים',games:'עולם המשחקים',obby1:'מסלול הלבה',obby2:'מסלול הממתקים',obby3:'מסלול העננים',coins:'ציד מטבעות',maze:'המבוך',dodge:'בורחים מהכדורים',colors:'רצפת הצבעים',race:'מרוץ',cafe:'בית הקפה',salon:'סלון היופי',fashion:'תצוגת אופנה',stage:'הבמה',snow:'ממלכת השלג',luna:'הלונה פארק',palace:'ארמון המים',ship:'הספינה',airport:'שדה התעופה',flight:'בטיסה',paris:'פריז',newyork:'ניו יורק',tokyo:'טוקיו',london:'לונדון',dubai:'דובאי',school:'בית הספר',dining:'חדר האוכל',hotel:'המלון',water:'פארק המים',hotelroom:'החדר במלון',beach:'החוף',gym:'הג\'ימבורי',city:'העיר',cinema:'הקולנוע',mall:'הקניון',villa:'הוילה שלי',aqua:'המצפה התת ימי'};
const P={
 city(){sky();sea(-112);scene.fog=new THREE.Fog(col('#d9788a'),55,180);
  box(scene,300,.4,56,tex('grass','#4f8a3e',72,14),0,-.2,2);box(scene,286,.04,7,tex('road','#3a3a42',18,2),0,.02,0);box(scene,6,.05,56,tex('road','#3a3a42',2,14),0,.02,2);
  [-5,5].forEach(z=>[-21.5,21.5].forEach(x=>box(scene,37,.14,2.6,tex('tile','#b9b0aa',18,1),x,.05,z)));
  for(let x=-36;x<=36;x+=5)if(Math.abs(x)>4)box(scene,2,.02,.22,'#f3e9c0',x,.06,0);bounds=[-140,140,-21,24];
  const win=(x,y,z,lit)=>{box(scene,1.5,1.7,.12,'#e9e4da',x,y,z);mesh(scene,new THREE.PlaneGeometry(1.3,1.5),lit?glow('#ffd58a'):std({color:'#27415f',roughness:.05,metalness:.8}),x,y,z+.07);box(scene,.08,1.5,.04,'#e9e4da',x,y,z+.09);};
  BUILD.cinema(-16,-14);BUILD.mall(16,-14);BUILD.villa(-16,14);
  const dome=mesh(scene,new THREE.SphereGeometry(5,36,20,0,Math.PI*2,0,Math.PI/2),std({color:'#2fb4cc',roughness:.05,metalness:.6,transparent:true,opacity:.75}),16,0,14);cyl(scene,5.3,5.5,.6,'#d8d2cc',16,.3,14);
  box(scene,2.8,3,1.2,'#d8d2cc',16,1.5,18.7);box(scene,2,2.5,.1,'#0b3a4a',16,1.25,19.33);solids.push([10.8,21.2,9,19.2]);sign(scene,'מצפה תת ימי',16,6.6,17,'#127a8c',7);
  ['red','blue','mint','limo'].forEach((t,i)=>{const c=carMesh(t);c.position.set([-9,-5,5,10][i],0,19);scene.add(c);solids.push([c.position.x-1.2,c.position.x+1.2,t==='limo'?15.4:16.9,t==='limo'?22.6:21.1]);});sign(scene,'מגרש מכוניות',0,4.4,21,'#5b35b0',7);
  for(let x=-28;x<=28;x+=8){palm(x,-20);if(Math.abs(x)>6){streetLamp(x,-6.6);streetLamp(x,6.6);}}[-28,-25,26,29].forEach((x,i)=>palm(x,i%2?21:8));
  [[-7,-12],[7,-12],[-7,11],[7,11],[-27,-11],[27,-11]].forEach(([x,z])=>{blockTree(x,z);solids.push([x-.4,x+.4,z-.4,z+.4]);});
  BUILD.hotel(42,-10);BUILD.gym(-42,-10);
  box(scene,3,.1,5,tex('grass','#e3c58c',1,2),28,.05,22);sign(scene,'לחוף',28,4,23,'#c96b2a',4);[-1.8,1.8].forEach(x=>cyl(scene,.15,.15,3,'#8a5a33',28+x,1.5,23));
  BUILD.school(-39,13);
  const DP={airport:[40,17.8],school:[-39,17.8],hotel:[42,-6],gym:[-42,-6],beach:[28,22.5],cinema:[-16,-10.2],mall:[16,-10.2],villa:[-16,18.3],aqua:[16,20.2],cars:[0,16]};
  Object.entries(DP).forEach(([k,[x,z]])=>{box(scene,2.8,.06,1.2,'#e8b84a',x,.14,z);
   if(k==='cars')spot(x,z,3,'בחירת מכונית',carPanel);else{const f=()=>goto(k,'city');spot(x,z,2.6,(k==='school'?'כניסה לבית הספר':k==='airport'?'כניסה לשדה התעופה':'כניסה ל'+NAMES[k].slice(1)),f,true);autos.push({x,z,f});}});},
 cinema(){scene.background=col('#2a0f3d');room(22,24,tex('carpet','#6e1f52',6,6),'#b9578f');lamp(-7,5,-3,'#ff5fae',.8,18);lamp(7,5,-3,'#ff5fae',.8,18);lamp(0,4,6,'#ffd0a0',.6,16);
  const video=P.video||(P.video=Object.assign(document.createElement('video'),{playsInline:true,controls:true}));video.setAttribute('playsinline','');
  box(scene,14.6,6,.2,'#2a0f3d',0,3.8,-11.6);
  const c=document.createElement('canvas');c.width=640;c.height=270;const g=c.getContext('2d');g.fillStyle='#fff0fa';g.fillRect(0,0,640,270);g.fillStyle='#c23d8f';g.font='900 46px Rubik,Arial';g.direction='rtl';g.textAlign='center';g.fillText('קולנוע אריאל',320,120);g.font='700 30px Rubik,Arial';g.fillText('בחרו סרט מהגלריה',320,180);
  const idle=srgb(new THREE.CanvasTexture(c)),vt=srgb(new THREE.VideoTexture(video));vt.minFilter=THREE.LinearFilter;
  const scr=mesh(scene,new THREE.PlaneGeometry(14,5.6),new THREE.MeshBasicMaterial({map:video.src?vt:idle,toneMapped:false}),0,3.8,-11.45);P.screen=()=>{scr.material.map=vt;scr.material.needsUpdate=true;};
  for(let i=0;i<28;i++){const b=mesh(scene,new THREE.SphereGeometry(.18,8,8),glow(i%2?'#ffffff':'#ff5fae'),i<14?-10.7:10.7,3,-10+(i%14)*1.6);anims.push(t=>b.scale.setScalar(1+.4*Math.sin(t*4+i)));}
  let n=0;[-4.5,-1.5,1.5].forEach(z=>[-6,-3.6,-1.2,1.2,3.6,6].forEach(x=>{box(scene,1.7,.5,1.2,'#ff5fae',x,.45,z);box(scene,1.7,1.3,.3,'#e2408f',x,1.2,z+.7);
   if([2,9,13].includes(n++)){const v=person({body:'#ffd9bd',hair:['#222a66','#ff9b3d','#2f9e77'][n%3],style:'long',eyes:'#333333',shirt:'#8a6bff',pants:'#333366',acc:'none'});v.position.set(x,-.15,z);v.rotation.y=Math.PI;scene.add(v);}
   else spot(x,z-.2,1.1,'לשבת',()=>sit(x,z));}));
  box(scene,6,1.4,1.4,'#fff0fa',6.5,.7,6);box(scene,6.3,.2,1.7,'#ff5fae',6.5,1.5,6);solids.push([3.3,9.7,5.1,6.9]);sign(scene,'דלפק אוכל',6.5,3.6,6,'#ff5fae',4.5);
  [4.5,5.8].forEach(x=>{cyl(scene,.4,.28,.7,'#ff4d6d',x,1.95,6);ball(scene,.35,'#fff1a8',x,2.4,6);});[7.4,8.4].forEach((x,i)=>cyl(scene,.25,.2,.8,i?'#5ee0c8':'#ffb057',x,2,6));
  spot(6.5,8,2.4,'קניית אוכל',foodPanel);spot(0,0,99,'🎬 בחירת סרט מהגלריה',()=>$('movie').click());
  if(video.src)spot(0,0,99,'▶ לצפות בסרט',watch);door(-7,10.5);},
 mall(){scene.background=col('#d9efff');room(54,36,tex('tile','#ddd6cc',14,9),'#a9bed4');[-16,0,16].forEach(x=>lamp(x,5,-3,'#ffe8c0',.55,24));
  const stall=(x,z,c,name,fn,goods)=>{box(scene,5,1.3,2,c,x,.65,z);box(scene,5.6,.3,2.6,'#ffffff',x,3.7,z);[-2.4,2.4].forEach(d=>cyl(scene,.09,.09,2.6,'#ffffff',x+d,2.4,z));sign(scene,name,x,4.6,z,c,5);
   goods.forEach((g,n)=>ball(scene,.28,g,x-1.6+n*.8,1.6,z));solids.push([x-2.8,x+2.8,z-1,z+1]);spot(x,z+2.4,2.6,name,fn);};
  const P1=['#ff5f7e','#ffd45e','#5ee0c8','#b98cff','#ff9ecb'],F=['#e8a54a','#c8102e','#fff1d0','#6b4420','#48b85c'];
  stall(-20,-13,'#ff8a4d','פיצה',()=>shop('pizza'),F);stall(-12,-13,'#d94f6a','סושי',()=>shop('sushi'),F);stall(-4,-13,'#3fa7d6','גלידה',()=>shop('ice'),P1);stall(4,-13,'#c98d2b','פלאפל',()=>shop('falafel'),F);stall(12,-13,'#a86b3c','מאפייה',()=>shop('bakery'),F);stall(20,-13,'#e0569a','שייקים',()=>shop('shake'),P1);
  stall(-20,-3,'#c2417f','שפתונים',()=>makeup('lip'),P1);stall(-12,-3,'#e0607a','סומק',()=>makeup('blush'),P1);stall(-4,-3,'#7b4dd6','צלליות',()=>makeup('shade'),P1);
  stall(6,-3,'#2b6fd0','רהיטים',furnShop,F);stall(14,-3,'#b05cff','בגדים ואביזרים',clothShop,P1);stall(22,-3,'#2f9e77','עבודה',work,F);
  stall(-14,7,'#ff5fae','סקוויש אוכל',()=>squishShop(0),P1);stall(0,7,'#38a8c9','סקוויש חיות',()=>squishShop(1),P1);stall(14,7,'#8a6bff','סקוויש קסם',()=>squishShop(2),P1);
  [[-25,13],[25,13],[-25,4],[25,4]].forEach(([x,z])=>{cyl(scene,.7,.5,1,'#c96b4a',x,.5,z);ball(scene,1,'#48b85c',x,1.6,z);});door(0,16);},
 villa(){floor=Math.max(0,Math.min(floor,S.streak-1));sky();sea(-105);scene.fog=new THREE.Fog(col('#d9788a'),60,180);
  const W2=13,wc=['#ece3d3','#d9e4ec','#ecdbe0'][floor%3],low=floor===0,oz=low?19:13;
  box(scene,26,.2,18,tex('wood',['#a8743f','#8d6248','#b58a5a'][floor%3],7,5),0,-.1,0);
  wall(26,4,.3,wc,0,2,-9,0,-1);wall(.3,4,18,wc,-W2,2,0,-1,0);wall(.3,4,18,wc,W2,2,0,1,0);
  [[-8.5,9],[8.5,9]].forEach(([x,w])=>wall(w,4,.3,wc,x,2,9,0,1));
  [-8,0,8].forEach(x=>{box(scene,4,2,.1,'#f4efe6',x,2.3,-8.82);mesh(scene,new THREE.PlaneGeometry(3.7,1.7),glow(x?'#ff9a6a':'#e8688a'),x,2.3,-8.75);});
  const inner=(w,d,x,z)=>{box(scene,w,2.2,d,wc,x,1.1,z);solids.push([x-w/2-.3,x+w/2+.3,z-d/2-.3,z+d/2+.3]);};
  inner(.25,5,-4,-6.5);inner(.25,5,4,-6.5);inner(5,.25,-10.5,-.5);inner(3,.25,-5.3,-.5);inner(5,.25,10.5,-.5);inner(3,.25,5.3,-.5);
  const solid=(x,z,w,d)=>solids.push([x-w/2,x+w/2,z-d/2,z+d/2]);
  /* bedroom */ box(scene,3.4,.55,4,'#6d4a35',-9,.28,-6.3);box(scene,3.2,.3,3.9,'#f4f1ea',-9,.7,-6.3);box(scene,3.3,.12,2.4,'#b0486e',-9,.9,-5.5);[-9.8,-8.2].forEach(x=>box(scene,1.3,.22,.7,'#ffffff',x,.96,-7.8));box(scene,3.6,1.6,.25,'#4d3325',-9,.8,-8.4);solid(-9,-6.3,3.6,4.2);box(scene,1.8,3,.8,'#d8c7ae',-5.4,1.5,-8.2);
  /* kitchen */ box(scene,7,1.1,1.2,'#f1ece4',8.5,.55,-8.1);box(scene,7.1,.1,1.3,gloss('#33333b'),8.5,1.15,-8.1);box(scene,1.4,3,1.2,gloss('#c4c8d0'),12,1.5,-5.6);box(scene,3.6,1.1,1.4,'#f1ece4',8,.55,-4.4);box(scene,3.8,.1,1.6,gloss('#d9d0c4'),8,1.15,-4.4);[7,8,9].forEach(x=>{cyl(scene,.35,.35,.1,'#7a4a2c',x,.8,-3);cyl(scene,.05,.05,.8,gloss('#aaaaaa'),x,.4,-3);});solid(8.5,-8.1,7.2,1.3);solid(8,-4.4,3.8,1.6);solid(12,-5.6,1.5,1.3);
  /* living room */ box(scene,6,.04,4.4,'#b8a48c',0,.03,-4.8);box(scene,4.6,.55,1.4,'#4a6478',0,.35,-3.2);box(scene,4.6,.9,.4,'#3d5466',0,.9,-2.6);[-2.45,2.45].forEach(x=>box(scene,.4,.8,1.4,'#3d5466',x,.5,-3.2));box(scene,2,.35,1.1,'#5b3a26',0,.3,-5);box(scene,4,.55,.7,'#2c2420',0,.3,-8.4);box(scene,3.4,1.9,.12,'#0c0c12',0,1.8,-8.7);solid(0,-3,5.3,1.9);solid(0,-5,2.2,1.3);
  /* bathroom */ box(scene,4,.06,5,tex('tile','#cfe0e4',4,5),-10.8,.04,4);box(scene,1.8,.8,3.6,'#ffffff',-11.7,.4,3);box(scene,1.5,.1,3.3,'#8fd0e4',-11.7,.82,3);solid(-11.7,3,2,3.8);box(scene,1.2,1,.8,'#f6f6f6',-11.9,.5,7.6);
  /* dining */ box(scene,3.6,.12,2,'#6d4a35',8,1.05,4);[[6.5,3.2],[9.5,3.2],[6.5,4.8],[9.5,4.8]].forEach(([x,z])=>cyl(scene,.09,.09,1,'#3d281c',x,.5,z));[6.9,8,9.1].forEach(x=>[2.3,5.7].forEach(z=>{box(scene,.8,.12,.8,'#c9b59a',x,.6,z);box(scene,.8,.9,.1,'#c9b59a',x,1.05,z+(z<4?-.4:.4));}));solid(8,4,4.4,4);
  [[-3,-8],[3,-8],[12,8],[-5,8]].forEach(([x,z])=>{cyl(scene,.4,.3,.7,'#a55c3c',x,.35,z);ball(scene,.6,'#35703a',x,1.15,z);});
  [[-9,-5],[0,-4],[8,-4],[0,4]].forEach(([x,z])=>lamp(x,3.4,z,'#ffd9a0',.45,11));
  if(low){ /* garden with pool */
   box(scene,30,.2,11,tex('tile','#c9bba8',15,5),0,-.12,14.5);box(scene,11.2,.14,6.2,'#f2ede4',-2,0,14.8);
   const wm=std({color:'#1fa8d8',roughness:.05,metalness:.35,transparent:true,opacity:.8,emissive:'#06465c'});const water=mesh(scene,new THREE.PlaneGeometry(10.4,5.4,40,20),wm,-2,.15,14.8);water.rotation.x=-Math.PI/2;
   const pos=water.geometry.attributes.position;anims.push(t=>{for(let i=0;i<pos.count;i++)pos.setZ(i,Math.sin(pos.getX(i)*2+t*2)*.025+Math.cos(pos.getY(i)*2.5+t*1.6)*.025);pos.needsUpdate=true;});
   pools.push([-7,3,12.2,17.4]);[6,9].forEach(x=>{box(scene,1.3,.3,2.8,'#f4efe6',x,.4,15);const b=box(scene,1.3,.2,1.1,'#f4efe6',x,.75,16.5);b.rotation.x=-.7;});
   cyl(scene,.06,.06,3,'#8a8a8a',7.5,1.5,14);cyl(scene,0,2,.7,'#d8574a',7.5,3.2,14);palm(-11,16);palm(11.5,17);sign(scene,'בריכה',-2,3,18.6,'#1786ad',3.5);}
  else{ /* balcony */
   box(scene,16,.2,4,tex('wood','#7d5a3c',5,1),0,-.12,11);box(scene,16,1,.08,glass,0,.55,13);box(scene,16,.08,.14,gloss('#c9a45c'),0,1.08,13);[-8,8].forEach(x=>box(scene,.08,1,4,glass,x,.55,11));
   [-4,4].forEach(x=>{box(scene,1.3,.5,1.3,'#d8cfc4',x,.3,11.6);box(scene,1.3,1,.25,'#d8cfc4',x,.8,12.2);});cyl(scene,.6,.6,.1,'#5b3a26',0,.8,11.4);cyl(scene,.08,.08,.8,'#5b3a26',0,.4,11.4);sign(scene,'מרפסת',0,3,13,'#b4533a',3.5);}
  bounds=low?[-12.3,12.3,-8.2,19]:[-12.3,12.3,-8.2,12.5];
  /* front wall beside the wide opening, and balcony limits */ solids.push([-13,-4,8.6,9.4],[4,13,8.6,9.4]);if(!low)solids.push([-13,-7.7,9,13],[7.7,13,9,13]);
  sign(scene,'קומה '+(floor+1),0,4.6,-8.6,'#8a4a32',3.5);
  S.furn.filter(f=>f.fl===floor).forEach(f=>{const m=furnMesh(f.t);m.position.set(f.x,0,f.z);scene.add(m);});
  spot(0,0,99,'להניח רהיט',placePanel);
  if(S.furn.some(f=>f.fl===floor))spot(0,0,99,'להרים רהיט קרוב',pickUp);
  if(floor<S.streak-1)spot(0,0,99,'לקומה למעלה',()=>{floor++;goto('villa')});
  if(floor>0)spot(0,0,99,'לקומה למטה',()=>{floor--;goto('villa')});door(2,7);},
 aqua(){scene.background=col('#06466b');scene.fog=new THREE.Fog(col('#06466b'),22,75);box(scene,24,.2,16,'#2a6f8f',0,-.1,2,0);bounds=[-11,11,-3.5,8.5];
  for(let i=-12;i<=12;i+=4)cyl(scene,.15,.15,8,'#ffd45e',i,4,-5);box(scene,24,.3,.3,'#ffd45e',0,1.2,-5);
  const whale=(c,s,y,z,sp,off)=>{const w=new THREE.Group();const b=ball(w,1.6,c,0,0,0,.12);b.scale.set(2.2,1,1);const belly=ball(w,1.3,'#dff6ff',.4,-.45,0,0);belly.scale.set(2,.8,1.05);
    const tl=cyl(w,.15,.9,2.2,c,-4,.2,0);tl.rotation.z=Math.PI/2;[-.7,.7].forEach(dz=>{const f=ball(w,.6,c,-5.2,.3,dz);f.scale.set(1,.2,1.3);});
    [-1,1].forEach(q=>mesh(w,new THREE.SphereGeometry(.18,8,8),glow('#06233a'),2.6,.2,q*1.05));w.scale.setScalar(s);scene.add(w);
    anims.push(t=>{const x=((t*sp+off)%70)-35;w.position.set(x,y+Math.sin(t+off)*.8,z);w.rotation.z=Math.sin(t*1.3+off)*.08;});};
  whale('#4f8fd9',1.4,7,-20,3,10);whale('#7b6fd6',.8,3,-12,4,40);
  for(let i=0;i<40;i++){const f=new THREE.Group(),c=['#ffb057','#ff5fae','#ffd45e','#5ee0c8'][i%4];const b=ball(f,.3,c,0,0,0,.05);b.scale.set(1.5,1,.6);const t2=cyl(f,0,.3,.45,c,-.6,0,0);t2.rotation.z=-Math.PI/2;scene.add(f);
   const sp=1+Math.random()*3,y=1+Math.random()*9,z=-7-Math.random()*12,o=Math.random()*50,dir=i%2?1:-1;f.rotation.y=dir>0?0:Math.PI;anims.push(t=>f.position.set(dir*(((t*sp+o)%44)-22),y+Math.sin(t*2+o)*.4,z));}
  for(let i=0;i<6;i++){const j=new THREE.Group();mesh(j,new THREE.SphereGeometry(.8,16,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({color:col(i%2?'#ff9be8':'#9bfff0'),transparent:true,opacity:.75}),0,0,0);
   for(let k=-2;k<=2;k++)mesh(j,new THREE.CylinderGeometry(.04,.02,1.4,5),glow('#ffd6f6'),k*.25,-.7,0);scene.add(j);anims.push(t=>{j.position.set(-15+i*6,4+Math.sin(t*.7+i*2)*2.5,-9);j.scale.y=1+.2*Math.sin(t*3+i);});}
  for(let i=-14;i<=14;i+=2){const c=cyl(scene,0,.5,1.5+Math.abs(Math.sin(i))*2,['#ff6f91','#48b85c','#b05cff'][Math.abs(i/2)%3],i,1,-7);}
  door(0,7);}
};
let sun,autos=[],pools=[],yaw=0,pitch=.34,dist=11,armed=false;
/* ---------- slides, ball pits, hotel, beach, gymboree ---------- */
let ride=null,roomNo=101;
function slide(pts,color,dots){const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));
 mesh(scene,new THREE.TubeGeometry(curve,90,.6,16,false),std({color,roughness:.2,metalness:.25}),0,0,0);
 if(dots)for(let i=2;i<60;i++){const u=i/60,p=curve.getPointAt(u),a=i*2.4;ball(scene,.13,dots,p.x+Math.cos(a)*.55,p.y+Math.sin(a)*.4,p.z+Math.sin(a)*.4);}
 const top=pts[0];cyl(scene,.12,.12,top[1],'#f4f4f8',top[0],top[1]/2,top[2]);cyl(scene,1.2,1.2,.2,'#ff8fc0',top[0],top[1]-.6,top[2]);
 const e=pts[pts.length-1];spot(e[0],e[2],2.8,'להתגלש',()=>{ride={curve,t:0,dur:curve.getLength()/8};curKey=null;});}
function balls(x,z,w,d,colors,n){box(scene,w+.6,.5,.35,'#f6c3cf',x,.25,z-d/2);box(scene,w+.6,.5,.35,'#f6c3cf',x,.25,z+d/2);box(scene,.35,.5,d,'#f6c3cf',x-w/2,.25,z);box(scene,.35,.5,d,'#f6c3cf',x+w/2,.25,z);
 const m=new THREE.InstancedMesh(new THREE.SphereGeometry(.24,10,8),std({color:'#ffffff',roughness:.3}),n),o=new THREE.Object3D();
 for(let i=0;i<n;i++){o.position.set(x+(Math.random()-.5)*(w-.6),.15+Math.random()*.5,z+(Math.random()-.5)*(d-.6));o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col(colors[i%colors.length]));}scene.add(m);}
function water(x,z,w,d){box(scene,w+.8,.14,d+.8,'#f2ede4',x,0,z);const g=new THREE.PlaneGeometry(w,d,30,20);
 const m=mesh(scene,g,std({color:'#1fa8d8',roughness:.05,metalness:.35,transparent:true,opacity:.8,emissive:'#06465c'}),x,.16,z);m.rotation.x=-Math.PI/2;
 const p=g.attributes.position;anims.push(t=>{for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(p.getX(i)*2+t*2)*.03+Math.cos(p.getY(i)*2.5+t*1.6)*.03);p.needsUpdate=true;});pools.push([x-w/2,x+w/2,z-d/2,z+d/2]);}
function umbrella(x,z,c){cyl(scene,.07,.07,3,'#eeeeee',x,1.5,z);cyl(scene,0,2,.8,c,x,3.3,z);box(scene,1.2,.25,2.6,'#ffffff',x+1.8,.35,z);}
const back=(x,z,label,to)=>{box(scene,2.4,.06,1.2,'#ffd45e',x,.1,z);const f=()=>goto(to,place);spot(x,z,1.8,label,f,true);autos.push({x,z,f});};
Object.assign(P,{
 hotel(){scene.background=col('#f3e3d3');room(30,20,tex('tile','#efe6dc',8,6),'#e9c9c0');[-8,0,8].forEach(x=>lamp(x,4.5,-2,'#ffe2b8',.5,14));
  [-13,13].forEach(x=>[-7,6].forEach(z=>{cyl(scene,.45,.45,6,gloss('#d9b77a'),x,3,z);solids.push([x-.6,x+.6,z-.6,z+.6]);}));
  box(scene,7,1.2,1.4,'#8a5a48',0,.6,-6);box(scene,7.3,.15,1.7,gloss('#f4ede4'),0,1.28,-6);solids.push([-3.8,3.8,-7,-5.2]);sign(scene,'מלון אריאל',0,5,-9.5,'#a8466f',8);
  [-8,8].forEach(x=>{box(scene,4,.6,1.6,'#c25b86',x,.35,2);box(scene,4,1,.4,'#a84a73',x,.9,2.8);solids.push([x-2.2,x+2.2,1,3.2]);});
  spot(0,-4,3,'בחירת חדר',roomPanel);back(-9,-8,'לפארק המים','water');back(9,-8,'למעלית ולחדרים','hotelroom');sign(scene,'פארק מים',-9,3.6,-8.5,'#1786ad',4);sign(scene,'חדרים',9,3.6,-8.5,'#7b4dd6',4);door(0,8.5);},
 hotelroom(){const n=roomNo%100,f=Math.floor(roomNo/100);scene.background=col('#20183a');const c=['#e9d3da','#d3e2ea','#e3dcf2','#dcebd9'][n%4];
  room(16,13,tex('wood','#a8805a',4,3),c);lamp(0,4,0,'#ffd9a0',.8,16);sign(scene,'חדר '+roomNo,0,4.6,-6.2,'#7b4dd6',3.5);
  [-3.5,1].slice(0,1+n%2).forEach(x=>{const b=furnMesh('bed');b.position.set(x,0,-3.8);scene.add(b);solids.push([x-1.3,x+1.3,-5.6,-2.2]);});
  [['sofa',4.8,0],['tv',4.8,-5],['plant',-6.8,4],['lamp',-6.5,-5],['rug',0,1.5]].forEach(([t,x,z])=>{const m=furnMesh(t);m.position.set(x,0,z);scene.add(m);});
  box(scene,.1,2.4,4,glow(['#ff9a6a','#7fc8ff','#b98cff'][f%3]),-7.8,2.3,0);back(3,5.3,'חזרה ללובי','hotel');spot(0,0,99,'חדר אחר',roomPanel);},
 water(){sky();sea(-105);scene.fog=new THREE.Fog(col('#d9788a'),60,180);box(scene,40,.3,34,tex('tile','#d8c9b4',14,12),0,-.16,0);bounds=[-19,19,-16,16];
  water(0,0,16,10);water(-13,7,8,7);
  slide([[-11,8,-13],[-6,6.5,-13],[-4,5,-9],[-8,3.5,-7],[-5,2,-6],[-2,.6,-3]],'#ff5fae');
  slide([[11,9,-13],[5,7.5,-13],[5,6,-8],[11,4.5,-7],[10,2.5,-3],[5,.6,-1]],'#ffd45e');
  slide([[16,6,4],[14,4.5,9],[9,3,10],[7,1.5,6],[5,.6,3]],'#5ee0c8');
  [[13,13,'#ff6f91'],[6,13,'#ffb057'],[-3,13,'#8a6bff']].forEach(a=>umbrella(...a));[[-17,-6],[17,-4],[-17,14]].forEach(([x,z])=>palm(x,z));
  sign(scene,'פארק מים',0,9,-15,'#1786ad',9);back(1,15,'חזרה למלון','hotel');},
 beach(){sky();sea(-92);scene.fog=new THREE.Fog(col('#d9788a'),60,190);box(scene,70,.3,34,tex('grass','#e3c58c',16,8),0,-.16,9);bounds=[-30,30,-16,22];
  const foam=box(scene,70,.05,.8,'#ffffff',0,0,-8);anims.push(t=>foam.position.z=-8+Math.sin(t*1.2)*.7);
  water(0,-12.5,60,9);[[-20,2,'#ff5f7e'],[-9,6,'#5ee0c8'],[9,3,'#ffd45e'],[20,8,'#b05cff']].forEach(a=>umbrella(...a));
  [[-28,12],[-24,-3],[26,-2],[28,15],[14,18]].forEach(([x,z])=>palm(x,z));
  [[-4,9,'#ff4d6d'],[5,11,'#4db8ff'],[13,-4,'#ffd45e']].forEach(([x,z,c])=>ball(scene,.55,c,x,.55,z));
  for(let i=0;i<3;i++){cyl(scene,.5,.7,.9,'#d8b06a',-14+i*1.3,.45,13-(i%2));cyl(scene,0,.5,.6,'#d8b06a',-14+i*1.3,1.2,13-(i%2));}
  sign(scene,'חוף אריאל',0,5,19,'#c96b2a',6);back(0,19,'חזרה לעיר','city');},
 gym(){scene.background=col('#eadcf5');room(40,30,tex('carpet','#b9aecb',10,8),'#f1cdd8');[[-12,-6],[12,-6],[0,8]].forEach(([x,z])=>lamp(x,5.5,z,'#fff0f4',.55,20));
  /* polka dot spiral slide */ const sp=[];for(let i=0;i<=20;i++){const a=i*.62,r=3.2;sp.push([Math.cos(a)*r-1,9-i*.42,Math.sin(a)*r-7]);}sp.push([3,.6,-2.5]);slide(sp,'#f7f2f4','#1d1a2b');
  balls(5,0,9,6,['#ffffff','#f4a08c','#f7c9d0','#a8cfc4'],700);
  slide([[-16,6,-12],[-13,5,-9],[-15,3.5,-5],[-12,2,-3],[-11,.6,1]],'#c9ced8');balls(-12,4,10,7,['#c79be8','#b8b8c4','#ef9fd0'],700);
  ['#e8413c','#3d8bff','#ffd45e','#3fbf5f'].forEach((c,i)=>{const x=9+i*2.4;slide([[x,5,-13],[x,3.8,-10],[x,2,-8],[x,.6,-5]],c);});
  balls(13,8,10,7,['#e8413c','#3d8bff','#ffd45e','#3fbf5f','#b05cff'],700);
  /* monster tunnel */ const arch=mesh(scene,new THREE.TorusGeometry(2.4,.8,14,28,Math.PI),std({color:'#ffb84d',roughness:.35}),-1,0,6);
  [-1,1].forEach(q=>{cyl(scene,.18,.25,1.4,'#ffb84d',-1+q*1.1,3.6,6);ball(scene,.8,'#ffffff',-1+q*1.1,4.6,6);ball(scene,.35,'#2b4a9a',-1+q*1.1,4.6,6.65);solids.push([-1+q*2.4-.8,-1+q*2.4+.8,5.2,6.8]);});
  for(let i=-3;i<=3;i++){const t=cyl(scene,0,.22,.55,'#ffffff',-1+i*.45,2.05-i*i*.05,6.4);t.rotation.z=Math.PI;}
  /* striped tower and umbrellas */ for(let i=0;i<10;i++)cyl(scene,2,2,.7,i%2?'#4b4a86':'#f3d3de',-17,.35+i*.7,-12);cyl(scene,0,2.8,2,'#e8788f',-17,8,-12);
  [[-6,10],[6,-12]].forEach(([x,z])=>{cyl(scene,.12,.12,5,'#3c3570',x,2.5,z);cyl(scene,.3,2,1.1,'#fbf3ee',x,5.3,z);});
  sign(scene,'ג\'ימבורי אריאל',0,9.5,-14,'#c2417f',10);door(0,13.5);}
});
function roomPanel(){const p=panel('בחרי חדר במלון');for(let f=1;f<=5;f++){el('h3','קומה '+f,p);const r=el('div',null,p,'row');for(let n=1;n<=8;n++)btn(r,String(f*100+n),()=>{roomNo=f*100+n;goto('hotelroom');},roomNo===f*100+n?'on':'');}}
/* ---------- shops, squishies, school, dining ---------- */
const SHOPS={pizza:['פיצה (חלבי)',[['משולש פיצה',1],['פיצה משפחתית',3],['לחם שום',1]]],sushi:['סושי (פרווה)',[['מאקי ירקות',2],['סושי אבוקדו',2],['אדממה',1]]],ice:['גלידה (חלבי)',[['כדור וניל',1],['גביע קשת',2],['ארטיק תות',1]]],falafel:['פלאפל (פרווה)',[['מנת פלאפל',2],['צ׳יפס',1],['חומוס',1]]],bakery:['מאפייה (חלבי)',[['קרואסון',1],['עוגת שוקולד',3],['סופגנייה',1]]],shake:['שייקים',[['שייק בננה',1],['שייק תות',1],['לימונדה',1]]]};
function shop(k){const [t,items]=SHOPS[k],p=panel(t+', כשר');const r=el('div',null,p,'row');items.forEach(([n,c])=>btn(r,n+', '+moneyTxt(c),()=>{if(pay(c))toast('בתאבון! קיבלת '+n);}));}
const MAKE={lip:['שפתונים',['#e0245e','#ff5fae','#b0306a','#ff7a59','#8a2b4a']],blush:['סומק',['#ff8fa8','#ff9d7a','#e8688a']],shade:['צלליות',['#b98cff','#5ee0c8','#ffd45e','#ff9ecb','#6aa8ff']]};
function makeup(k){const p=panel(MAKE[k][0]+', כל גוון מון אחד');const r=el('div',null,p,'row');
 MAKE[k][1].forEach(c=>{const id=k+c,b=btn(r,'',()=>{if(!S.owned.includes(id)){if(!pay(1))return;S.owned.push(id);}S.skin[k]=c;save();dress();makeup(k);toast('התאפרת!');},'sw'+(S.skin[k]===c?' on':''));b.style.background=c;b.setAttribute('aria-label',MAKE[k][0]+' '+c);});
 btn(r,'להוריד',()=>{delete S.skin[k];save();dress();makeup(k);});}
const SQ=[[['🍓','תות',1],['🍩','סופגנייה',1],['🍞','לחם',1],['🍑','אפרסק',1],['🍦','גלידה',2],['🧁','קאפקייק',2],['🍉','אבטיח',2],['🥑','אבוקדו',3]],
 [['🐱','חתול',1],['🐶','כלב',1],['🐰','ארנב',1],['🐼','פנדה',2],['🐧','פינגווין',2],['🐸','צפרדע',2],['🐳','לווייתן',3],['🐙','תמנון',3]],
 [['⭐','כוכב',1],['🌈','קשת',2],['☁️','ענן',1],['🌙','ירח',2],['💖','לב נוצץ',2],['🦄','חד קרן',3],['👑','כתר',3],['💎','יהלום',4]]];
function squishShop(n){const p=panel('חנות סקווישים');const r=el('div',null,p,'row');SQ[n].forEach(([e,name,c])=>{const have=(S.squish||{})[e]||0;btn(r,e+' '+name+', '+moneyTxt(c)+(have?' (יש '+have+')':''),()=>{if(!pay(c))return;S.squish=S.squish||{};S.squish[e]=have+1;save();toast(name+' נוסף לאוסף!');squishShop(n);});});}
function collection(){const all=SQ.flat(),mine=S.squish||{},got=all.filter(a=>mine[a[0]]).length;const p=panel('אוסף הסקווישים: '+got+' מתוך '+all.length);
 if(!got)el('p','עדיין אין סקווישים. קונים אותם בקניון.',p);else el('p','לוחצים על סקוויש כדי למעוך אותו',p);const r=el('div',null,p,'row');
 all.forEach(([e,name])=>{const c=mine[e];const b=btn(r,c?e:'❔',()=>{if(!c)return;b.animate([{transform:'scale(1)'},{transform:'scale(1.45,.55)'},{transform:'scale(.85,1.2)'},{transform:'scale(1)'}],{duration:500});});b.style.fontSize='34px';b.style.minWidth='62px';b.setAttribute('aria-label',c?name:'עוד לא נאסף');if(!c)b.style.opacity=.4;else if(c>1)el('small',' ×'+c,b).style.fontSize='13px';});}
const pickN=a=>a.slice().sort(()=>Math.random()-.5);
const SUBJ={math:['חשבון','כפל הוא חיבור חוזר: 4 כפול 3 זה 4 ועוד 4 ועוד 4, כלומר 12.',()=>[...Array(5)].map(()=>{const a=2+Math.random()*8|0,b=2+Math.random()*8|0;return [a+' × '+b+' = ?',String(a*b),[String(a*b+a),String(a*b-1),String(a*b+2)]];})],
 eng:['אנגלית','Dog זה כלב, Cat זה חתול, House זה בית, Water זה מים, Book זה ספר, Sun זה שמש.',()=>pickN([['Dog','כלב',['חתול','בית','ספר']],['Cat','חתול',['כלב','מים','שמש']],['House','בית',['ספר','כלב','מים']],['Water','מים',['שמש','בית','חתול']],['Book','ספר',['כלב','מים','בית']],['Sun','שמש',['ספר','חתול','מים']]]).slice(0,5)],
 sci:['מדעים','לווייתן הוא יונק ונושם אוויר. דגים נושמים בזימים. צמחים מייצרים מזון בעזרת אור השמש.',()=>pickN([['איך לווייתן נושם?','אוויר מעל המים',['בזימים','דרך העור בלבד','הוא לא נושם']],['איך דג נושם?','בזימים',['בריאות','באף','בסנפירים']],['מה צמח צריך כדי לייצר מזון?','אור',['חושך','חול בלבד','רעש']],['לווייתן הוא...','יונק',['דג','זוחל','עוף']],['מה קורה למים בקור חזק?','קופאים',['רותחים','נעלמים','נשרפים']]])],
 heb:['עברית','הפכים הם מילים עם משמעות הפוכה, כמו גדול וקטן, או יום ולילה.',()=>pickN([['ההפך של חם','קר',['חמים','רותח','אדום']],['ההפך של גבוה','נמוך',['ארוך','רחב','גדול']],['ההפך של שמח','עצוב',['צוחק','מהיר','חזק']],['ההפך של מלא','ריק',['כבד','שלם','עגול']],['ההפך של מהיר','איטי',['זריז','קצר','קל']],['ההפך של פתוח','סגור',['רחב','חדש','נקי']]]).slice(0,5)]};
function lesson(k){const[n,text]=SUBJ[k];const p=panel('שיעור '+n);el('p',text,p).style.fontSize='17px';btn(p,'למבחן',()=>exam(k),'go');}
function exam(k){const qs=SUBJ[k][2]();let i=0,ok=0;(function next(){if(i===qs.length){const pass=ok>=4;S.grades=S.grades||{};S.grades[k]=Math.max(S.grades[k]||0,ok*20);let extra='';
   S.paid=S.paid||{};if(pass&&S.paid[k]!==dayStr(new Date())){S.paid[k]=dayStr(new Date());S.money+=2;extra='. קיבלת 2 מונים';}save();hud();const p=panel('הציון שלך: '+ok*20);el('p',(pass?'כל הכבוד':'אפשר לנסות שוב')+extra,p);btn(p,'מבחן נוסף',()=>exam(k));return;}
  const[q,a,wrong]=qs[i];const p=panel('מבחן '+SUBJ[k][0]+', שאלה '+(i+1)+' מתוך '+qs.length);el('h3',q,p).style.fontSize='20px';const r=el('div',null,p,'row');
  pickN([a,...wrong]).forEach(o=>btn(r,o,()=>{if(o===a){ok++;toast('נכון!');}else toast('התשובה: '+a);i++;next();}));})();}
function grades(){const p=panel('חדר המנהלת: התעודה שלי');Object.entries(SUBJ).forEach(([k,[n]])=>el('p',n+': '+((S.grades||{})[k]!=null?S.grades[k]:'עוד לא נבחנת'),p));}
function canteen(){const p=panel('קפיטרייה, כשר');const r=el('div',null,p,'row');['כריך גבינה','תפוח','מיץ תפוזים','עוגיה'].forEach(n=>btn(r,n+', מון אחד',()=>{if(pay(1))toast('בתאבון!');}));}
const npc=(x,z,ry,hair,shirt)=>{const v=person({body:'#e8b48a',hair,style:'short',eyes:'#4a2b1a',shirt,pants:'#333366',acc:'none'});v.position.set(x,0,z);v.rotation.y=ry;scene.add(v);};
const table=(x,z,w,d,c)=>{box(scene,w,.14,d,c,x,1.05,z);[-1,1].forEach(a=>[-1,1].forEach(b=>cyl(scene,.07,.07,1,'#8a8a92',x+a*(w/2-.15),.5,z+b*(d/2-.15))));solids.push([x-w/2-.2,x+w/2+.2,z-d/2-.2,z+d/2+.2]);};
const chair=(x,z,c)=>{box(scene,.8,.12,.8,c,x,.6,z);box(scene,.8,.8,.1,c,x,1,z+.4);};
Object.assign(P,{
 school(){scene.background=col('#cfe8ff');room(56,38,tex('tile','#e4dccd',14,10),'#f0d9b5');[-18,0,18].forEach(x=>lamp(x,5,-6,'#fff0d0',.55,26));
  const low=(w,d,x,z,c)=>{box(scene,w,1.6,d,c,x,.8,z);solids.push([x-w/2-.3,x+w/2+.3,z-d/2-.3,z+d/2+.3]);};
  Object.entries(SUBJ).forEach(([k,[n]],i)=>{const x=-21+i*14;box(scene,8,2.8,.15,'#1f5c46',x,2.4,-18.7);sign(scene,'כיתת '+n,x,4.8,-18.4,'#2b6fd0',5);npc(x+3,-16,0,'#3a2418',['#c2417f','#2f9e77','#7b4dd6','#d8574a'][i]);
   for(let a=-1;a<=1;a++)for(let b=0;b<2;b++){table(x+a*3,-12+b*3.2,1.8,1,'#c9a06a');chair(x+a*3,-10.9+b*3.2,'#3d8bff');}
   if(i<3){low(.25,8,x+7,-15,'#f0d9b5');}spot(x,-15.5,3.2,'שיעור '+n,()=>lesson(k));});
  /* cafeteria */ low(.25,11,4,11,'#e8b48a');box(scene,10,1.2,1.4,gloss('#c8ccd4'),-17,.6,3);solids.push([-22.2,-11.8,2,4]);['#e8413c','#ffd45e','#48b85c','#ff9d3d','#e8a54a'].forEach((c,i)=>ball(scene,.3,c,-20+i*1.5,1.5,3));sign(scene,'קפיטרייה',-17,4.4,3,'#c96b2a',6);spot(-17,5.4,3,'קנייה בקפיטרייה',canteen);
  [-21,-13,-5].forEach(x=>[9,14].forEach(z=>{table(x,z,3,1.6,'#f4f1ea');chair(x,z+1.4,'#ff8a4d');chair(x,z-1.4,'#ff8a4d');}));
  /* principal */ low(.25,11,10,11,'#8a5a48');box(scene,10,.05,8,'#8e3b56',19,.04,10);table(19,8,5,1.8,'#5b3a26');npc(19,6,0,'#6b6b72','#333a5c');chair(19,11,'#8a5a48');box(scene,6,3,.6,'#6d4a35',25,1.5,3);solids.push([22,28,2.6,3.4]);sign(scene,'חדר המנהלת',19,4.4,6,'#8a3b5c',6);spot(19,11.5,3.2,'לראות תעודה',grades);
  sign(scene,'בית ספר אריאל',0,6.6,-4,'#c2417f',10);door(0,17);},
 dining(){scene.background=col('#f3e3d3');room(30,22,tex('wood','#9a6a48',8,6),'#d9b4a8');[-8,8].forEach(x=>lamp(x,4.5,0,'#ffd9a0',.65,18));
  box(scene,16,1.2,1.6,'#f4ede4',0,.6,-8);solids.push([-8.3,8.3,-9,-7]);['#e8a54a','#48b85c','#c8102e','#fff1d0','#ff9ecb','#ffd45e','#a86b3c'].forEach((c,i)=>{cyl(scene,.7,.6,.15,'#ffffff',-6+i*2,1.28,-8);ball(scene,.4,c,-6+i*2,1.55,-8);});sign(scene,'חדר אוכל',0,4.6,-10.5,'#a8466f',7);
  [-9,0,9].forEach(x=>[-1,5].forEach(z=>{table(x,z,3.4,2,'#ffffff');cyl(scene,.15,.2,.4,'#ff5fae',x,1.35,z);chair(x-.8,z+1.7,'#a8466f');chair(x+.8,z+1.7,'#a8466f');}));
  spot(0,-5.5,4,'לקחת מהמזנון',()=>{const p=panel('מזנון המלון, כשר, חינם לאורחים');const r=el('div',null,p,'row');['פנקייקים','סלט ירקות','פסטה','פירות','יוגורט'].forEach(n=>btn(r,n,()=>{close();toast('בתאבון! לקחת '+n);}));});back(0,9.5,'חזרה ללובי','hotel');}
});
const hotelBase=P.hotel;P.hotel=()=>{hotelBase();back(9,7,'לחדר האוכל','dining');sign(scene,'חדר אוכל',9,3.6,7,'#c96b2a',4);};
/* ---------- giant observatory ---------- */
const SEA=[
 ['הלווייתנים',[['לווייתן כחול','whale','#4f7fc8',1.5,'החיה הגדולה ביותר שידועה לנו'],['לווייתן גדול סנפיר','whale','#5a6b8a',1.1,'שר שירים ארוכים'],['ראשתן','whale','#6a6a78',1.2,'צולל עמוק מאוד'],['לוויתן לבן','whale','#eef4fa',.7,'נקרא גם בלוגה'],['חד שן ימי','narwhal','#9fb4c8',.7,'יש לו שן ארוכה כמו קרן'],['קטלן','orca','#141a24',.8,'חי בלהקות משפחתיות']]],
 ['הכרישים',[['כריש לווייתן','shark','#4a6a86',1.4,'הדג הגדול ביותר'],['כריש לבן','shark','#9aa8b4',1,'מריח טוב מאוד'],['כריש פטיש','hammer','#7d8b94',.9,'ראשו בצורת פטיש'],['חתול ים ענק','ray','#2c3444',1.2,'עף במים בעזרת הסנפירים'],['טריגון','ray','#b59a6a',.7,'מתחבא בחול'],['דג חרב','sword','#4560a0',.8,'שוחה מהר מאוד']]],
 ['יונקי הים',[['דולפין','dolphin','#7fa8c8',.8,'מתקשר בשריקות'],['כלב ים','seal','#8a8f98',.8,'ישן גם במים'],['אריה ים','seal','#9a6a44',.9,'הולך על הסנפירים'],['ניבתן','walrus','#a8766a',1,'יש לו שני ניבים ארוכים'],['תחש הים','seal','#a89c94',1.1,'אוכל צמחי ים'],['לוטרה','seal','#6b4428',.6,'צפה על הגב']]],
 ['שונית האלמוגים',[['דג ליצן','fish','#ff7a1a',.7,'גר בין זרועות שושנת ים'],['דג מנתח','fish','#2f6fe0',.8,'כחול עם זנב צהוב'],['אבו נפחא','puffer','#d8b84a',.8,'מתנפח כמו כדור'],['סוסון ים','horse','#ffb040',1,'האבא נושא את הביצים'],['זהרון','lion','#c8402e',.8,'יש לו קוצים ארסיים'],['צב ים','turtle','#4f8a50',1,'חוזר לחוף להטיל ביצים']]],
 ['זוחלים בקרקעית',[['תמנון','octo','#d0508a',1,'יש לו שלושה לבבות'],['דיונון','squid','#e88a70',1,'שוחה לאחור בסילון מים'],['סרטן','crab','#e0462e',1,'הולך הצידה'],['לובסטר','crab','#a8322a',.9,'מחליף את השריון'],['כוכב ים','star','#ff8a3d',1,'יכול לגדל זרוע מחדש'],['קיפוד ים','urchin','#5a2a70',.8,'מכוסה קוצים']]],
 ['ים הקרח והמעמקים',[['פינגווין','penguin','#1c2230',1,'עוף ששוחה ולא עף'],['דוב קוטב','bear','#f4f1e6',1,'שחיין מצוין'],['דג חכאי','angler','#4a3a34',1,'יש לו פנס קטן בראש'],['צלופח','eel','#6a7a3a',1,'ארוך כמו נחש'],['מדוזה','jelly','#ff9be8',1,'אין לה מוח'],['שרימפס','eel','#ff9a80',.5,'זעיר ומהיר']]]];
function animal(type,color){const g=new THREE.Group(),b=(r,x,y,z,sx=1,sy=1,sz=1,c=color)=>{const m=ball(g,r,c,x,y,z);m.scale.set(sx,sy,sz);return m;},
 cone=(r,h,x,y,z,rz=0,rx=0,c=color)=>{const m=cyl(g,0,r,h,c,x,y,z);m.rotation.z=rz;m.rotation.x=rx;return m;},
 eyes=(x,y,z,r=.11)=>[-z,z].forEach(q=>{mesh(g,new THREE.SphereGeometry(r,8,8),glow('#ffffff'),x,y,q);mesh(g,new THREE.SphereGeometry(r*.55,8,8),glow('#06121f'),x+r*.4,y,q*1.08);});
 if(['whale','orca','narwhal','shark','hammer','sword','dolphin','fish','seal','walrus','lion','angler'].includes(type)){
  const long=['shark','hammer','sword','dolphin'].includes(type);b(1,0,0,0,long?2:1.8,type==='fish'||type==='angler'?1.1:.8,type==='fish'?.45:.8);
  cone(.6,1.2,-2.1,0,0,-Math.PI/2);[-1,1].forEach(q=>b(.5,-2.6,0,q*.35,.7,.18,1));eyes(1.3,.2,type==='fish'?.36:.6);
  [-1,1].forEach(q=>b(.45,.3,-.5,q*.8,.8,.15,1.2));if(long||type==='orca')cone(.35,.9,-.1,.95,0,.4);
  if(type==='orca'){b(.82,.35,-.3,0,1.6,.6,.99,'#ffffff');b(.2,1.1,.4,.68,1.5,.8,.4,'#ffffff');b(.2,1.1,.4,-.68,1.5,.8,.4,'#ffffff');}
  if(type==='narwhal')cone(.09,1.8,2.6,.1,0,-Math.PI/2,0,'#fff3d8');if(type==='sword')cone(.12,1.8,2.7,0,0,-Math.PI/2);
  if(type==='hammer')b(.35,1.9,0,0,.7,.5,3.4);if(type==='walrus')[-.25,.25].forEach(q=>cone(.09,.9,1.6,-.7,q,Math.PI,0,'#fff6e0'));
  if(type==='fish'){b(.5,-.2,0,0,.3,2.15,.95,'#ffffff');cone(.5,.8,0,1.2,0);}
  if(type==='lion')for(let i=-3;i<=3;i++){cone(.08,1.3,i*.35,1.1,0,i*-.25,0,'#fff0e0');}
  if(type==='angler'){cyl(g,.04,.04,1.1,color,1.4,1.3,0);mesh(g,new THREE.SphereGeometry(.22,10,8),glow('#fff6a0'),1.5,1.9,0);for(let i=-2;i<=2;i++)cone(.07,.3,1.7,-.3,i*.2,Math.PI,0,'#ffffff');}}
 else if(type==='ray'){b(1,0,0,0,1.3,.2,2);cone(.12,2.4,-2,0,0,Math.PI/2);eyes(1.1,.2,.35);}
 else if(type==='puffer'){b(1,0,0,0);for(let i=0;i<26;i++){const y=1-i/13,r=Math.sqrt(1-y*y),a=i*2.4;b(.12,Math.cos(a)*r,y,Math.sin(a)*r,1,1,1,'#8a6a20');}eyes(.85,.3,.4,.18);cone(.4,.7,-1.2,0,0,-Math.PI/2);}
 else if(type==='horse'){[[0,0],[.15,.45],[.1,.9],[.25,1.3],[-.15,-.45],[-.1,-.85],[.15,-1]].forEach(([x,y],i)=>b(.38-i*.03,x,y,0));b(.3,.6,1.35,0,1.6,.6,.7);eyes(.5,1.5,.24,.08);cone(.25,.5,-.45,.4,0,Math.PI/2);}
 else if(type==='turtle'){b(1,0,0,0,1.3,.55,1.1);b(.9,0,-.15,0,1.3,.35,1.1,'#d8c878');b(.45,1.6,.1,0);eyes(1.85,.25,.3,.09);[[.8,1],[.8,-1],[-.9,.9],[-.9,-.9]].forEach(([x,z])=>b(.4,x,-.15,z*1.1,1.2,.2,.8,'#7fae5a'));}
 else if(type==='octo'||type==='squid'){b(.9,0,.5,0,1,type==='squid'?1.7:1.1,1);eyes(.6,.4,.5,.2);for(let i=0;i<8;i++){const a=i*Math.PI/4;for(let k=0;k<5;k++)b(.24-k*.035,Math.cos(a)*(.5+k*.28),-.4-k*.22,Math.sin(a)*(.5+k*.28));}}
 else if(type==='jelly'){const d=mesh(g,new THREE.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({color:col(color),transparent:true,opacity:.75}),0,0,0);for(let k=-3;k<=3;k++)cyl(g,.04,.02,1.7,color,k*.25,-.85,0);}
 else if(type==='crab'){b(1,0,0,0,1.3,.55,.9);eyes(.3,.8,.3,.16);[-1,1].forEach(q=>{b(.45,q*1.5,.5,.3,1,.8,.7);for(let i=0;i<3;i++){const l=cyl(g,.08,.05,1,color,q*1.3,-.35,-.4+i*.35);l.rotation.z=q*1;}});g.rotation.y=0;}
 else if(type==='star'){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;const m=cyl(g,0,.42,1.5,color,Math.sin(a)*.7,Math.cos(a)*.7,0);m.rotation.z=-a;m.scale.z=.45;}b(.45,0,0,0,1,1,.5);eyes(0,.1,.18,.1);}
 else if(type==='urchin'){b(.7,0,0,0);for(let i=0;i<40;i++){const y=1-i/20,r=Math.sqrt(1-y*y),a=i*2.4,v=new THREE.Vector3(Math.cos(a)*r,y,Math.sin(a)*r),m=cyl(g,0,.07,.8,color,v.x,v.y,v.z);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());}}
 else if(type==='penguin'){b(.7,0,0,0,1,1.4,1);b(.55,.2,-.1,0,1,1.35,1,'#ffffff');b(.5,.1,1.2,0);eyes(.45,1.3,.25,.09);cone(.15,.5,.75,1.15,0,-Math.PI/2,0,'#ffb020');[-1,1].forEach(q=>b(.4,0,0,q*.75,.5,1.3,.2));}
 else if(type==='bear'){b(1,0,0,0,1.6,.9,.9);b(.6,1.7,.6,0);b(.3,2.2,.45,0);eyes(2.1,.75,.3,.08);[-.35,.35].forEach(q=>b(.18,1.55,1.15,q));[[.8,.5],[.8,-.5],[-.9,.5],[-.9,-.5]].forEach(([x,z])=>b(.33,x,-.8,z,1,1.5,1));b(.14,2.5,.45,0,1,1,1,'#222222');}
 else if(type==='eel'){for(let i=0;i<14;i++)b(.4-i*.018,-i*.33+1.5,Math.sin(i*.8)*.35,0);eyes(1.75,.15,.3,.08);}
 return g;}
/* ---------- airport and abroad ---------- */
const DEST={paris:['פריז','🗼'],newyork:['ניו יורק','🗽'],tokyo:['טוקיו','🌸'],london:['לונדון','🎡'],dubai:['דובאי','🏜️']};
let flyTimer;
function flights(){const p=panel('✈️ לאן טסים?');const r=el('div',null,p,'row');Object.entries(DEST).forEach(([k,[n,e]])=>btn(r,e+' '+n,()=>{goto('flight','airport');toast('ממריאים ל'+n+'!');clearTimeout(flyTimer);flyTimer=setTimeout(()=>{if(place==='flight'){goto(k,'flight');toast('נחתנו ב'+n+'!');}},6000);}));}
function plane(){const g=new THREE.Group();const f=cyl(g,1,1,8,'#ffffff',0,0,0);f.rotation.z=Math.PI/2;ball(g,1,'#ffffff',4,0,0);const t=cyl(g,.2,1,2.5,'#ffffff',-5.2,0,0);t.rotation.z=Math.PI/2;
 box(g,2,.2,12,'#ff5fae',0,-.2,0);box(g,1,2.4,.2,'#ff5fae',-5.6,1.4,0);box(g,1,.15,4,'#ff5fae',-5.6,.2,0);for(let i=-3;i<=3;i++)[-1,1].forEach(q=>mesh(g,new THREE.SphereGeometry(.22,8,8),glow('#8fd8ff'),i,.3,q*.95));return g;}
function abroad(ground,label){sky();scene.fog=new THREE.Fog(col('#d9788a'),70,190);box(scene,90,.4,60,tex('tile',ground,24,16),0,-.2,0);bounds=[-30,30,-12,22];
 sign(scene,label,0,6,-12,'#c2417f',8);box(scene,3,.1,2,'#ffd45e',0,.05,19);spot(0,19,2.6,'✈️ טיסה הביתה',()=>goto('city','airport'),true);autos.push({x:0,z:19,f:()=>goto('city','airport')});}
const houses=(colors)=>{for(let i=0;i<10;i++){const x=-36+i*8,h=5+(i*7)%5;if(Math.abs(x)<9)continue;box(scene,6,h,5,colors[i%colors.length],x,h/2,-18);for(let y=2;y<h-1;y+=2.2)[-1.5,1.5].forEach(d=>mesh(scene,new THREE.PlaneGeometry(1,1.3),glow('#ffe3a0'),x+d,y,-15.45));}};
const DP2={
 paris(){abroad('#c9bfae','פריז');houses(['#e9dcc4','#ddcbb0']);const c='#7a6048';for(let i=0;i<14;i++){const w=10*Math.pow(1-i/15,1.7);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>box(scene,.6,1.9,.6,c,a*w/2,1+i*1.7,-24+b*w/2));if(i===4||i===9)box(scene,w+1.4,.4,w+1.4,c,0,1.8+i*1.7,-24);}cyl(scene,.05,.2,4,c,0,27,-24);[-14,14].forEach(x=>{box(scene,3,1,1.6,'#c8102e',x,.6,4);umbrella(x,7,'#c8102e');});},
 newyork(){abroad('#8a8a92','ניו יורק');for(let i=0;i<12;i++){const x=-38+i*7,h=12+(i*13)%18;box(scene,5,h,5,['#8796a8','#5a6b82','#b0a898'][i%3],x,h/2,-22);for(let y=2;y<h-1;y+=2.4)[-1.4,0,1.4].forEach(d=>mesh(scene,new THREE.PlaneGeometry(.8,1.2),glow((i+y+d)%3>1?'#ffe3a0':'#9fd4ff'),x+d,y,-19.45));}
  const g='#6fbfa8';box(scene,4,4,4,'#c9b59a',14,2,-6);cyl(scene,.8,1.6,5,g,14,6.5,-6);ball(scene,.8,g,14,9.8,-6);for(let i=-3;i<=3;i++){const c=cyl(scene,0,.18,1,g,14+i*.28,10.7-Math.abs(i)*.1,-6);c.rotation.z=-i*.3;}const a=cyl(scene,.2,.2,3,g,15.3,10,-6);a.rotation.z=-.35;mesh(scene,new THREE.SphereGeometry(.45,10,8),glow('#ffd45e'),15.9,11.8,-6);[-10,8].forEach(x=>{const t=carMesh('red');t.position.set(x,0,8);t.rotation.y=Math.PI/2;scene.add(t);});},
 tokyo(){abroad('#b8aeb0','טוקיו');houses(['#f0e0d8','#d8e0ea']);const red='#d8402e';[-4,4].forEach(x=>cyl(scene,.45,.5,8,red,x,4,-6));box(scene,12,.7,1,red,0,8.2,-6);box(scene,10,.5,.8,red,0,6.6,-6);
  [-22,-15,-9,9,15,22].forEach((x,i)=>{const z=i%2?6:-4;cyl(scene,.25,.4,3,'#6b4428',x,1.5,z);[[0,3.8,0],[1.2,3.2,.4],[-1.2,3.3,-.3]].forEach(a=>ball(scene,1.3,'#ffb0d0',x+a[0],a[1],z+a[2]));});for(let i=0;i<4;i++){box(scene,7-i*1.3,.4,7-i*1.3,'#3a4a5a',22,3+i*3,-14);box(scene,4.5-i*.8,2.6,4.5-i*.8,'#c25b4a',22,1.4+i*3,-14);}},
 london(){abroad('#9a948c','לונדון');houses(['#b0603c','#c9a06a']);box(scene,4,20,4,'#c9a86a',-12,10,-18);mesh(scene,new THREE.CircleGeometry(1.4,24),glow('#fffbe8'),-12,17,-15.9);box(scene,.15,1,.05,'#222222',-12,17.4,-15.8);box(scene,.8,.15,.05,'#222222',-11.7,17,-15.8);cyl(scene,0,3,5,'#3d5a4a',-12,22.5,-18);
  const w=new THREE.Group();w.position.set(16,10,-18);scene.add(w);mesh(w,new THREE.TorusGeometry(8,.25,8,48),'#e8e8f0',0,0,0);for(let i=0;i<12;i++){const a=i*Math.PI/6;const sp=box(w,.12,8,.12,'#e8e8f0',Math.sin(a)*4,Math.cos(a)*4,0);sp.rotation.z=-a;ball(w,.7,i%2?'#ff5fae':'#5ee0c8',Math.sin(a)*8,Math.cos(a)*8,0);}anims.push(t=>w.rotation.z=t*.15);
  box(scene,6,3.6,2.4,'#c8102e',9,2.3,6);[1.6,3.2].forEach(y=>mesh(scene,new THREE.PlaneGeometry(5,.9),glow('#bfe6ff'),9,y,7.22));[-2,2].forEach(x=>{const k=cyl(scene,.6,.6,2.7,'#141414',9+x,.6,6);k.rotation.x=Math.PI/2;});},
 dubai(){abroad('#d9bd85','דובאי');let y=0;[[5,9],[4,8],[3,8],[2,7],[1.2,6],[.5,5]].forEach(([r,h])=>{cyl(scene,r*.8,r,h,gloss('#a8c4d8'),0,y+h/2,-28);y+=h;});[-30,-21,-13,13,21,30].forEach((x,i)=>{const h=10+(i*7)%9;cyl(scene,2,2.4,h,gloss(['#c9a45c','#7fa8c8','#b8b8c8'][i%3]),x,h/2,-20);});[[-18,4],[-10,-6],[12,-5],[20,6]].forEach(([x,z])=>palm(x,z));water(14,9,10,6);}
};
Object.assign(P,DP2,{
 flight(){sky();bounds=[0,0,0,0];const pl=plane();scene.add(pl);const clouds=[];for(let i=0;i<34;i++){const c=ball(scene,1.5+Math.random()*2,'#ffffff',0,0,0);c.scale.y=.5;clouds.push([c,Math.random()*120,-6-Math.random()*8,-35+Math.random()*50]);}
  anims.push(t=>{pl.position.set(0,3+Math.sin(t*2)*.3,0);pl.rotation.x=Math.sin(t*1.3)*.08;clouds.forEach(([c,o,y,z])=>c.position.set(60-((t*22+o)%120),y,z));});},
 airport(){scene.background=col('#cfe8ff');room(34,22,tex('tile','#dfe4ea',10,7),'#b8c8dc');[-10,10].forEach(x=>lamp(x,5,0,'#fff4e0',.55,20));
  const pl=plane();pl.scale.setScalar(.8);pl.position.set(-8,1.6,-6);scene.add(pl);solids.push([-13,-3,-10,-2]);
  box(scene,8,1.2,1.4,'#7b4dd6',8,.6,-6);solids.push([3.8,12.2,-7,-5]);sign(scene,'כרטיסי טיסה',8,4.6,-9,'#7b4dd6',7);sign(scene,'שדה התעופה',-5,5.6,-10,'#1786ad',8);
  Object.values(DEST).forEach(([n],i)=>sign(scene,n,-13+i*6.5,3,-10.6,'#333a5c',4));
  [-11,-7,7,11].forEach(x=>{box(scene,3,.5,1,'#ff5fae',x,.45,4);box(scene,3,1,.25,'#e2408f',x,1,4.5);solids.push([x-1.7,x+1.7,3.3,4.8]);});['#e8413c','#3d8bff','#ffd45e'].forEach((c,i)=>box(scene,.8,1.1,.4,c,13+i*.1,.6,-1+i*1.2));
  spot(8,-3.5,3.4,'✈️ לבחור לאן לטוס',flights);door(0,9.5);},
 aqua(){scene.background=col('#06466b');scene.fog=new THREE.Fog(col('#06466b'),24,80);box(scene,160,.2,16,'#2a6f8f',0,-.1,2);bounds=[-72,72,-3.5,8.5];
  for(let i=-76;i<=76;i+=8)cyl(scene,.14,.14,9,'#ffd45e',i,4.5,-5);box(scene,160,.3,.3,'#ffd45e',0,1.2,-5);box(scene,160,.3,.3,'#ffd45e',0,9,-5);
  SEA.forEach(([station,list],si)=>{const x=-60+si*24;sign(scene,'תחנה '+(si+1)+': '+station,x,7.8,-4.6,'#1596a8',8);
   list.forEach(([n,type,c,sz],i)=>{const a=animal(type,c),bx=x+(i%3-1)*7.5,by=i<3?5.4:1.8,bz=i<3?-13:-9,o=si*2+i*1.7;a.scale.setScalar(sz);scene.add(a);
    const floorer=['crab','star','urchin'].includes(type);anims.push(t=>{a.position.set(bx+(floorer?0:Math.sin(t*.35+o)*2),floorer?1+Math.abs(Math.sin(t+o))*.2:by+Math.sin(t*.9+o)*.4,bz);a.rotation.y=floorer||['turtle','ray','octo','squid','penguin'].includes(type)?-.5:(Math.cos(t*.35+o)>0?0:Math.PI);});
    sign(scene,n,bx,by+(floorer?1.4:-1.7),bz+2.2,'#0b5f7a',3);});
   box(scene,3,.1,2,'#5ee0c8',x,.06,1);spot(x,0,6,'מה רואים בתחנה?',()=>{const p=panel('תחנה '+(si+1)+': '+station);list.forEach(a=>el('p',a[0]+': '+a[4],p));});});
  for(let i=-76;i<=76;i+=3){cyl(scene,0,.5,1.5+Math.abs(Math.sin(i))*2,['#ff6f91','#48b85c','#b05cff'][Math.abs(i)%3],i,1,-18);}
  for(let i=0;i<60;i++){const f=animal('fish',['#ffb057','#ff5fae','#ffd45e','#5ee0c8'][i%4]);f.scale.setScalar(.22);scene.add(f);const sp=1+Math.random()*3,y=1+Math.random()*9,z=-16-Math.random()*6,o=Math.random()*160,d=i%2?1:-1;f.rotation.y=d>0?0:Math.PI;anims.push(t=>f.position.set(d*(((t*sp+o)%160)-80),y+Math.sin(t*2+o)*.4,z));}
  door(0,7);}
});
const cityBase=P.city;P.city=()=>{cityBase();BUILD.airport(40,13);};
/* ---------- phone: social network and chat with game characters ---------- */
const BAD=['מטומטם','מטומטמת','טיפש','טיפשה','אידיוט','אידיוטית','מפגר','מפגרת','דביל','דבילית','סתום','סתומה','שתוק','שתקי','חרא','זבל','מכוער','מכוערת','שונא','שונאת','זין','זונה','בן זונה','שרמוטה','מניאק','כוס אמ','כוסאמ','לך תמות','תמות','תמותי','מסריח','מסריחה','לוזר','fuck','shit','bitch','stupid','idiot','hate','ugly','dumb','loser'];
const norm=t=>t.toLowerCase().replace(/[\u0591-\u05C7]/g,'').replace(/[^a-z\u05d0-\u05ea ]/g,'').replace(/(.)\1+/g,'$1').replace(/\s+/g,' ').trim();
function bad(text){let n=norm(text);n=n.replace(/(^| )((?:[^ ] )+[^ ])(?= |$)/g,(m,a,b)=>a+b.replace(/ /g,''));const words=n.split(' ');
 return BAD.map(norm).some(w=>w.includes(' ')?(' '+n+' ').includes(' '+w):words.some(x=>x===w||(w!=='זין'&&(x.replace(/^[והשל]/,'')===w||x===w+'ים'))));}
const NPC=[['נועה','#3a2418','long','#ff5fae'],['מאיה','#ffd45e','tails','#8a6bff'],['איתי','#222233','short','#3fbf5f'],['יובל','#8a3b1c','spiky','#ff6b4d']].map(([name,hair,style,shirt],i)=>({name,i,skin:{body:'#ffd9bd',hair,style,eyes:'#4a2b1a',shirt,pants:'#333366',acc:i<2?'bow':'none'},followers:120+i*87,likes:30+i*11}));
function shoot(sc,c){R.render(sc,c);const out=document.createElement('canvas');out.width=out.height=220;const d=R.domElement,m=Math.min(d.width,d.height);out.getContext('2d').drawImage(d,(d.width-m)/2,(d.height-m)/2,m,m,0,0,220,220);return out.toDataURL('image/jpeg',.7);}
function myShot(pose){const c=new THREE.PerspectiveCamera(42,cam.aspect,.1,400),ry=me.rotation.y,p=me.position;c.position.set(p.x+Math.sin(ry)*4.6,p.y+2.8,p.z+Math.cos(ry)*4.6);c.lookAt(p.x,p.y+2,p.z);
 const vis=avatar.visible,mv=me.visible,cv0=car&&car.visible,a=avatar.userData.arms;avatar.visible=me.visible=true;if(car)car.visible=false;a[0].rotation.z=-.1-pose;a[1].rotation.z=.1+pose;walls.forEach(w=>w.m.visible=(c.position.x-w.x)*w.nx+(c.position.z-w.z)*w.nz<0);
 const url=shoot(scene,c);a[0].rotation.z=-.1;a[1].rotation.z=.1;avatar.visible=vis;me.visible=mv;if(car)car.visible=cv0;return url;}
function npcShot(n){const sc=new THREE.Scene();sc.background=col(['#ffd6ea','#d6e8ff','#e2f7d6','#fff0c2'][n.i]);sc.add(new THREE.HemisphereLight('#ffffff','#776688',1));const v=person(n.skin);v.userData.arms[1].rotation.z=1.9;sc.add(v);const c=new THREE.PerspectiveCamera(42,cam.aspect,.1,50);c.position.set(0,2.6,3.8);c.lookAt(0,2.2,0);return shoot(sc,c);}
const soc=()=>S.soc||(S.soc={posts:[],followers:0,follow:{},liked:{},comments:{},chat:{}});
function pic(p,frames){const i=el('img',null,p,'pic');i.alt='פוסט';i.src=frames[0];if(frames.length>1){let k=0;const id=setInterval(()=>{if(!i.isConnected){clearInterval(id);return;}i.src=frames[++k%frames.length];},180);}return i;}
function textRow(p,hint,quick,fn){const r=el('div',null,p,'row');const i=el('input',null,r);i.type='text';i.placeholder=hint;i.maxLength=80;const go=v=>{v=v.trim();if(!v)return;if(bad(v)){toast('אסור לומר מילים לא יפות!! 🚫');return;}i.blur();fn(v);};btn(r,'שליחה',()=>go(i.value),'go');i.onkeydown=e=>{if(e.key==='Enter')go(i.value);};const q=el('div',null,p,'row');q.style.marginTop='6px';quick.forEach(t=>btn(q,t,()=>go(t)));}
function tabs(p){const r=el('div',null,p,'row');[['הפרופיל שלי',phone],['פיד',feed],['צ\'ט',chats]].forEach(([t,f])=>btn(r,t,f));}
function phone(){const d=soc(),p=panel('📱 הפרופיל שלי');tabs(p);el('h3','עוקבים: '+d.followers+'   לייקים: '+d.posts.reduce((a,x)=>a+x.likes,0)+'   פוסטים: '+d.posts.length,p);
 const r=el('div',null,p,'row');btn(r,'📷 להעלות תמונה',()=>upload(false),'go');btn(r,'🎥 להעלות סרטון',()=>upload(true),'go');
 const g=el('div',null,p,'row');d.posts.forEach((x,i)=>{const c=el('div',null,g,'card');pic(c,x.f);el('div','❤ '+x.likes+'  💬 '+x.com.length,c);x.com.slice(-2).forEach(t=>el('small',t,c));btn(c,'מחיקה',()=>{d.posts.splice(i,1);save();phone();});});}
function upload(video){mission('post');const d=soc(),f=video?[0,.7,1.5,2.3,1.5,.7].map(myShot):[myShot(1.4)],post={f,likes:0,com:[]};d.posts.unshift(post);d.posts.length=Math.min(d.posts.length,8);save();phone();toast(video?'הסרטון עלה!':'התמונה עלתה!');
 [2500,6000,11000,18000].forEach((ms,k)=>setTimeout(()=>{if(!d.posts.includes(post))return;post.likes+=3+(Math.random()*9|0);d.followers+=1+(Math.random()*3|0);if(k<3){const n=NPC[Math.random()*4|0];post.com.push(n.name+': '+['איזה יופי!','מהמם 😍','אהבתי!','את/ה הכי!','וואו!'][Math.random()*5|0]);}save();toast('❤ קיבלת לייקים ועוקבים!');},ms));}
function feed(){const d=soc(),p=panel('📱 הפיד');tabs(p);const g=el('div',null,p,'row');g.style.alignItems='flex-start';NPC.forEach(n=>{const c=el('div',null,g,'card');el('b',n.name,c);pic(c,[n.shot||(n.shot=npcShot(n))]);el('small','עוקבים: '+(n.followers+(d.follow[n.name]?1:0)),c);
 btn(c,'❤ '+(n.likes+(d.liked[n.name]?1:0)),()=>{d.liked[n.name]=!d.liked[n.name];save();feed();},d.liked[n.name]?'on':'');btn(c,d.follow[n.name]?'עוקב ✓':'לעקוב',()=>{d.follow[n.name]=!d.follow[n.name];save();feed();});
 (d.comments[n.name]||[]).slice(-2).forEach(t=>el('small','אני: '+t,c));btn(c,'💬 להגיב',()=>{const q=panel('תגובה ל'+n.name);textRow(q,'כתבו תגובה',['איזה יופי!','מהמם!','אהבתי'],t=>{(d.comments[n.name]=d.comments[n.name]||[]).push(t);save();feed();});});});}
function chats(){const p=panel('💬 צ\'ט עם חברים מהמשחק');tabs(p);el('p','בצ\'ט אסור לומר מילים לא יפות!',p);const r=el('div',null,p,'row');NPC.forEach(n=>btn(r,n.name,()=>chat(n),'go'));}
function reply(t){if(/שלום|היי|הי\b/.test(t))return 'היי! כיף שכתבת 😊';if(/מה (נשמע|קורה|שלומך)/.test(t))return 'מצוין! ומה איתך?';if(/ים|חוף/.test(t))return 'אני מת על החוף! נפגש שם?';if(/קולנוע|סרט/.test(t))return 'יש היום סרט בקולנוע הוורוד?';if(/סקוויש/.test(t))return 'כמה סקווישים כבר אספת?';if(t.includes('?'))return 'שאלה טובה! מה דעתך?';return ['איזה כיף!','ספרו לי עוד','מגניב!','רוצה ללכת לג\'ימבורי?'][Math.random()*4|0];}
function chat(n){const d=soc(),h=d.chat[n.name]||(d.chat[n.name]=[]),p=panel('💬 '+n.name);tabs(p);h.slice(-8).forEach(([who,t])=>el('div',who+': '+t,p,'msg'));
 textRow(p,'כתבו הודעה',['היי!','מה נשמע?','בא/ה לחוף?'],t=>{h.push(['אני',t]);h.splice(0,h.length-20);save();chat(n);setTimeout(()=>{h.push([n.name,reply(t)]);save();if(!$('panel').hidden&&$('panel').querySelector('h2').textContent==='💬 '+n.name)chat(n);},900);});p.scrollTop=p.scrollHeight;}

/* ---------- amusement park, palace water park, cruise ships ---------- */
let hub='city',shipNo=0;
const SHIPS=[['ספינת הפנינה','#ff5fae'],['ספינת הקשת','#8a6bff'],['ספינת הדולפין','#2fb8c8']];
const SHIPD={};
function ridePt(pts,dur,label,x,z){const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));box(scene,3,.14,2,'#ffd45e',x,.06,z);spot(x,z,3,label,()=>{ride={curve,t:0,dur};curKey=null;});return curve;}
const RB=['#e8413c','#ff9d3d','#ffd45e','#3fbf5f','#3d8bff','#8a6bff','#ff5fae'];
function tower(x,z,h,c,roof){cyl(scene,2.2,2.5,h,c,x,h/2,z);cyl(scene,0,3,4,roof,x,h+2,z);ball(scene,.4,gloss('#ffd45e'),x,h+4.2,z);for(let y=3;y<h-1;y+=3)mesh(scene,new THREE.PlaneGeometry(.9,1.4),glow('#ffe3a0'),x,y,z+2.45);solids.push([x-2.6,x+2.6,z-2.6,z+2.6]);}
Object.assign(P,{
 luna(){sky();box(scene,100,.4,64,tex('tile','#e0c4d8',26,16),0,-.2,0);bounds=[-46,46,-26,28];
  /* ferris wheel */ const R0=11,cx=-26,cz=-16,cy=R0+1.2;const w=new THREE.Group();w.position.set(cx,cy,cz-1);scene.add(w);mesh(w,new THREE.TorusGeometry(R0,.3,8,64),'#ff5fae',0,0,0);
  for(let i=0;i<14;i++){const a=i*Math.PI/7;const sp=box(w,.16,R0,.16,'#f4f4f8',Math.sin(a)*R0/2,Math.cos(a)*R0/2,0);sp.rotation.z=-a;box(w,1.5,1.2,1.4,RB[i%7],Math.sin(a)*R0,Math.cos(a)*R0,0);}
  anims.push(t=>w.rotation.z=t*.2);[-4,4].forEach(d=>{const l=box(scene,.6,cy+1,.6,'#8a6bff',cx+d/2,cy/2,cz-2);l.rotation.z=d*.05;});
  const fp=[];for(let i=0;i<=24;i++){const a=i*Math.PI/12;fp.push([cx+Math.sin(a)*R0,cy-Math.cos(a)*R0-.6,cz]);}fp.push([cx,0,cz+3]);ridePt(fp,20,'🎡 לעלות לגלגל הענק',cx,cz+4);
  /* roller coaster */ const rc=[[6,.6,-6],[14,3,-8],[22,11,-14],[32,13,-20],[40,5,-14],[34,2,-6],[40,8,2],[30,10,-4],[20,3,-18],[10,7,-22],[2,4,-14],[6,.6,-6]];
  const cur=ridePt(rc,16,'🎢 לעלות לרכבת ההרים',6,-4);mesh(scene,new THREE.TubeGeometry(cur,200,.3,8,false),gloss('#e8413c'),0,0,0);
  for(let i=1;i<24;i++){const p=cur.getPointAt(i/24);if(p.y>1.5)cyl(scene,.15,.2,p.y,'#f4f4f8',p.x,p.y/2,p.z);}
  /* carousel */ const ox=-22,oz=10;cyl(scene,6,6.3,.4,'#ffd45e',ox,.2,oz);cyl(scene,.5,.5,6,gloss('#e0b84a'),ox,3,oz);cyl(scene,0,7,2.6,'#ff5fae',ox,7.2,oz);
  const car=new THREE.Group();car.position.set(ox,0,oz);scene.add(car);for(let i=0;i<8;i++){const a=i*Math.PI/4,g=new THREE.Group();g.position.set(Math.sin(a)*4.4,1.4,Math.cos(a)*4.4);g.rotation.y=a+Math.PI/2;car.add(g);cyl(g,.06,.06,4.4,gloss('#e0b84a'),0,1.6,0);ball(g,.6,RB[i%7],0,0,0).scale.set(.7,.75,1.4);ball(g,.35,RB[i%7],0,.55,.75);
    anims.push(t=>g.position.y=1.4+Math.sin(t*2+i)*.35);}
  anims.push(t=>car.rotation.y=t*.5);const cp=[];for(let i=0;i<=32;i++){const a=i*Math.PI/8;cp.push([ox+Math.sin(a)*4.4,1.2+Math.sin(a*3)*.35,oz+Math.cos(a)*4.4]);}cp.push([ox,0,oz+8.5]);ridePt(cp,14,'🎠 לעלות לקרוסלה',ox,oz+8.5);solids.push([ox-5,ox+5,oz-5,oz+5]);
  /* drop tower */ cyl(scene,.7,.9,22,'#8a6bff',20,11,12);ball(scene,1.4,'#ffd45e',20,22.5,12);const ring=mesh(scene,new THREE.TorusGeometry(1.5,.5,10,28),'#ff9d3d',20,2,12);ring.rotation.x=Math.PI/2;anims.push(t=>{const u=(t%6)/6;ring.position.y=u<.7?2+u/.7*18:20-Math.pow((u-.7)/.3,2)*18;});
  ridePt([[20,0,14],[20,10,14],[20,21,14],[20,21.2,14.1],[20,8,14],[20,0,15]],7,'🗼 לעלות למגדל הנפילה',20,15.5);solids.push([19,21,11,13]);
  /* swings and stalls */ cyl(scene,.4,.5,9,'#2fb8c8',38,4.5,14);const sw=new THREE.Group();sw.position.set(38,9,14);scene.add(sw);cyl(sw,4,4,.5,'#ff5fae',0,0,0);for(let i=0;i<10;i++){const a=i*Math.PI/5;const g=new THREE.Group();g.position.set(Math.sin(a)*3.8,0,Math.cos(a)*3.8);sw.add(g);cyl(g,.04,.04,5,'#dddddd',0,-2.5,0);box(g,.9,.2,.9,RB[i%7],0,-5,0);}anims.push(t=>sw.rotation.y=t*1.2);solids.push([36,40,12,16]);
  [[-6,8,'צמר גפן','#ff8fd0'],[6,8,'פופקורן','#e8413c']].forEach(([x,z,n,c])=>{box(scene,4,1.3,2,c,x,.65,z);cyl(scene,0,3,1.6,c,x,4,z);cyl(scene,.1,.1,2.4,'#ffffff',x,2.4,z);sign(scene,n,x,5.6,z,c,4);solids.push([x-2.2,x+2.2,z-1.2,z+1.2]);spot(x,z+2.6,2.6,'לקנות '+n,()=>{if(pay(1))toast('בתאבון!');});});
  for(let i=0;i<30;i++){const b=ball(scene,.5,RB[i%7],-44+i*3,7+(i%3),-27);anims.push(t=>b.position.y=7+(i%3)+Math.sin(t+i)*.5);}
  sign(scene,'לונה פארק אריאל',0,13,-24,'#c2417f',16);back(0,25,'חזרה','city');},
 palace(){sky();box(scene,88,.4,66,tex('tile','#f0d8e4',24,18),0,-.2,0);bounds=[-40,40,-27,30];
  /* palace walls */ const wall2=(x,z,w,d,c)=>{box(scene,w,9,d,c,x,4.5,z);solids.push([x-w/2-.3,x+w/2+.3,z-d/2-.3,z+d/2+.3]);const n=Math.floor(Math.max(w,d)/3);for(let i=0;i<n;i++){const u=(i+.5)/n-.5;box(scene,1.3,1.3,1.3,RB[i%7],x+(w>d?u*w:0),9.6,z+(d>w?u*d:0));}};
  wall2(0,-31,80,2,'#ffc4de');wall2(-42,-2,2,56,'#c9b8ff');wall2(42,-2,2,56,'#a8e4f0');
  [[-42,-31],[42,-31],[-42,27],[42,27]].forEach(([x,z],i)=>tower(x,z,15,['#ff8fc0','#8a6bff','#2fb8c8','#ff9d3d'][i],RB[(i*2)%7]));
  [-22,-8,8,22].forEach((x,i)=>tower(x,-30,i%3?21:17,['#ffd45e','#ff8fc0','#c9b8ff','#5ee0c8'][i],RB[(i+4)%7]));
  water(0,-6,30,16);water(-27,10,18,14);water(27,10,18,14);
  RB.forEach((c,i)=>{const x=-24+i*8,m=i%2?1:-1;slide([[x,12+(i%3)*2,-27],[x+m*3,9,-23],[x-m*3,6,-19],[x+m*2,3,-15],[x*.55,.6,-9]],c);});
  slide([[-38,13,-14],[-30,11,-8],[-38,8,-2],[-28,5,3],[-30,2,7],[-27,.6,10]],'#ff5fae','#ffffff');slide([[38,13,-14],[30,11,-8],[38,8,-2],[28,5,3],[30,2,7],[27,.6,10]],'#5ee0c8','#ffffff');
  /* fountain */ cyl(scene,3,3.4,.9,'#ffffff',0,.45,-6);cyl(scene,.5,.7,4,'#ff8fc0',0,2,-6);for(let i=0;i<40;i++){const d=ball(scene,.18,'#bfeaff',0,0,0);const a=i*.63,o=i/40;anims.push(t=>{const u=(t*.6+o)%1;d.position.set(Math.cos(a)*u*3,4+u*4-u*u*7,-6+Math.sin(a)*u*3);});}
  [[-14,14,'#e8413c'],[-6,18,'#ffd45e'],[6,18,'#3d8bff'],[14,14,'#8a6bff']].forEach(a=>umbrella(...a));
  [[-2,8,'#ff5fae'],[4,-2,'#ffd45e'],[-9,-9,'#3fbf5f'],[25,12,'#e8413c'],[-25,8,'#ff9d3d']].forEach(([x,z,c],i)=>{const f=mesh(scene,new THREE.TorusGeometry(1,.4,10,24),c,x,.35,z);f.rotation.x=Math.PI/2;anims.push(t=>f.position.set(x+Math.sin(t*.5+i)*1.5,.35+Math.sin(t*2+i)*.08,z));});
  sign(scene,'ארמון המים',0,15,-27,'#c2417f',14);back(0,28,'חזרה','city');},
 ship(){const[name,c]=SHIPS[shipNo];sky();scene.fog=new THREE.Fog(col('#d9788a'),70,190);const sea2=mesh(scene,new THREE.PlaneGeometry(400,400),std({color:'#2f6a96',roughness:.12,metalness:.7}),0,-4,0);sea2.rotation.x=-Math.PI/2;
  box(scene,164,.4,32,tex('wood','#b8875a',34,9),0,-.2,0);box(scene,164,3.4,32.4,c,0,-2.1,0);box(scene,164.2,.5,32.6,'#ffffff',0,-.9,0);const bow=cyl(scene,16,11,3.6,c,82,-2.1,0);bow.scale.x=.7;
  bounds=[-80,80,-12,14.5];for(let x=-81;x<=81;x+=3)cyl(scene,.07,.07,1.2,'#ffffff',x,.6,15.6);box(scene,164,.12,.12,gloss('#e0b84a'),0,1.2,15.6);
  [-24,0,24].forEach(x=>{cyl(scene,1.5,1.8,7,c,x,8.5,-15);cyl(scene,1.55,1.55,1,'#ffffff',x,11,-15);for(let i=0;i<5;i++){const p=ball(scene,.9,'#f4f4f8',x,13,-15);anims.push(t=>{const u=(t*.3+i/5)%1;p.position.set(x-u*7,12.5+u*4,-15);p.scale.setScalar(.5+u);});}});
  const list=[['cinema','קולנוע'],['mall','קניון'],['villa','הוילה שלי'],['school','בית ספר'],['gym','ג\'ימבורי'],['aqua','מצפה'],['hotel','מלון'],['luna','לונה פארק'],['palace','ארמון המים'],['cafe','בית קפה'],['salon','סלון יופי'],['fashion','אופנה'],['stage','במה'],['snow','שלג'],['games','משחקים'],['theater','תאטרון'],['safari','ספארי'],['sea','מצפה שמיים'],['garden','גינה'],['studio','ציור'],['kaurhome','כעורים']];
  list.forEach(([k,n],i)=>{const x=-74+i*7.4,rc=RB[i%7];box(scene,7,4.6,2.4,'#fbf4ee',x,2.3,-11.6);box(scene,7.4,.5,2.8,rc,x,4.8,-11.6);box(scene,2.4,2.8,.2,'#2a1640',x,1.4,-10.35);box(scene,2.8,.3,.4,rc,x,3,-10.3);sign(scene,n,x,6.2,-10.6,rc,6);
   solids.push([x-3.6,x+3.6,-13,-10.3]);const go=()=>goto(k,'ship');spot(x,-9.4,2.2,'כניסה: '+n,go,true);autos.push({x,z:-9.4,f:go});SHIPD[k]=[x,-9.4];});
  water(-22,4,13,7);water(22,4,13,7);[[-10,8,'#ff5fae'],[10,8,'#ffd45e'],[-33,9,'#3d8bff'],[33,9,'#3fbf5f']].forEach(a=>umbrella(...a));
  sign(scene,name,0,11,-14,c,14);
  const off=()=>{hub='city';goto('city','ship');};box(scene,3,.1,2,'#ffd45e',0,.06,13);spot(0,13,2.8,'לרדת לנמל',off,true);autos.push({x:0,z:13,f:off});}
});
function shipPanel(){const p=panel('🚢 נופש בספינה: בחרי ספינה');const r=el('div',null,p,'row');SHIPS.forEach(([n,c],i)=>{const b=btn(r,n,()=>{shipNo=i;hub='ship';goto('ship','port');toast('ברוכים הבאים ל'+n+'!');});b.style.background=c;b.style.color='#fff';});}
const cityBase2=P.city;P.city=()=>{cityBase2();
 const gate=(x,z,k,label,c1,c2)=>{[-3.4,3.4].forEach(d=>{cyl(scene,.9,1,7,c1,x+d,3.5,z);cyl(scene,0,1.4,2.2,c2,x+d,8.1,z);solids.push([x+d-1,x+d+1,z-1,z+1]);});box(scene,6,1,.8,c2,x,6.4,z);sign(scene,label,x,9.6,z,c2,9);const f=()=>goto(k,'city');box(scene,3,.1,1.6,'#e8b84a',x,.1,z+1.5);spot(x,z+1.5,2.6,'כניסה: '+label,f,true);autos.push({x,z:z+1.5,f});};
 gate(-68,-10,'luna','לונה פארק','#ffd45e','#c2417f');gate(68,-10,'palace','ארמון המים','#ff8fc0','#6b4fd0');
 const lw=new THREE.Group();lw.position.set(-68,12,-19);scene.add(lw);mesh(lw,new THREE.TorusGeometry(9,.3,8,48),'#ff5fae',0,0,0);for(let i=0;i<12;i++){const a=i*Math.PI/6;ball(lw,.9,RB[i%7],Math.sin(a)*9,Math.cos(a)*9,0);const sp=box(lw,.14,9,.14,'#ffffff',Math.sin(a)*4.5,Math.cos(a)*4.5,0);sp.rotation.z=-a;}anims.push(t=>lw.rotation.z=t*.2);
 [[-12,'#c9b8ff'],[0,'#ffc4de'],[12,'#a8e4f0']].forEach(([d,c],i)=>{const h=i===1?16:12;cyl(scene,2,2.3,h,c,68+d*.8,h/2,-19);cyl(scene,0,2.8,4,RB[i*2+1],68+d*.8,h+2,-19);});
 SHIPS.forEach(([n,c],i)=>{const x=56+i*13,z=39;box(scene,10,2,5,c,x,.6,z);box(scene,6,1.8,3.6,'#ffffff',x,2.5,z);cyl(scene,.6,.7,2,c,x,4.4,z);});
 box(scene,8,.14,6,tex('wood','#a8784a',3,2),68,.06,21);sign(scene,'נמל הנופש',68,6,24,'#1786ad',9);spot(68,21,3.6,'🚢 לעלות לספינה',shipPanel);};
/* ---------- missions, cafe, salon, fashion, stage, snow, mermaid, pet care ---------- */
const MIS=[['visit:beach','לבקר בחוף',2],['visit:cinema','לבקר בקולנוע',1],['visit:school','ללכת לבית הספר',2],['visit:snow','לבקר בממלכת השלג',2],['visit:luna','לבקר בלונה פארק',2],['squish','לקנות סקוויש',2],['feed','להאכיל את החיה',2],['cafe','להגיש הזמנות בבית הקפה',2],['fashion','להשתתף בתצוגת אופנה',2],['dance','לרקוד על הבמה',1],['post','להעלות פוסט בטלפון',1]];
function today(){const t=dayStr(new Date());if(!S.mis||S.mis.day!==t){const n=new Date().getDate();S.mis={day:t,ids:[0,4,7].map(o=>MIS[(n+o)%MIS.length][0]),done:[]};save();}return S.mis;}
function mission(k){const m=today();if(m.ids.includes(k)&&!m.done.includes(k)){m.done.push(k);const x=MIS.find(a=>a[0]===k);S.money+=x[2];save();hud();setTimeout(()=>toast('🎁 משימה הושלמה: '+x[1]+'! קיבלת '+moneyTxt(x[2])),700);}}
let missions=function(){const m=today(),p=panel('🎁 המשימות של היום');m.ids.forEach(id=>{const x=MIS.find(a=>a[0]===id),d=m.done.includes(id);el('p',(d?'✅ ':'⬜ ')+x[1]+' (פרס: '+moneyTxt(x[2])+')',p);});if(m.done.length===3)el('h3','סיימת את כל המשימות! מחר יהיו חדשות',p);}
function cafe(){const F=['שוקולד','וניל','תות'],T=['סוכריות','קצפת','דובדבן'],D=['שייק','קקאו','לימונדה'];let n=0;(function order(){const w=[F,T,D].map(a=>a[Math.random()*3|0]),got=[];
 (function step(){const i=got.length,p=panel('☕ בית הקפה שלי: לקוח '+(n+1)+' מתוך 3');el('h3','"אפשר עוגת '+w[0]+' עם '+w[1]+', ולשתות '+w[2]+'?"',p);el('p',['איזו עוגה?','מה לשים למעלה?','מה לשתות?'][i],p);const r=el('div',null,p,'row');
  [F,T,D][i].forEach(o=>btn(r,o,()=>{if(o!==w[i]){toast('הלקוח ביקש '+w[i]);return;}got.push(o);if(got.length<3)step();else if(++n<3){toast('טעים! הלקוח הבא');order();}else{S.money+=3;save();hud();close();toast('כל הכבוד! הרווחת 3 מונים');mission('cafe');}}));})();})();}
function salon(){const p=panel('💇 מספרה וסלון יופי');const set=(k,v)=>{S.skin[k]=v;save();dress();syncCar();salon();};
 el('h3','תסרוקת',p);let r=el('div',null,p,'row');[['long','ארוך גלי'],['short','קצר'],['tails','קוקיות'],['bun','פקעת'],['braids','צמות'],['spiky','קוצים']].forEach(([v,n])=>btn(r,n,()=>set('style',v),S.skin.style===v?'on':''));
 [['צבע שיער','hair',['#3b2116','#ffd45e','#ff5fae','#8a6bff','#2fbfd0','#e8413c','#222233']],['לק לציפורניים','nails',['#ff2f7d','#8a6bff','#2fd0b0','#ffd45e','#e8413c']],['שפתון','lip',['#e0245e','#ff5fae','#d9707a','#8a2b4a']]].forEach(([t,k,l])=>{el('h3',t,p);const r=el('div',null,p,'row');l.forEach(c=>{const b=btn(r,'',()=>set(k,c),'sw'+(S.skin[k]===c?' on':''));b.style.background=c;b.setAttribute('aria-label',t+' '+c);});});}
const THEMES=[['מסיבה ורודה',['#ff5fae'],['bow','pinkhat','crown']],['יום בחוף',['#5ee0c8','#ffd45e','#ffffff'],['none','bow']],['נסיכות ונסיכים',['#8a6bff','#ff5fae','#ffffff'],['crown']],['לילה מסתורי',['#333344','#8a6bff'],['ears','none']]];
let theme=THEMES[0];
function dressUp(fresh){if(fresh)theme=THEMES[Math.random()*4|0];const p=panel('👗 תצוגת אופנה. הנושא: '+theme[0]);
 [['חולצה','shirt',['#ff5fae','#5ee0c8','#ffd45e','#8a6bff','#ffffff','#333344']],['מכנסיים','pants',['#ff8fd0','#6f9fd8','#333344','#ffffff','#8a6bff']]].forEach(([t,k,l])=>{el('h3',t,p);const r=el('div',null,p,'row');l.forEach(c=>{const b=btn(r,'',()=>{S.skin[k]=c;save();dress();dressUp();},'sw'+(S.skin[k]===c?' on':''));b.style.background=c;b.setAttribute('aria-label',t+' '+c);});});
 el('h3','אביזר לתצוגה',p);const r=el('div',null,p,'row');[['none','בלי'],['bow','פפיון'],['ears','אוזניים'],['crown','כתר'],['pinkhat','כובע ורוד']].forEach(([v,n])=>btn(r,n,()=>{S.skin.acc=v;save();dress();dressUp();},S.skin.acc===v?'on':''));
 btn(p,'✨ לעלות על המסלול',()=>{close();me.position.set(0,0,-9);const c=new THREE.CatmullRomCurve3([[0,1.1,-9],[0,1.1,-3],[0,1.1,5],[1.2,1.1,7],[0,1.1,8],[0,1.1,1],[0,0,11]].map(a=>new THREE.Vector3(...a)));
  ride={curve:c,t:0,dur:9,walk:true,done:()=>{const sc=7+(theme[1].includes(S.skin.shirt)?2:0)+(theme[2].includes(S.skin.acc)?1:0);if(S.fashionDay!==dayStr(new Date())){S.fashionDay=dayStr(new Date());S.money+=2;save();hud();}toast('השופטים נתנו לך '+sc+' מתוך 10! 👏');mission('fashion');}};curKey=null;},'go');}
let dance=0,ac=null,notes=[];
function music(kind){stopMusic();try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();const tune={pop:[0,4,7,4,9,7,4,2,0,4,7,12,9,7,4,0],slow:[0,3,7,10,7,3,5,8,12,8,5,3,0,3,7,0],party:[0,0,7,7,9,9,7,5,5,4,4,2,2,0,7,12]}[kind],gap={pop:.28,slow:.5,party:.22}[kind];
 for(let i=0;i<64;i++){const o=ac.createOscillator(),g=ac.createGain(),at=ac.currentTime+i*gap;o.type=kind==='slow'?'sine':'triangle';o.frequency.value=262*Math.pow(2,tune[i%16]/12);g.gain.setValueAtTime(.12,at);g.gain.exponentialRampToValueAtTime(.001,at+gap*.95);o.connect(g);g.connect(ac.destination);o.start(at);o.stop(at+gap);notes.push(o);}dance=64*gap;}catch(e){dance=14;}curKey=null;mission('dance');}
function stopMusic(){notes.forEach(o=>{try{o.stop()}catch(e){}});notes=[];dance=0;curKey=null;if(avatar){const q=avatar.userData.arms;q[0].rotation.z=-.1;q[1].rotation.z=.1;}}
function stageMenu(){const p=panel('🎤 הבמה: איזה שיר?');const r=el('div',null,p,'row');[['pop','שיר קצבי'],['slow','שיר רגוע'],['party','שיר מסיבה']].forEach(([k,n])=>btn(r,'🎵 '+n,()=>{close();me.position.set(0,1,-6);me.rotation.y=0;music(k);},'go'));}
let mermaid=false,tail=null,swimY=3;
function setMermaid(v){mermaid=v;if(tail){avatar.remove(tail);tail=null;}avatar.userData.legs.forEach(l=>l.visible=!v);
 if(v){tail=new THREE.Group();const c=gloss('#2fd0b0');[[.3,.26,1.2,0],[.26,.21,.95,-.04],[.21,.15,.68,-.12],[.15,.09,.42,-.24]].forEach(([a,b,y,z])=>{cyl(tail,a,b,.32,c,0,y,z);ball(tail,b,c,0,y-.16,z);});[-1,1].forEach(q=>{const f=ball(tail,.3,'#8a6bff',q*.24,.14,-.4);f.scale.set(1,.3,.6);f.rotation.z=q*.5;});avatar.add(tail);swimY=3;}
 if(place==='aqua')bounds[2]=v?-15:-3.5;if(!v&&place==='aqua'&&me.position.z<-3.5)me.position.z=-2;curKey=null;}
function petCare(){const d=PETS[S.pet];if(!d)return;S.care=S.care||{};const c=S.care[S.pet]||(S.care[S.pet]={happy:50,wear:'none'});const p=panel('🐾 טיפול: '+d[0]);el('h3','שמחה: '+c.happy+' מתוך 100 '+(c.happy>79?'😻':'🙂'),p);let r=el('div',null,p,'row');
 [['🍖 להאכיל',15,'feed','ממממ, טעים!'],['🛁 לרחוץ',10,null,'נקי ומבריק!'],['🎾 לשחק',20,null,'איזה כיף!']].forEach(([n,v,m,msg])=>btn(r,n,()=>{c.happy=Math.min(100,c.happy+v);save();toast(msg);if(m)mission(m);if(pet)anims.push((()=>{let k=60;return ()=>{if(k-->0)pet.rotation.y+=.2;};})());petCare();}));
 el('h3','בגדים לחיה',p);r=el('div',null,p,'row');[['none','בלי',0],['bow','פפיון',1],['hat','כובע',2],['scarf','צעיף',2]].forEach(([k,n,cost])=>{const id='pw'+k,has=!cost||S.owned.includes(id);btn(r,has?n:n+', '+moneyTxt(cost),()=>{if(!has){if(!pay(cost))return;S.owned.push(id);}c.wear=k;save();setPet();petCare();},c.wear===k?'on':'');});}
const petBase=petMesh;petMesh=t=>{const g=petBase(t),w=((S.care||{})[t]||{}).wear;if(w==='bow')[-.12,.12].forEach(x=>ball(g,.11,'#ff2f7d',x+.15,1.14,.4).scale.set(1,.7,.5));if(w==='hat'){cyl(g,.25,.25,.05,'#8a6bff',0,1.14,.35);cyl(g,0,.16,.35,'#8a6bff',0,1.34,.35);}if(w==='scarf'){const r=mesh(g,new THREE.TorusGeometry(.25,.08,8,20),'#e8413c',0,.66,.34);r.rotation.x=1.3;}return g;};
const shopRoom=(floorC,wallC,title,sc)=>{scene.background=col('#f3e3f0');room(26,20,tex('tile',floorC,7,5),wallC);[-7,7].forEach(x=>lamp(x,4.8,0,'#ffe8d0',.6,18));sign(scene,title,0,5,-9.5,sc,9);door(0,8.5);};
Object.assign(P,{
 cafe(){shopRoom('#e8d0b8','#d99a9a','בית הקפה של אריאל','#a8466f');box(scene,10,1.2,1.4,'#8a5a48',0,.6,-5);box(scene,10.3,.15,1.7,gloss('#f4ede4'),0,1.28,-5);solids.push([-5.3,5.3,-6,-4.2]);['#6b4420','#fff1d0','#ff8fa8','#ffd45e','#c98d5b'].forEach((c,i)=>{cyl(scene,.55,.55,.45,c,-4+i*2,1.6,-5);ball(scene,.14,'#e8413c',-4+i*2,1.95,-5);});
  [-8,8].forEach(x=>[0,4].forEach(z=>{table(x,z,2,1.6,'#ffffff');chair(x,z+1.5,'#ff8fc0');}));spot(0,-2.8,3.4,'☕ להגיש הזמנות',cafe);},
 salon(){shopRoom('#f0d8e4','#c9a8e8','סלון היופי','#c2417f');[-7,-2.5,2.5,7].forEach(x=>{box(scene,2.4,2.8,.15,gloss('#e0b84a'),x,2.4,-9.7);mesh(scene,new THREE.PlaneGeometry(2,2.4),std({color:'#cfe8ff',roughness:.02,metalness:.9}),x,2.4,-9.6);chair(x,-7,'#ff5fae');cyl(scene,.3,.4,.6,'#dddddd',x,.3,-7);['#ff5fae','#8a6bff','#2fd0b0'].forEach((c,i)=>cyl(scene,.12,.15,.6,c,x-.6+i*.6,1.2,-9.3));});spot(0,-4.5,4,'💇 להתפנק בסלון',salon);},
 fashion(){scene.background=col('#1c1030');room(26,26,tex('carpet','#4a2a5a',7,7),'#6b3f8a');lamp(0,6,-6,'#ffffff',1,20);lamp(0,6,5,'#ff8fd0',.9,18);box(scene,4,1.1,18,'#fff0fa',0,.55,0);solids.push([-2.3,2.3,-9.2,9.2]);for(let z=-8;z<=8;z+=2)[-2.1,2.1].forEach((x,i)=>{const b=mesh(scene,new THREE.SphereGeometry(.18,8,8),glow('#ffe27a'),x,1.15,z);anims.push(t=>b.scale.setScalar(1+.5*Math.sin(t*4+z+i)));});
  [-7,-5,5,7].forEach(x=>[-4,0,4].forEach((z,i)=>{chair(x,z,'#ff5fae');if((x+i)%2){const v=person({body:'#e8b48a',hair:'#3a2418',style:'short',eyes:'#333333',shirt:'#8a6bff',pants:'#333366',acc:'none'});v.position.set(x,-.35,z);v.rotation.y=x<0?1.57:-1.57;scene.add(v);}}));sign(scene,'תצוגת אופנה',0,5.6,-12.5,'#c2417f',10);spot(0,9.6,4.5,'👗 להתלבש ולעלות',()=>dressUp(true));door(8,11.5);},
 stage(){scene.background=col('#140a28');room(30,24,tex('wood','#5a3a6a',8,6),'#3a2458');box(scene,16,1,7,'#ff5fae',0,.5,-7);solids.push([-8.3,8.3,-11,-3.2]);box(scene,18,8,.4,'#2a1648',0,4,-11);
  RB.forEach((c,i)=>{const b=mesh(scene,new THREE.CylinderGeometry(.2,1.8,8,16,1,true),new THREE.MeshBasicMaterial({color:col(c),transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide}),-7+i*2.33,5,-7);anims.push(t=>{b.rotation.z=Math.sin(t*(dance>0?3:.8)+i)*.45;});const tile=mesh(scene,new THREE.BoxGeometry(2,.08,2),glow(c),-7+i*2.33,1.05,-4.8);anims.push(t=>tile.visible=dance<=0||Math.sin(t*8+i*2)>-.2);});
  [-10,10].forEach(x=>{box(scene,2,3.4,1.6,'#141414',x,1.7,-6);[1,2.4].forEach(y=>mesh(scene,new THREE.CircleGeometry(.5,20),glow('#55556a'),x,y,-5.15));});sign(scene,'הבמה',0,7.4,-10.6,'#c2417f',8);spot(0,-1.5,4,'🎤 לבחור שיר ולרקוד',stageMenu);door(0,10.5);},
 snow(){scene.background=col('#cfe4ff');scene.fog=new THREE.Fog(col('#dceaff'),45,130);box(scene,80,.4,60,'#f4f8ff',0,-.2,0);bounds=[-30,30,-18,22];
  const ice=mesh(scene,new THREE.CircleGeometry(10,48),std({color:'#a8dcf8',roughness:.05,metalness:.5}),-13,.04,0);ice.rotation.x=-Math.PI/2;sign(scene,'החלקה על הקרח',-13,5,-10,'#2b8fd0',8);
  const ig=mesh(scene,new THREE.SphereGeometry(4,24,14,0,Math.PI*2,0,Math.PI/2),'#e4f2ff',14,0,-8);box(scene,2.4,2,2,'#e4f2ff',14,1,-4);box(scene,1.4,1.5,.1,'#243a5a',14,.75,-2.95);solids.push([10,18,-12,-3]);
  for(let i=0;i<26;i++){const x=-34+i*2.7,z=-22-(i%3)*3;cyl(scene,0,1.8,4,'#2f7d5a',x,3,z);cyl(scene,0,1.2,2.4,'#f4f8ff',x,5,z);cyl(scene,.3,.3,1,'#6b4428',x,.5,z);}
  const man=new THREE.Group();man.position.set(8,0,7);scene.add(man);let n=0;const parts=[()=>ball(man,1.2,'#ffffff',0,1,0),()=>ball(man,.85,'#ffffff',0,2.6,0),()=>{ball(man,.6,'#ffffff',0,3.8,0);[-.2,.2].forEach(x=>ball(man,.08,'#222222',x,4,.55));const c=cyl(man,0,.12,.6,'#ff8a1a',0,3.8,.85);c.rotation.x=Math.PI/2;cyl(man,.45,.45,.8,'#c2417f',0,4.6,0);}];
  spot(8,7,4,'⛄ לבנות איש שלג',()=>{if(n<3){parts[n++]();toast(n<3?'עוד כדור!':'איזה איש שלג חמוד!');}});
  const geo=new THREE.BufferGeometry(),pts=[];for(let i=0;i<700;i++)pts.push(Math.random()*70-35,Math.random()*20,Math.random()*50-25);geo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const fl=new THREE.Points(geo,new THREE.PointsMaterial({color:'#ffffff',size:.22}));scene.add(fl);
  anims.push(()=>{const a=geo.attributes.position;for(let i=0;i<a.count;i++){let y=a.getY(i)-.045;if(y<0)y=20;a.setY(i,y);}a.needsUpdate=true;});sign(scene,'ממלכת השלג',0,9,-18,'#5b7bd6',11);back(0,20,'חזרה','city');}
});
const aquaBase=P.aqua;P.aqua=()=>{aquaBase();spot(0,0,999,'🧜 מצב בת ים',()=>{if(!mermaid){setMermaid(true);toast('עכשיו אפשר לשחות עם החיות!');}else setMermaid(false);});};
const cityBase3=P.city;P.city=()=>{cityBase3();
 [['snow',-81,-10,'#bfe0ff','#5b7bd6'],['fashion',-55,-10,'#e0b0f0','#8a3b9a'],['stage',55,-10,'#8a6bc8','#3a2458'],['salon',-80,13,'#ffc4de','#c2417f'],['cafe',-62,13,'#f0d0a8','#8a5a48']].forEach(([k,x,z,c,r])=>{if(BUILD[k])BUILD[k](x,z);else{box(scene,9,5.5,6,tex('plaster',c,3,2),x,2.75,z);box(scene,9.6,.5,6.6,r,x,5.7,z);box(scene,2.6,2.8,.2,'#2a1640',x,1.4,z+3.05);[-3,3].forEach(d=>mesh(scene,new THREE.PlaneGeometry(1.8,1.8),glow('#ffe3a0'),x+d,2.2,z+3.07));sign(scene,NAMES[k],x,7.4,z+3,r,8);solids.push([x-4.8,x+4.8,z-3.4,z+3.2]);}
  const f=()=>goto(k,'city'),dz=z+4.6;box(scene,2.6,.1,1.2,'#e8b84a',x,.1,dz);spot(x,dz,2.4,'כניסה: '+NAMES[k],f,true);autos.push({x,z:dz,f});DOORS[k]=[x,dz+2.4];});};
/* ---------- sky picker and the games world ---------- */
function skyMenu(){const p=panel('🌤️ איזה שמיים?');const r=el('div',null,p,'row');[[null,'🔄 מתחלף לבד'],[0,'🌞 בוקר'],[1,'🌅 שקיעה'],[2,'🌙 לילה']].forEach(([v,n])=>btn(r,n,()=>{if(v===null)delete S.sky;else S.sky=v;save();phase=phaseNow();applyPhase();close();},(S.sky??null)===v?'on':''));el('h3','מוזיקת רקע',p);btn(p,S.bgm===false?'🔇 כבויה':'🎵 דולקת',()=>{S.bgm=S.bgm===false;save();skyMenu();});el('h3','גרפיקה',p);btn(p,lite?'⚡ קלה (למכשיר שנתקע)':'✨ מלאה',()=>{setLite(!lite);skyMenu();});}
const MINI={obby1:['🌋 מסלול הלבה',3],obby2:['🍭 מסלול הממתקים',4],obby3:['☁️ מסלול העננים',5],coins:['🪙 ציד מטבעות',3],maze:['🧩 המבוך',4],dodge:['⚽ בורחים מהכדורים',3],colors:['🎨 רצפת הצבעים',4],race:['🏎️ מרוץ מכוניות',4]};
let plats=null,game=null,vy=0,onGround=true,cp=[0,0,0];
const stat=t=>{const e=$('gstat');e.textContent=t;e.hidden=!t;};
let hop=null;
function jump(){if(gateOpen())return;if(plats){if(onGround&&$('panel').hidden){vy=9.5;onGround=false;}return;}if(hop===null&&$('panel').hidden&&!seated&&!ride&&!driving&&!mermaid&&!atTop&&dance<=0&&place!=='flight'&&place!=='sea')hop=9;}
function respawn(msg){me.position.set(...cp);vy=0;onGround=true;camSnap=true;if(msg)toast(msg);}
function win(k){if(game&&game.over)return;if(game)game.over=true;record(k);const n=MINI[k][1];S.money+=n;save();hud();stat('');const p=panel('🏆 ניצחת!');el('h3','הרווחת '+moneyTxt(n),p);const r=el('div',null,p,'row');btn(r,'לשחק שוב',()=>goto(k,'games'),'go');btn(r,'לעולם המשחקים',()=>goto('games',k));}
function lose(k,msg){if(game.over)return;game.over=true;stat('');if(k==='colors'){plat(0,.02,0,26,26,'#c9a8ff');respawn();}const p=panel(msg);const r=el('div',null,p,'row');btn(r,'לנסות שוב',()=>goto(k,'games'),'go');btn(r,'לעולם המשחקים',()=>goto('games',k));}
function plat(x,y,z,w,d,c,move){const m=box(scene,w,.6,d,c,x,y-.3,z);const q={x,y,z,w,d};plats.push(q);if(move)anims.push(t=>{const nx=x+Math.sin(t*1.2+z)*move,dx=nx-q.x;q.x=nx;m.position.x=nx;if(q.on)me.position.x+=dx;});return q;}
const exit=(x,z)=>{spot(x,z,999,'🚪 יציאה',()=>goto('games',place));};
function obby(k,sky1,floorC,cols,step){scene.background=col(sky1);plats=[];const f=mesh(scene,new THREE.PlaneGeometry(300,400),glow(floorC),0,-6,-60);f.rotation.x=-Math.PI/2;bounds=[-16,16,-150,8];
 plat(0,0,2,8,8,'#ffffff');let x=0,y=0,z=-2;
 for(let i=1;i<=16;i++){const d=3.4,gap=step.gap+(i%3)*.25;z-=gap+d;x=Math.max(-7,Math.min(7,x+[2.4,-2.6,1.8,-2.2,3,-3][i%6]*step.side));y+=[.5,.4,0,-.3,.6,0][i%6]*step.up;const flag=i%4===0;
  plat(x,y,z+d/2-d/2,flag?6:step.w,d,flag?'#ffd45e':cols[i%cols.length],step.move&&i%3===2?step.move:0);if(flag){plats[plats.length-1].flag=true;cyl(scene,.08,.08,3,'#ffffff',x+2.4,y+1.5,z);box(scene,1.2,.7,.08,'#ff5fae',x+3,y+2.6,z);}z-=d/2-d/2;}
 const end=plat(x,y,z-7,8,7,'#3fbf5f');end.goal=true;sign(scene,'סיום! 🏁',x,y+4,z-9,'#2f9e57',7);sign(scene,MINI[k][0],0,6,-6,'#6b3fa0',8);
 cp=[0,0,3];stat('קפצו עם הכפתור והגיעו לסיום!');game={k};exit(0,0);}
Object.assign(P,{
 games(){sky();scene.fog=new THREE.Fog(col('#d9788a'),70,190);box(scene,60,.4,40,tex('tile','#d8c4f0',16,11),0,-.2,0);bounds=[-27,27,-14,17];
  Object.entries(MINI).forEach(([k,[n,pr]],i)=>{const x=-18+(i%4)*12,z=i<4?-9:3,c=RB[i%7];const t=mesh(scene,new THREE.TorusGeometry(2,.35,12,30,Math.PI),c,x,0,z);mesh(scene,new THREE.CircleGeometry(1.8,24,0,Math.PI),new THREE.MeshBasicMaterial({color:col(c),transparent:true,opacity:.45,side:THREE.DoubleSide}),x,0,z);
   sign(scene,n,x,3.4,z,c,6.4);const f=()=>goto(k,'games');spot(x,z+1.2,2.4,'לשחק: '+n+' ('+moneyTxt(pr)+')',f,true);autos.push({x,z:z+1,f});});
  sign(scene,'עולם המשחקים',0,9,-13,'#c2417f',14);back(0,14,'חזרה','city');},
 obby1(){obby('obby1','#3a1020','#ff5a1a',['#8a8a96','#5a5a66'],{gap:2.2,side:.7,up:.7,w:3.6});},
 obby2(){obby('obby2','#ffd9ee','#ff8fd0',['#ff5fae','#5ee0c8','#ffd45e','#8a6bff'],{gap:2.6,side:1,up:1,w:3,move:2});},
 obby3(){obby('obby3','#7fc8ff','#cfe8ff',['#ffffff','#f0f4ff'],{gap:2.8,side:1.1,up:1.2,w:2.8,move:2.8});},
 coins(){scene.background=col('#bfe8ff');plats=[];plat(0,0,0,40,30,'#7fd87f');bounds=[-19,19,-14,14];const list=[];let got=0,left=45;
  for(let i=0;i<20;i++){const high=i%4===3,x=-17+(i*7.3)%34,z=-12+(i*5.7)%24;if(high)plat(x,1.3,z,3,3,'#c98d5b');const c=cyl(scene,.6,.6,.15,gloss('#ffd45e'),x,high?2.3:1,z);c.rotation.x=Math.PI/2;list.push(c);}
  cp=[0,0,0];exit(0,0);game={k:'coins',tick(dt,t){left-=dt;list.forEach(c=>{c.rotation.z=t*3;if(c.visible&&c.position.distanceTo(new THREE.Vector3(me.position.x,me.position.y+1,me.position.z))<1.5){c.visible=false;got++;}});stat('🪙 '+got+' מתוך 15   ⏱ '+Math.ceil(left));if(got>=15)win('coins');else if(left<=0)lose('coins','הזמן נגמר!');}};},
 maze(){scene.background=col('#d8f0ff');box(scene,42,.3,42,tex('grass','#6aaf58',10,10),0,-.15,0);bounds=[-19,19,-19,19];
  const M=['#############','#S..#.....#.#','###.#.###.#.#','#...#...#...#','#.#####.###.#','#.....#.#...#','#####.#.#.###','#...#...#.#.#','#.#.#####.#.#','#.#.....#...#','#.#####.###.#','#.....#....T#','#############'];
  M.forEach((row,j)=>[...row].forEach((c,i)=>{const x=(i-6)*3,z=(j-6)*3;if(c==='#'){box(scene,3,2.4,3,(i+j)%2?'#2f7d3a':'#3d9446',x,1.2,z);solids.push([x-1.85,x+1.85,z-1.85,z+1.85]);}if(c==='S')cp=[x,0,z];if(c==='T'){box(scene,1.4,1,1,'#8a5a33',x,.5,z);box(scene,1.5,.25,1.1,gloss('#ffd45e'),x,1.1,z);const m=ball(scene,.35,gloss('#ffd45e'),x,2.4,z);anims.push(t=>m.position.y=2.6+Math.sin(t*3)*.3);
    game={k:'maze',time:0,tick(dt){this.time+=dt;stat('מצאו את האוצר!  ⏱ '+Math.floor(this.time));if(Math.hypot(me.position.x-x,me.position.z-z)<2)win('maze');}};}}));exit(0,0);},
 dodge(){scene.background=col('#ffe8c8');plats=[];plat(0,0,0,18,34,'#e8b57a');bounds=[-8.5,8.5,-16,16];cp=[0,0,10];let left=30,lives=3,hit=0;
  const balls2=[...Array(9)].map((_,i)=>{const b=ball(scene,1,RB[i%7],0,1,0);b.userData={x:-7+Math.random()*14,o:i*4,sp:9+Math.random()*7};return b;});exit(0,0);
  game={k:'dodge',tick(dt,t){left-=dt;hit-=dt;balls2.forEach(b=>{const u=b.userData;u.o+=u.sp*dt;if(u.o>36){u.o=0;u.x=-7+Math.random()*14;}b.position.set(u.x,1,-18+u.o);b.rotation.x+=dt*u.sp;if(hit<=0&&Math.hypot(b.position.x-me.position.x,b.position.z-me.position.z)<1.3&&me.position.y<1.4){lives--;hit=1.5;toast('אופס! נשארו '+lives+' לבבות');}});
    stat('❤ '+lives+'   ⏱ '+Math.ceil(left));if(lives<=0)lose('dodge','הכדורים תפסו אותך!');else if(left<=0)win('dodge');}};},
 colors(){scene.background=col('#241440');plats=[];const C=[['אדום','#e8413c'],['כחול','#3d8bff'],['ירוק','#3fbf5f'],['צהוב','#ffd45e']],tiles=[];bounds=[-14,14,-14,14];
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=(i-2)*5,z=(j-2)*5,c=(i+j*3)%4;const m=box(scene,4.8,.6,4.8,C[c][1],x,-.3,z);const q={x,y:0,z,w:5,d:5};plats.push(q);tiles.push({m,q,c});}
  cp=[0,0,0];let round=1,time=4.5,drop=false,want=Math.random()*4|0;const show=v=>tiles.forEach(o=>{o.m.visible=v||o.c===want;o.q.off=!o.m.visible;});exit(0,0);
  game={k:'colors',tick(dt){time-=dt;if(!drop){stat('סיבוב '+round+'/6: לרוץ על '+C[want][0]+'!  ⏱ '+Math.ceil(time));if(time<=0){drop=true;time=2;show(false);}}else if(time<=0){if(round>=6){win('colors');return;}round++;drop=false;show(true);want=Math.random()*4|0;time=Math.max(2.2,4.5-round*.4);}if(me.position.y<-5)lose('colors','נפלת! הצבע היה '+C[want][0]);}};},
 race(){scene.background=col('#a9e4ff');box(scene,90,.3,70,tex('grass','#5a9a48',22,17),0,-.15,0);bounds=[-42,42,-32,32];
  const road=mesh(scene,new THREE.RingGeometry(18,28,64),tex('road','#3a3a42',8,8),0,.04,0);road.rotation.x=-Math.PI/2;road.scale.x=1.4;cyl(scene,8,8,.6,'#4db8ff',0,.1,0);
  const marks=[...Array(8)].map((_,i)=>{const a=i*Math.PI/4;const x=Math.sin(a)*32,z=Math.cos(a)*23;const m=mesh(scene,new THREE.TorusGeometry(3.2,.3,8,24,Math.PI),'#ffffff',x,0,z);m.rotation.y=a+Math.PI/2;return {x,z,m};});
  let next=1,time=0,laps=0;cp=[0,0,23];if(!S.car){S.car='red';save();}driving=true;exit(0,0);
  game={k:'race',tick(dt){time+=dt;const g=marks[next];marks.forEach((o,i)=>o.m.material=toon(i===next?'#ffd45e':'#ffffff'));if(Math.hypot(me.position.x-g.x,me.position.z-g.z)<6){next=(next+1)%8;if(next===1){laps++;if(laps>=2){win('race');return;}toast('הקפה אחרונה!');}}stat('עברו בשער הצהוב. הקפה '+(laps+1)+'/2  ⏱ '+Math.ceil(70-time));if(time>70)lose('race','הזמן נגמר!');}};}
});
const cityBase4=P.city;P.city=()=>{cityBase4();const x=80,z=-10;BUILD.games(x,z);
 const f=()=>goto('games','city'),dz=z+4.6;box(scene,2.6,.1,1.2,'#e8b84a',x,.1,dz);spot(x,dz,2.4,'כניסה: עולם המשחקים',f,true);autos.push({x,z:dz,f});DOORS.games=[x,dz+2.4];};
/* ---------- the user's own creature, and the sea tower ---------- */
function kaur(body='#38d6c0',a1='#ff5fae',a2='#ffd45e'){const g=new THREE.Group();
 const prof=[[0,0],[.1,.12],[.3,.45],[.62,.85],[.86,1.3],[.9,1.65],[.78,2.05],[.55,2.45],[.34,2.75],[.17,2.95],[0,3.02]].map(p=>new THREE.Vector2(...p));
 const b=mesh(g,new THREE.LatheGeometry(prof,32),body,0,0,0);b.scale.z=.8;
 [[-.12,3.14],[.3,2.98]].forEach(([x,y])=>{ball(g,.27,'#ffffff',x,y,.1);mesh(g,new THREE.SphereGeometry(.09,10,8),glow('#140a26'),x+.02,y,.37);});
 const nose=mesh(g,new THREE.TorusGeometry(.11,.035,8,18),'#7b3fd0',0,2.5,.47);nose.rotation.x=-.45;ball(g,.04,'#7b3fd0',0,2.5,.47);
 const mouth=mesh(g,new THREE.CircleGeometry(.36,24,Math.PI,Math.PI),new THREE.MeshBasicMaterial({color:col('#5a0f3a'),side:THREE.DoubleSide}),0,2.2,.69);mouth.rotation.x=-.2;const tongue=ball(g,.14,'#ff6f91',0,1.96,.66);tongue.scale.set(1.3,.6,.4);
 const arm=(pts,r0,r1)=>{const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));for(let i=0;i<=20;i++){const u=i/20,p=c.getPoint(u);ball(g,r0+(r1-r0)*u,Math.floor(i/3)%2?a2:a1,p.x,p.y,p.z);}};
 arm([[-.7,1.8,0],[-1.35,2.1,0],[-1.7,2.6,0],[-1.75,3.15,0]],.4,.12);arm([[.7,1.85,0],[1.15,2.02,0],[1.5,2.22,0]],.33,.34);
 const dots=['#ffd45e','#ff5fae','#8a6bff','#ffffff'];for(let i=0;i<34;i++){const y=.45+(i%9)*.16,a=(i*2.4)%2.4-1.2;let r=0;for(let k=1;k<prof.length;k++)if(y<=prof[k].y){const p=prof[k-1],q=prof[k];r=p.x+(q.x-p.x)*(y-p.y)/(q.y-p.y);break;}ball(g,.05,dots[i%4],Math.sin(a)*r,y,Math.cos(a)*r*.8+.01);}
 [-1,1].forEach(q=>[[.62,.85],[.45,.62],[.3,.42]].forEach(([x,y])=>{const k=ball(g,.14,'#ff9d3d',q*(x+.07),y,0);k.scale.set(1.3,.8,.8);}));
 const tails=['#8a6bff','#ff5fae','#3d8bff','#3fbf5f','#ff9d3d','#ffd45e'];tails.forEach((c,i)=>{const t=new THREE.Group();g.add(t);const sx=(i-2.5)*.26;for(let k=1;k<=11;k++){const u=k/11;ball(t,.07,c,sx*u*1.5+Math.sin(u*9+i)*.09,.06-u*1.15,0);}t.userData.i=i;g.userData.tails=(g.userData.tails||[]).concat(t);});
 return packParts(g,g.userData.tails);}
PETS.kaur=['כעור',1,'#38d6c0'];
const petBase2=petMesh;petMesh=t=>{if(t!=='kaur')return petBase2(t);const g=new THREE.Group(),k=kaur();k.scale.setScalar(.5);k.position.y=.65;g.add(k);const w=((S.care||{}).kaur||{}).wear;if(w==='bow')ball(g,.14,'#ff2f7d',.45,2.2,.2);if(w==='hat'){cyl(g,0,.22,.45,'#8a6bff',.05,2.55,0);}if(w==='scarf'){const r=mesh(g,new THREE.TorusGeometry(.3,.08,8,20),'#e8413c',0,1.3,0);r.rotation.x=1.57;}return g;};
function wander(x,y,z,sc,c,range,o){const k=kaur(...c);k.scale.setScalar(sc);scene.add(k);anims.push(t=>{k.position.set(x+Math.sin(t*.4+o)*range,y+Math.sin(t*1.7+o)*.3,z+Math.cos(t*.3+o)*range*.4);k.rotation.y=Math.sin(t*.5+o)*.7;(k.userData.tails||[]).forEach(q=>q.rotation.z=Math.sin(t*3+q.userData.i)*.14);});}
let atTop=false;const TOP=50,WATERY=-1.2;
const lift=(a,b,dur,done)=>{ride={curve:new THREE.CatmullRomCurve3([new THREE.Vector3(...a),new THREE.Vector3(...b)]),t:0,dur,done};curKey=null;};
function goUp(){me.position.set(0,0,-7);lift([0,0,-7],[0,TOP,-7],5,()=>{atTop=true;me.position.set(0,TOP,-7);toast('איזה נוף! 🌅');});}
function goDown(){atTop=false;lift([0,TOP,-7],[0,0,-7],4);}
function splash(curve){atTop=false;pitch=.38;dist=14;ride={curve,t:0,dur:13,done:()=>{setMermaid(true);swimY=-4;me.position.y=-1;pitch=.12;dist=11;toast('שפלאש! 🧜 עכשיו את בת ים');}};curKey=null;}
Object.assign(P,{
 sea(){sky();const skyBall=scene.children[scene.children.length-1];const airFog=new THREE.Fog(col('#d9788a'),80,190),wetFog=new THREE.Fog(col('#0a5a80'),8,60);scene.fog=airFog;atTop=false;bounds=[-24,24,-34,14];
  const surf=mesh(scene,new THREE.PlaneGeometry(400,400),std({color:'#2aa8d0',roughness:.08,metalness:.4,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false}),0,-.35,0);surf.rotation.x=-Math.PI/2;surf.castShadow=false;
  const bed=mesh(scene,new THREE.PlaneGeometry(400,400),std({color:'#d8c48a'}),0,-14,0);bed.rotation.x=-Math.PI/2;
  anims.push(()=>{const wet=cam.position.y<-.35;skyBall.visible=!wet;scene.fog=wet?wetFog:airFog;scene.background=wet?col('#0a5a80'):null;});
  box(scene,16,.5,8,tex('wood','#a8784a',5,3),0,-.25,10);for(let x=-7;x<=7;x+=3.5)cyl(scene,.25,.25,14,'#6b4428',x,-7,13.5);
  /* tower */ cyl(scene,1.4,2,TOP+14,'#fbf4ee',0,(TOP-14)/2,-10);for(let y=3;y<TOP;y+=5)cyl(scene,1.75-y*.012,1.75-y*.012,1,'#ff5fae',0,y,-10);
  cyl(scene,5,3,.8,'#8a6bff',0,TOP-.4,-9);for(let i=0;i<18;i++){const a=i*Math.PI/9;cyl(scene,.08,.08,1.2,'#ffffff',Math.sin(a)*4.8,TOP+.6,-9+Math.cos(a)*4.8);}cyl(scene,0,4,2.6,'#ffd45e',0,TOP+5,-10);cyl(scene,.3,.3,4,'#ffffff',0,TOP+2,-10.5);box(scene,1.6,.1,6,tex('wood','#a8784a',1,3),0,-.06,3);box(scene,1.6,.1,10,'#c8a070',0,-.08,-3);
  const pts=[[3,TOP,-8]];for(let i=1;i<=36;i++){const a=i*.5,r=6+i*.22;pts.push([Math.sin(a)*r,TOP-i*1.36,-10+Math.cos(a)*r]);}pts.push([9,-1,8],[8,-3,12]);const sl=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));mesh(scene,new THREE.TubeGeometry(sl,420,.9,14,false),std({color:'#ff4fa8',roughness:.15,metalness:.2}),0,0,0);
  /* sea life */ RB.forEach((c,i)=>{const f=animal(['whale','dolphin','shark','fish','ray','turtle','octo'][i],['#4f7fc8','#7fa8c8','#9aa8b4','#ff7a1a','#2c3444','#4f8a50','#d0508a'][i]);f.scale.setScalar(i===0?1.6:.9);scene.add(f);const y=-4-(i*1.3)%8,z=-8-(i*7)%24,o=i*11,sp=1.2+i%3*.6,d=i%2?1:-1;f.rotation.y=d>0?0:Math.PI;anims.push(t=>f.position.set(d*(((t*sp+o)%60)-30),y+Math.sin(t+o)*.4,z));});
  for(let i=0;i<40;i++){const f=animal('fish',RB[i%7]);f.scale.setScalar(.22);scene.add(f);const y=-2-Math.random()*10,z=6-Math.random()*38,o=Math.random()*60,sp=1+Math.random()*2,d=i%2?1:-1;f.rotation.y=d>0?0:Math.PI;anims.push(t=>f.position.set(d*(((t*sp+o)%56)-28),y,z));}
  wander(-9,-9,-6,1,[],4,0);wander(10,-7,-16,.7,['#ff8fd0','#8a6bff','#5ee0c8'],5,2);wander(0,-11,-22,1.3,['#ffd45e','#3d8bff','#ff5fae'],6,4);
  for(let i=-30;i<=30;i+=2.6){cyl(scene,0,.6,2+Math.abs(Math.sin(i))*3,RB[Math.abs(Math.round(i))%7],i,-13,-30+(i*3)%8);}
  /* coins and treasure, fresh every day */ const day=dayStr(new Date());if(!S.sea||S.sea.day!==day){S.sea={day,got:[]};save();}
  const items=[];const add=(id,obj,val,msg)=>{if(S.sea.got.includes(id))return;scene.add(obj);items.push({id,obj,val,msg});};
  for(let i=0;i<14;i++){const m=new THREE.Group(),c=cyl(m,.55,.55,.14,gloss('#ffd45e'),0,0,0);c.rotation.x=Math.PI/2;m.position.set(-20+(i*9.7)%40,-2-(i*3.3)%10,8-(i*6.1)%36);add('c'+i,m,1,'🪙 מצאת מון!');}
  [[-18,-12,-24],[19,-12,-12],[2,-12,-31]].forEach((p,i)=>{const m=new THREE.Group();box(m,2,1.1,1.3,'#8a5a33',0,0,0);box(m,2.1,.4,1.4,gloss('#ffd45e'),0,.75,0);ball(m,.3,gloss('#ff5fae'),0,1.2,0);m.position.set(...p);add('t'+i,m,3,'💰 מצאת אוצר! 3 מונים');});
  game={k:'sea',tick(dt,t){items.forEach(it=>{it.obj.rotation.y=t*1.5;if(it.obj.visible&&mermaid&&it.obj.position.distanceTo(new THREE.Vector3(me.position.x,me.position.y+1,me.position.z))<2.2){it.obj.visible=false;S.sea.got.push(it.id);S.money+=it.val;save();hud();toast(it.msg);}});
    stat(mermaid?'אוצרות ומטבעות שנשארו היום: '+items.filter(i=>i.obj.visible).length:'');}};
  spot(0,0,999,'🛗 לעלות למצפה',goUp);spot(0,0,999,'🧜 לקפוץ לים',()=>{setMermaid(true);swimY=-4;me.position.set(0,-1,3);pitch=.12;dist=11;toast('שוחים! אספו מונים ואוצרות');});
  sign(scene,'מצפה השמיים',0,TOP+8,-9,'#6b3fa0',10);sign(scene,'המגלשה מתחילה למעלה',0,4.5,-6,'#127a8c',8);back(-6,12,'חזרה','city');
  me.userData.slide=sl;}
});
const cityBase5=P.city;P.city=()=>{cityBase5();
 box(scene,5,.3,26,tex('wood','#a8784a',2,9),0,0,-33);cyl(scene,1.4,2,34,'#fbf4ee',0,15,-48);for(let y=4;y<32;y+=5)cyl(scene,1.8,1.8,1,'#ff5fae',0,y,-48);cyl(scene,5,3,.8,'#8a6bff',0,32,-48);cyl(scene,0,4,3,'#ffd45e',0,37,-48);
 const sp=[];for(let i=0;i<=20;i++){const a=i*.6,r=4+i*.2;sp.push(new THREE.Vector3(Math.sin(a)*r,31-i*1.55,-48+Math.cos(a)*r));}mesh(scene,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sp),160,.6,10,false),gloss('#2fd0d8'),0,0,0);
 const f=()=>goto('sea','city');sign(scene,'מצפה השמיים',0,6,-23,'#6b3fa0',8);box(scene,3,.1,1.6,'#e8b84a',0,.18,-19.5);spot(0,-19.5,2.6,'כניסה: מצפה השמיים',f,true);autos.push({x:0,z:-20,f});DOORS.sea=[4,-16.5];
 wander(-4.5,.4,9,.55,[],1,1);wander(5,.4,-9,.45,['#ff8fd0','#8a6bff','#5ee0c8'],1,3);};
const aquaBase2=P.aqua;P.aqua=()=>{aquaBase2();wander(-3,3,-11,.9,[],3,0);wander(14,4,-12,.7,['#ff8fd0','#3fbf5f','#ffd45e'],3,2);sign(scene,'כעורים!',0,7,-9,'#c2417f',5);};
/* ---------- shows: endless stories for the cinema and the theatre ---------- */
const SLOT=300000,LINE=10000;
const cineSlot=()=>Math.floor(Date.now()/SLOT),theaSlot=()=>Math.floor((Date.now()+SLOT/2)/SLOT);
const WHO=['בּוּבּוּ','זיגי','נוני','פיצקי','טוטי','ממבה','קיקי','לולו','שוקי','ג\'ינג\'י'];
const WHERE=['ביער הסוכריות','במחנה שעל החוף','בעיר שמתחת לים','בהר הגלידה','בספינה הוורודה','בגן הכוכבים','בארמון הבועות','בכפר העננים'];
const WHAT=['כתר הצדפים','מפת האוצר','העוגה הענקית','הפעמון הקסום','הבלון הסגול','המפתח הזהוב','הפנס המדבר','הנעל המעופפת'];
const BLOCK=['גל ענקי','סרטן עקשן','ענן שמתעטש','גשר מתנדנד','חידה של צב זקן','בוץ דביק','שער נעול','רוח שובבה'];
const HELP=['דולפין','תוכי','לווייתן','חלזון מהיר','פינגווין','תמנון','ינשוף','קיפוד'];
function story(n){const total=10*9*8*8*8*8*3*3*3;let k=((n%total)*7919+13)%total;const take=m=>{const v=k%m;k=Math.floor(k/m);return v;};
 const a=take(10),b=(a+1+take(9))%10,p=take(8),o=take(8),q=take(8),h=take(8),v1=take(3),v2=take(3),v3=take(3);
 const A=WHO[a],B=WHO[b],C=HELP[h],O=WHAT[o],Q=BLOCK[q],P1=WHERE[p];
 const L=[[A,['בוקר טוב! איזה יום יפה '+P1+'!','אוף, חלמתי שאכלתי הר של פנקייקים!','היום יקרה משהו מיוחד, יש לי הרגשה!'][v1]],[B,'בוקר טוב '+A+'! שמעת את החדשות?'],[A,'איזה חדשות? ספרו לי!'],[B,O+' נעלם מאז הלילה!'],[A,['אוי לא! בלי זה אי אפשר לחגוג!','מה?! רק אתמול ראיתי אותו!','זה מקרה בשביל הבלשים הכעורים!'][v2]],[B,'בואו נצא לחפש ביחד.'],[A,'קודם נארוז: מפה, בקבוק מים, ושלוש עוגיות.'],[B,'שלוש? אכלתי כבר שתיים בדרך.'],[A,'נשארה אחת. נחלק אותה בחצי!'],[B,'תראו! יש עקבות נוצצים על הרצפה.'],[A,'העקבות מובילים לכיוון המסתורי.'],[B,'רגע, מה הרעש הזה?'],[A,'אוי! '+Q+' חוסם את הדרך!'],[B,['אולי נעבור מלמעלה?','אולי נחפור מתחת?','אולי נבקש יפה?'][v3]],[A,'ניסיתי. זה לא עבד בכלל.'],[B,'אני לא מוותר. צריך רק רעיון טוב.'],[C,'שלום! שמעתי שאתם צריכים עזרה.'],[A,'כן! '+Q+' לא נותן לנו לעבור.'],[C,'אני מכיר סוד: צריך לשיר שיר מצחיק.'],[B,'לה לה לה, כעור קטן עם נקודות!'],[A,'זה עובד! הדרך נפתחה!'],[C,'עכשיו חפשו איפה שהאור הכי זוהר.'],[B,'שם! מאחורי האבן הגדולה!'],[A,'הנה '+O+'! מצאנו!'],[B,['ומישהו קטן ישן עליו ונוחר.','הוא היה כל הזמן בתוך כובע ענקי!','מתברר שהרוח לקחה אותו לטיול.'][v1]],[C,'כל הכבוד. לא ויתרתם אפילו פעם אחת.'],[A,'תודה '+C+'! בלעדיך לא היינו מצליחים.'],[B,'עכשיו אפשר לחגוג '+P1+'!'],[A,'ולאכול את מה שנשאר מהעוגייה.'],[B,'סוף! נתראה בפרק הבא, חברים!']];
 return {title:'הכעורים ו'+O,lines:L,cast:[A,B,C],place:P1,hue:(p*47+h*13)%360};}
const now2=slot=>({slot,st:story(slot),ms:Date.now()%SLOT});
function say(who,text,cast){try{const u=new SpeechSynthesisUtterance(text);u.lang='he-IL';u.pitch=[1.5,.8,1.15][Math.max(0,cast.indexOf(who))]||1;u.rate=.95;speechSynthesis.cancel();speechSynthesis.speak(u);}catch(e){}}
const hush=()=>{try{speechSynthesis.cancel()}catch(e){}};
let spoken='';
function wrap(g,t,x,y,w,lh){const ws=t.split(' ');let l='';const out=[];ws.forEach(s=>{if(g.measureText(l+' '+s).width>w&&l){out.push(l);l=s;}else l=l?l+' '+s:s;});out.push(l);out.forEach((s,i)=>g.fillText(s,x,y+i*lh));}
function toon2d(g,x,y,sz,c,talk,t){g.save();g.translate(x,y+Math.sin(t*3+x)*4);g.scale(sz,sz);g.lineWidth=4;g.strokeStyle='#1c0b30';
 [[-1,'#ff5fae'],[1,'#ffd45e']].forEach(([q,a])=>{g.fillStyle=a;g.beginPath();g.ellipse(q*46,-8+Math.sin(t*5+q)*(talk?7:2),24,11,q*-.7,0,7);g.fill();g.stroke();});
 g.fillStyle=c;g.beginPath();g.moveTo(0,-62);g.bezierCurveTo(48,-36,48,26,0,52);g.bezierCurveTo(-48,26,-48,-36,0,-62);g.fill();g.stroke();
 [[-8,-64],[12,-58]].forEach(([a,b])=>{g.fillStyle='#fff';g.beginPath();g.arc(a,b,11,0,7);g.fill();g.stroke();g.fillStyle='#111';g.beginPath();g.arc(a+2,b,3.5,0,7);g.fill();});
 g.fillStyle='#5a0f3a';g.beginPath();g.ellipse(2,-16,15,talk?3+Math.abs(Math.sin(t*11))*10:3,0,0,7);g.fill();
 g.fillStyle='#8a6bff';for(let i=0;i<9;i++){g.beginPath();g.arc(-20+(i%5)*10,8+Math.floor(i/5)*13,2.6,0,7);g.fill();}
 ['#8a6bff','#ff5fae','#3d8bff','#3fbf5f','#ff9d3d'].forEach((k,i)=>{g.strokeStyle=k;g.beginPath();g.moveTo(0,52);g.quadraticCurveTo((i-2)*9+Math.sin(t*4+i)*8,68,(i-2)*15,84);g.stroke();});g.restore();}
function drawFilm(g,t){const s=now2(cineSlot()),i=Math.min(29,Math.floor(s.ms/LINE)),[who,text]=s.st.lines[i],h=(s.st.hue+Math.floor(i/6)*37)%360;
 const gr=g.createLinearGradient(0,0,0,270);gr.addColorStop(0,'hsl('+h+',80%,78%)');gr.addColorStop(1,'hsl('+((h+60)%360)+',70%,55%)');g.fillStyle=gr;g.fillRect(0,0,640,270);
 g.fillStyle='rgba(255,255,255,.45)';for(let k=0;k<14;k++){g.beginPath();g.arc((k*97+t*18)%660,230-((k*53+t*25)%230),5+k%4*3,0,7);g.fill();}
 g.fillStyle='hsl('+((h+200)%360)+',45%,42%)';g.beginPath();g.moveTo(0,270);for(let x=0;x<=640;x+=80)g.quadraticCurveTo(x+40,190+((x/80+i)%3)*14,x+80,232);g.lineTo(640,270);g.fill();
 const xs=[490,160,325];s.st.cast.forEach((n,k)=>{if(k<2||i>=16)toon2d(g,xs[k],160,n===who?1.05:.85,['#38d6c0','#ffb3da','#9fd36a'][k],n===who,t);});
 g.direction='rtl';g.textAlign='center';g.fillStyle='rgba(255,255,255,.94)';g.fillRect(20,8,600,66);g.fillStyle='#2a0f3d';g.font='700 23px Rubik,Arial';wrap(g,who+': '+text,320,36,570,27);
 g.font='700 15px Rubik,Arial';g.fillStyle='#fff';g.fillText(s.st.title,320,262);return {s,i,who,text};}
const cinemaBase=P.cinema;P.cinema=()=>{cinemaBase();const scr=scene.children.find(m=>m.geometry&&m.geometry.parameters&&m.geometry.parameters.width===14);
 const c=document.createElement('canvas');c.width=640;c.height=270;const g=c.getContext('2d'),tx=srgb(new THREE.CanvasTexture(c));let last=0;if(!P.video.src)scr.material.map=tx;
 anims.push(t=>{if(P.video.src&&!P.video.paused)return;if(scr.material.map!==tx){scr.material.map=tx;scr.material.needsUpdate=true;}if(t-last<.1)return;last=t;const f=drawFilm(g,t);tx.needsUpdate=true;
   if(seated){const id='c'+f.s.slot+'.'+f.i;if(spoken!==id){spoken=id;say(f.who,f.text,f.s.st.cast);}stat('🎬 '+f.who+': '+f.text);}else if(spoken[0]==='c'){spoken='';hush();stat('');}});};
Object.assign(P,{
 theater(){scene.background=col('#1a0a22');room(30,28,tex('wood','#6a3a2a',8,7),'#5a1a3a');box(scene,18,1.2,8,tex('wood','#a8703a',6,3),0,.6,-9);solids.push([-9.3,9.3,-14,-4.7]);
  [-1,1].forEach(q=>{for(let i=0;i<5;i++)cyl(scene,.7,.7,8,i%2?'#a8102e':'#c8183a',q*(9.5+i*.7),4,-9-(i%2)*.4);});box(scene,26,1.4,1,'#a8102e',0,8.3,-9);box(scene,18,6,.2,glow('#7fb8ff'),0,4.2,-13.7);[[-6,'#2f7d3a'],[6,'#3d9446']].forEach(([x,c])=>{cyl(scene,.3,.4,2,'#6b4428',x,2.2,-12);ball(scene,1.4,c,x,4,-12);});
  lamp(0,6,-6,'#fff0c0',1.3,20);lamp(-8,5,4,'#ffb070',.5,16);sign(scene,'תאטרון אריאל',0,9.6,-12,'#c2417f',10);
  [-.5,2.5,5.5,8.5].forEach(z=>[-7,-4.2,-1.4,1.4,4.2,7].forEach(x=>{box(scene,1.6,.5,1.1,'#c8183a',x,.45,z);box(scene,1.6,1.2,.3,'#a8102e',x,1.15,z+.65);spot(x,z-.2,1.1,'לשבת',()=>sit(x,z));}));door(11,11.5);
  const looks=[['#3a2418','long','#ff5fae'],['#222233','short','#3fbf5f']];const actors=looks.map(([hair,style,shirt],i)=>{const v=person({body:'#ffd0a8',hair,style,eyes:'#3b2116',shirt,pants:'#333366',acc:'crown'});if(i)v.children.forEach(()=>{});scene.add(v);return v;});const k=kaur('#9fd36a');k.scale.setScalar(.9);scene.add(k);actors.push(k);
  anims.push(t=>{const s=now2(theaSlot()),i=Math.min(29,Math.floor(s.ms/LINE)),[who,text]=s.st.lines[i];actors.forEach((v,n)=>{const talk=s.st.cast[n]===who;v.visible=n<2||i>=16;v.position.set([-4,4,0][n]+Math.sin(t*.5+n*2+i)*1.2,1.2+(talk?Math.abs(Math.sin(t*6))*.25:0),-8+(talk?1.5:0));v.rotation.y=talk?0:(n===0?.7:-.7);if(v.userData.arms){v.userData.arms[0].rotation.z=talk?-.8-Math.sin(t*5)*.6:-.1;v.userData.arms[1].rotation.z=talk?.8+Math.sin(t*4)*.6:.1;}});
   const id='t'+s.slot+'.'+i;if(spoken!==id){spoken=id;say(who,text,s.st.cast);}stat('🎭 '+who+': '+text);});}
});
let annC=null,annT=null,annTimer;
function announce(title,where,k){const a=$('ann');a.innerHTML='';el('div',title,a).style.fontSize='22px';el('small','כדי לצפות לכו ל'+where,a);const r=el('div',null,a,'row');r.style.justifyContent='center';btn(r,'ללכת',()=>{a.hidden=true;hub='city';goto(k,place);},'go');btn(r,'אחר כך',()=>a.hidden=true);a.hidden=false;clearTimeout(annTimer);annTimer=setTimeout(()=>a.hidden=true,9000);}
/* ---------- calm background music, made in the browser ---------- */
let bg=null,bgNext=0;
function calm(){if(!bg)return;const quiet=S.bgm===false||partyHere()||dance>0||place==='theater'||place==='menora'||(place==='cinema'&&seated)||!$('player').hidden||document.hidden;if(quiet||bg.currentTime<bgNext)return;bgNext=bg.currentTime+2.4;
 const N=[262,294,330,392,440,523,587];[0,.8,1.6].forEach((d,i)=>{const o=bg.createOscillator(),g=bg.createGain(),at=bg.currentTime+d;o.type='sine';o.frequency.value=N[Math.random()*7|0]/(i?1:2);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.045,at+.4);g.gain.linearRampToValueAtTime(0,at+2.6);o.connect(g);g.connect(bg.destination);o.start(at);o.stop(at+2.7);});}
addEventListener('pointerdown',()=>{try{bg=bg||new (window.AudioContext||window.webkitAudioContext)();bg.resume();}catch(e){}});
function extraTick(){calm();worldTick();if(gateOpen())return;const c=cineSlot(),h=theaSlot();if(c!==annC){annC=c;if(!game&&place!=='cinema')announce('🎬 סרט!!!','קולנוע','cinema');}else if(h!==annT){annT=h;if(!game&&place!=='theater')announce('🎭 הצגה!!!','תאטרון','theater');}}
function tone(f,d=.5){try{bg=bg||new (window.AudioContext||window.webkitAudioContext)();bg.resume();const o=bg.createOscillator(),g=bg.createGain(),at=bg.currentTime;o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(.2,at);g.gain.exponentialRampToValueAtTime(.001,at+d);o.connect(g);g.connect(bg.destination);o.start(at);o.stop(at+d);}catch(e){}}
/* ---------- safari ---------- */
const Q=(n,c,o,f)=>({n,c,o,f}),B=(n,c,o,f)=>({n,c,o:Object.assign({bird:1},o),f});
const SAF=[Q('אריה','#d8a24a',{mane:'#8a5a22'},'חי בלהקה, והזכר בעל רעמה.'),Q('נמר','#e0a93a',{spots:'#2a1a0a'},'מטפס מצוין על עצים.'),Q('טיגריס','#f08a20',{stripes:'#1a1a1a'},'החתול הגדול ביותר, ושוחה היטב.'),Q('ברדלס','#e8c060',{spots:'#222222',legs:1.3},'החיה היבשתית המהירה ביותר.'),Q('פיל','#8d949c',{s:1.9,trunk:1,ears:2.4},'בעל החיים היבשתי הגדול ביותר.'),Q('ג\'ירפה','#e8b84a',{spots:'#8a5a22',neck:3,legs:1.8},'החיה הגבוהה ביותר.'),Q('זברה','#f4f4f4',{stripes:'#1a1a1a'},'לכל זברה דוגמת פסים משלה.'),Q('קרנף','#8a8a86',{horn:1,s:1.5},'הקרן שלו עשויה כמו ציפורניים.'),Q('היפופוטם','#8a6a7a',{s:1.6,legs:.6},'מבלה את רוב היום במים.'),Q('תאו','#4a3a32',{horns:1,s:1.3},'חי בעדרים גדולים.'),Q('צבי','#c98d4a',{horns:1,s:.8,legs:1.3},'קופץ ורץ מהר. סמל ישראלי.'),Q('יעל','#a8865a',{horns:2},'מטפס על צוקים במדבר יהודה.'),Q('אייל','#9a6a3a',{antlers:1,legs:1.3},'הזכר מחליף קרניים כל שנה.'),Q('גמל','#c9a060',{hump:1,neck:1.5,legs:1.5},'אוגר שומן בדבשת.'),Q('סוס','#7a4a2a',{mane:'#2a1a10',legs:1.3},'יכול לנמנם בעמידה.'),Q('חמור','#8a8a8a',{ears:1.8},'חזק ובעל זיכרון טוב.'),Q('פרה','#f4f4f4',{spots:'#222222',horns:1,s:1.3},'יש לה קיבה בעלת ארבעה חלקים.'),Q('כבשה','#f0ebe0',{fluffy:1,s:.9},'הצמר שלה גדל כל הזמן.'),Q('חזיר בר','#5a4a3a',{tusk:1,legs:.7},'בעל חוש ריח חד.'),Q('זאב','#7a7a80',{},'חי בלהקה ומיילל.'),Q('שועל','#e0701e',{s:.75,bushy:1},'משתמש בזנב לשיווי משקל.'),Q('דוב חום','#6b4428',{s:1.5,legs:.8},'ישן הרבה בחורף.'),Q('פנדה','#f4f4f4',{dark:'#161616',s:1.2},'אוכלת בעיקר במבוק.'),Q('קואלה','#9aa0a8',{ears:2,s:.7,legs:.6},'ישנה רוב היום.'),Q('קנגורו','#b8804a',{legs:1.2,neck:.8,bushy:1},'נושאת את הגור בכיס.'),Q('קוף','#7a5230',{s:.7,ears:1.5},'חכם ומשתמש בכלים.'),Q('גורילה','#2c2c30',{s:1.3},'הקוף הגדול ביותר.'),Q('קוף עצלן','#9a8a6a',{s:.8,legs:.7},'זז לאט מאוד.'),Q('דביבון','#80808a',{s:.6,stripes:'#222222'},'שוטף אוכל בכפותיו.'),Q('ארנבת','#c8b090',{ears:3,s:.5},'אוזניה עוזרות לה להתקרר.'),Q('קיפוד','#6a5238',{spikes:1,s:.55,legs:.4},'מתגלגל לכדור כשהוא בסכנה.'),Q('סנאי','#b85a2a',{s:.45,bushy:1},'טומן אגוזים לחורף.'),Q('תנין','#4a6a3a',{legs:.35,long:1.8},'קיים מאז תקופת הדינוזאורים.'),Q('צב יבשה','#7a7a3a',{shell:'#5a6a2a',legs:.4},'יכול לחיות עשרות שנים.'),
 B('יען','#2a2a30',{legs:2.6,neck:2.4,s:1.3},'העוף הגדול ביותר, לא עף.'),B('פלמינגו','#ff7aa8',{legs:2.4,neck:2},'צבעו מגיע מהמזון.'),B('טווס','#1668c4',{fan:1},'הזכר פורש זנב צבעוני.'),B('תוכי','#2fbf5f',{wing:'#e8413c'},'יכול לחקות דיבור.'),B('טוקאן','#161616',{beak:3,bc:'#ff9d1a'},'בעל מקור ענק וקל.'),B('נשר','#6a5238',{s:1.3,fly:1,head:'#e8d8c0'},'דואה גבוה מאוד.'),B('עיט','#4a3420',{fly:1,head:'#ffffff'},'רואה טרף ממרחק רב.'),B('ינשוף','#9a7a4a',{eyes:2,s:.9},'מסובב את הראש כמעט לגמרי.'),B('דוכיפת','#e0904a',{wing:'#222222',crest:1,s:.6},'הציפור הלאומית של ישראל.'),B('יונה','#9aa8b8',{s:.55,fly:1},'יודעת למצוא את הדרך הביתה.'),B('חסידה','#f4f4f4',{legs:2.2,neck:1.6,wing:'#161616'},'נודדת דרך ישראל.'),B('שקנאי','#f8f4ea',{beak:3,bc:'#ffb040',s:1.2},'אוסף דגים בכיס שבמקורו.'),B('ברבור','#ffffff',{neck:2,legs:.3},'שוחה באצילות.'),B('ברווז','#c8a028',{s:.6,legs:.4},'נוצותיו דוחות מים.'),B('תרנגול','#c8502a',{crest:1,s:.7},'קורא עם שחר.'),B('קולibri','#1fc8a8',{s:.35,fly:1,beak:3},'יכול לעוף לאחור.')];
SAF[SAF.length-1].n='יונק הדבש';
function beast(a){const g=new THREE.Group(),o=a.o,c=a.c,b=(r,x,y,z,sx=1,sy=1,sz=1,m=c)=>{const q=ball(g,r,m,x,y,z);q.scale.set(sx,sy,sz);return q;},eye=(x,y,z,r=.07)=>[-z,z].forEach(q=>{b(r*1.4,x,y,q,1,1,1,'#ffffff');b(r*.8,x+r,y,q*1.08,1,1,1,'#111111');});
 if(o.bird){const L=(o.legs||1)*.6,by=L+.55,nk=(o.neck||.5)*.6;[-.18,.18].forEach(z=>cyl(g,.05,.05,L,'#e8a030',0,L/2,z));b(.6,0,by,0,1.3,.9,.8);[-1,1].forEach(q=>{const w=b(.45,-.1,by+.05,q*.5,1.2,.7,.2,o.wing||c);if(o.fly)g.userData.w=(g.userData.w||[]).concat([[w,q]]);});
  const n=cyl(g,.12,.15,nk,c,.6,by+nk/2,0);n.rotation.z=-.3;const hx=.6+nk*.16,hy=by+nk+.15;b(.3,hx,hy,0,1,1,1,o.head||c);eye(hx+.16,hy+.08,.19*(o.eyes?1:.9),o.eyes?.1:.05);const bk=cyl(g,0,.11,.3*(o.beak||1),o.bc||'#ffb020',hx+.3+.15*(o.beak||1),hy-.04,0);bk.rotation.z=-Math.PI/2;b(.3,-.85,by,0,1.5,.3,.7);
  if(o.crest)[0,1,2].forEach(i=>b(.09,hx-.1+i*.1,hy+.33,0,1,2,.6,'#e8413c'));if(o.fan)for(let i=-6;i<=6;i++){const an=i*.22;const f=b(.16,-.8,by+Math.cos(an)*1.4,Math.sin(an)*1.4,.3,3,1,'#2fa86a');f.rotation.x=an;b(.14,-.72,by+Math.cos(an)*1.7,Math.sin(an)*1.7,.5,1,1,'#1fc8d8');}}
 else{const L=(o.legs||1)*.8,ln=o.long||1,by=L+.5,nk=(o.neck||.45),dk=o.dark||c;[[.55,.33],[.55,-.33],[-.55,.33],[-.55,-.33]].forEach(([x,z])=>{cyl(g,.14,.12,L+.2,dk,x*ln,(L+.2)/2,z);b(.15,x*ln,.08,z,1.2,.6,1,dk);});
  b(.65,0,by,0,1.6*ln,.95,.85);const hx=.95*ln+nk*.35,hy=by+nk*.75+.15;const n=cyl(g,.2,.28,nk*1.1,c,.8*ln+nk*.15,by+nk*.38,0);n.rotation.z=-.45;b(.42,hx,hy,0,1.1,1,.9);b(.24,hx+.38,hy-.12,0,1.2,.85,1);b(.09,hx+.65,hy-.1,0,1,1,1,'#222222');eye(hx+.26,hy+.14,.24);
  const er=o.ears||1;[-.28,.28].forEach(z=>{const e=b(.14,hx-.08,hy+.36+(er>2?.3:0),z*(er>2?.7:1.2),.5,er>2?2.6:er,er===2.4?1.6:.8,dk);});
  const t=cyl(g,o.bushy?.22:.06,.04,.9,dk,-1.1*ln,by+.05,0);t.rotation.z=1;
  if(o.mane){const m=mesh(g,new THREE.TorusGeometry(.42,.2,10,24),o.mane,hx-.16,hy,0);m.rotation.y=Math.PI/2;}
  if(o.spots)for(let i=0;i<22;i++){const u=(i%6-2.5)*.33,an=i*2.4;b(.11,u*ln,by+Math.abs(Math.sin(an))*.55*Math.sqrt(1-u*u*.7),Math.cos(an)*.53*Math.sqrt(1-u*u*.7),1,.6,.6,o.spots);}
  if(o.stripes)[-.6,-.3,0,.3,.6].forEach(u=>{const r=mesh(g,new THREE.TorusGeometry(.6*Math.sqrt(1-u*u*.8),.045,8,26),o.stripes,u*ln,by,0);r.rotation.y=Math.PI/2;r.scale.x=.9;});
  if(o.trunk){for(let i=0;i<7;i++)b(.2-i*.018,hx+.55+Math.sin(i*.4)*.15,hy-.2-i*.22,0);[-.2,.2].forEach(z=>{const k=cyl(g,0,.07,.7,'#fff6e0',hx+.55,hy-.5,z);k.rotation.z=-2.2;});}
  if(o.horn){const k=cyl(g,0,.12,.55,'#e8e0d0',hx+.55,hy+.22,0);k.rotation.z=-.4;}
  if(o.horns)[-.2,.2].forEach(z=>{const k=cyl(g,0,.09,.6*o.horns,'#d8cdb0',hx-.05-(o.horns-1)*.2,hy+.55,z);k.rotation.z=.35*o.horns;});
  if(o.antlers)[-.25,.25].forEach(z=>{cyl(g,.04,.06,.9,'#d8c8a0',hx,hy+.75,z);[.6,.95].forEach(y=>{const k=cyl(g,.02,.04,.45,'#d8c8a0',hx+.15,hy+y,z);k.rotation.z=-.9;});});
  if(o.tusk)[-.15,.15].forEach(z=>{const k=cyl(g,0,.05,.3,'#fff6e0',hx+.55,hy-.15,z);k.rotation.z=-.4;});
  if(o.hump)b(.45,-.1,by+.65,0,1,.9,.8);if(o.fluffy)for(let i=0;i<26;i++){const an=i*2.4,u=(i/13)-1;b(.27,u*.85,by+Math.cos(an)*.45,Math.sin(an)*.45);}
  if(o.spikes)for(let i=0;i<34;i++){const an=i*2.4,u=(i%9-4)*.2,v=new THREE.Vector3(u,Math.abs(Math.cos(an))+.2,Math.sin(an)).normalize();const k=cyl(g,0,.07,.4,'#3a2a18',v.x*.9,by+v.y*.65,v.z*.6);k.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v);}
  if(o.shell)b(.8,0,by+.2,0,1.2,.8,1,o.shell);}
 g.scale.setScalar(o.s||1);return g;}
P.safari=()=>{sky();scene.fog=new THREE.Fog(col('#d9788a'),60,170);box(scene,110,.4,100,tex('grass','#b8a850',26,24),0,-.2,-12);bounds=[-50,50,-56,30];
 SAF.forEach((a,i)=>{const x=-42+(i%8)*12,z=12-Math.floor(i/8)*10,v=beast(a);v.position.set(x,0,z);scene.add(v);const air=a.o.fly;
   anims.push(t=>{v.position.set(x+Math.sin(t*.3+i)*1.6,air?2.6+Math.sin(t+i)*.5:0,z);v.rotation.y=Math.cos(t*.3+i)>0?0:Math.PI;(v.userData.w||[]).forEach(([w,q])=>{w.rotation.x=q*Math.sin(t*9)*.7;w.position.z=q*(.6+Math.abs(Math.sin(t*9))*.15);w.scale.z=1.4;});});
   sign(scene,a.n,x,(a.o.s>1.4||a.o.neck>1.5?5.4:3.6),z-1,'#6a4a1a',3);spot(x,z+2,4,'🔎 '+a.n,()=>{const p=panel('🦁 '+a.n);el('p',a.f,p).style.fontSize='18px';});});
 for(let i=0;i<26;i++){const x=-52+(i*37)%104,z=i%2?-58:(i%4?-50:28);cyl(scene,.3,.45,4,'#7a5a3a',x,2,z);ball(scene,2.4,'#6a8a3a',x,4.6,z).scale.y=.4;}
 sign(scene,'ספארי אריאל',0,9,22,'#8a5a1a',11);back(0,27,'חזרה','city');};
/* ---------- school library ---------- */
Object.assign(SUBJ,{geo:['גאוגרפיה','ישראל נמצאת ביבשת אסיה. בירת צרפת היא פריז, בירת יפן טוקיו, בירת אנגליה לונדון. הנקודה הנמוכה ביבשה היא ים המלח.',()=>pickN([['בירת צרפת','פריז',['לונדון','רומא','טוקיו']],['בירת יפן','טוקיו',['פריז','בייג\'ינג','דובאי']],['באיזו יבשת ישראל?','אסיה',['אירופה','אפריקה','אמריקה']],['הנקודה הנמוכה ביבשה','ים המלח',['החרמון','הכנרת','הנגב']],['בירת אנגליה','לונדון',['פריז','ברלין','מדריד']]])],
 space:['חלל','השמש היא כוכב. כדור הארץ מקיף אותה בשנה אחת. הירח מקיף את כדור הארץ. צדק הוא כוכב הלכת הגדול ביותר.',()=>pickN([['מה היא השמש?','כוכב',['כוכב לכת','ירח','ענן']],['כוכב הלכת הגדול ביותר','צדק',['מאדים','נוגה','כדור הארץ']],['מה מקיף את כדור הארץ?','הירח',['השמש','מאדים','צדק']],['כמה זמן להקיף את השמש?','שנה',['יום','שבוע','חודש']],['איזה כוכב לכת אדום?','מאדים',['צדק','נוגה','אורנוס']]])],
 body:['גוף האדם','הלב מזרים דם. הריאות מכניסות אוויר. המוח שולט בגוף. העצמות מחזיקות את הגוף.',()=>pickN([['מה מזרים דם?','הלב',['הריאות','הקיבה','העור']],['במה נושמים?','ריאות',['לב','כבד','מוח']],['מה שולט בגוף?','המוח',['הלב','העצם','השריר']],['מה מחזיק את הגוף?','עצמות',['שיער','ציפורניים','דם']],['איפה מתעכל אוכל?','בקיבה',['בלב','בריאות','באוזן']]])],
 money:['כסף וחשבון','כשקונים, מחסרים את המחיר מהכסף שיש. אם יש 10 מונים וקונים ב־3, נשארים 7.',()=>[...Array(5)].map(()=>{const a=10+Math.random()*20|0,b=1+Math.random()*9|0;return ['יש '+a+' מונים, קנו ב־'+b+'. כמה נשאר?',String(a-b),[String(a+b),String(a-b+1),String(a-b-2)]];})]});
const schoolBase=P.school;P.school=()=>{schoolBase();box(scene,8,3,1,'#6d4a35',-22,1.5,-3);RB.forEach((c,i)=>box(scene,.7,1,.3,c,-25+i,1.6,-2.4));solids.push([-26.3,-17.7,-3.8,-2.3]);sign(scene,'ספרייה',-22,4.6,-3,'#2f9e77',5);
 spot(-22,0,3.4,'📚 ללמוד בספרייה',()=>{const p=panel('📚 מה לומדים היום?');const r=el('div',null,p,'row');Object.entries(SUBJ).forEach(([k,[n]])=>btn(r,n,()=>lesson(k),'go'));});};
/* ---------- attractions abroad and at the hotel ---------- */
const TRIP={paris:['קרואסון','מגדל קטן','מה מפורסם בפריז?','מגדל אייפל',['ביג בן','פירמידות','פסל החירות']],newyork:['בייגל','פסל קטן','איזה פסל מפורסם בניו יורק?','פסל החירות',['הספינקס','דוד','בת הים']],tokyo:['סושי ירקות','מניפה','באיזו מדינה טוקיו?','יפן',['סין','תאילנד','קוריאה']],london:['צ\'יפס','אוטובוס קטן','מה שם השעון המפורסם?','ביג בן',['ביג ג\'ק','טיק טאק','הזקן']],dubai:['תמרים','גמל קטן','איזה מבנה גבוה בדובאי?','בורג\' חליפה',['אמפייר סטייט','אייפל','פיזה']]};
Object.entries(TRIP).forEach(([k,[food,souv,q,a,wrong]])=>{const base=P[k];P[k]=()=>{base();
 const booth=(x,z,c,n,f)=>{box(scene,3,1.2,1.6,c,x,.6,z);cyl(scene,0,2.2,1.2,c,x,3.4,z);cyl(scene,.08,.08,2,'#ffffff',x,2.2,z);sign(scene,n,x,4.8,z,c,4);solids.push([x-1.7,x+1.7,z-1,z+1]);spot(x,z+2.2,2.4,n,f);};
 booth(-20,11,'#c8102e','🍽️ '+food,()=>{if(pay(1))toast('בתאבון! '+food);});
 booth(-10,13,'#8a6bff','🎁 מזכרת',()=>{S.souv=S.souv||[];if(S.souv.includes(k)){toast('כבר יש לך: '+S.souv.length+' מזכרות');return;}if(pay(2)){S.souv.push(k);save();toast('קיבלת '+souv+'! יש לך '+S.souv.length+' מתוך 5');}});
 booth(10,13,'#2b6fd0','❓ חידון',()=>{const p=panel('❓ '+q);const r=el('div',null,p,'row');pickN([a,...wrong]).forEach(o=>btn(r,o,()=>{if(o!==a){toast('נסו שוב');return;}close();S.quiz=S.quiz||{};if(S.quiz[k]!==dayStr(new Date())){S.quiz[k]=dayStr(new Date());S.money+=3;save();hud();toast('נכון! 3 מונים');}else toast('נכון!');}));});
 booth(20,11,'#2f9e77','📸 צילום',()=>{upload(false);});
 /* balloon */ const bx=-24,bz=0;ball(scene,2.4,'#ff5fae',bx,8,bz);box(scene,1.6,1,1.6,'#8a5a33',bx,4.4,bz);[-.6,.6].forEach(d=>cyl(scene,.04,.04,2,'#555555',bx+d,5.6,bz));
 ridePt([[bx,0,bz+3],[bx,14,bz+3],[0,20,-4],[18,14,6],[bx+2,6,bz+6],[bx,0,bz+3]],16,'🎈 טיסה בכדור פורח',bx,bz+3);
 /* carousel */ const cx=24,cz=0;cyl(scene,3.6,3.8,.3,'#ffd45e',cx,.15,cz);cyl(scene,.3,.3,4,gloss('#e0b84a'),cx,2,cz);cyl(scene,0,4.2,1.6,'#ff5fae',cx,4.6,cz);const cp2=[];for(let i=0;i<=24;i++){const an=i*Math.PI/6;cp2.push([cx+Math.sin(an)*2.8,1+Math.sin(an*3)*.3,cz+Math.cos(an)*2.8]);}cp2.push([cx,0,cz+5.5]);ridePt(cp2,11,'🎠 קרוסלה',cx,cz+5.5);
};});
function piano(){const p=panel('🎹 הפסנתר של המלון');const r=el('div',null,p,'row');r.style.direction='ltr';['דו','רה','מי','פה','סול','לה','סי','דו'].forEach((n,i)=>{const b=btn(r,n,()=>{},'');b.onclick=null;b.onpointerdown=()=>tone([262,294,330,349,392,440,494,523][i],.8);b.style.height='90px';b.style.background=i%2?'#ffd6ea':'#ffffff';});}
function bowling(){let left=10,tries=0;const p=panel('🎳 באולינג');(function draw(){while(p.children.length>1)p.lastChild.remove();el('h3','פינים: '+'🎳'.repeat(left)+'   זריקה '+(tries+1)+' מתוך 3',p);const r=el('div',null,p,'row');['↖ שמאל','⬆ אמצע','↗ ימין'].forEach(n=>btn(r,n,()=>{left-=Math.min(left,2+Math.random()*7|0);tries++;if(!left){S.money+=3;save();hud();el('h3','סטרייק! 3 מונים 🎉',p);r.remove();}else if(tries>=3){el('h3','נשארו '+left+' פינים. נסו שוב!',p);r.remove();btn(p,'שוב',bowling,'go');}else draw();},'go'));})();}
P.resort=()=>{scene.background=col('#f3e0ee');room(44,28,tex('tile','#efd8e8',11,7),'#c9a8e8');[-12,12].forEach(x=>lamp(x,5,0,'#ffe8d0',.6,24));sign(scene,'אטרקציות המלון',0,5.6,-13.5,'#c2417f',11);
 const st=(x,z,c,n,f)=>{box(scene,4,1.2,2,c,x,.6,z);sign(scene,n,x,3.6,z,c,5);solids.push([x-2.2,x+2.2,z-1.2,z+1.2]);spot(x,z+2.6,2.8,n,f);};
 st(-15,-8,'#1b1420','🎹 פסנתר',piano);for(let i=0;i<8;i++)box(scene,.35,.06,.9,'#ffffff',-16.6+i*.45,1.24,-7.8);
 st(-5,-8,'#2b6fd0','🎳 באולינג',bowling);st(5,-8,'#7b4dd6','🕹️ חדר משחקים',()=>goto('games','resort'));st(15,-8,'#ff8fc0','💆 ספא',()=>{toast('איזה פינוק! 🫧');for(let i=0;i<40;i++){const b=ball(scene,.2+Math.random()*.3,glass,15+Math.random()*4-2,1,-6+Math.random()*3);let y=1;anims.push(()=>{if(y<9)b.position.y=(y+=.02+i*.001);else b.visible=false;});}});
 st(-15,3,'#ff9d3d','🎤 קריוקי',()=>goto('stage','resort'));st(15,3,'#2f9e77','🍹 בר שייקים',()=>shop('shake'));
 cyl(scene,3,3,.6,'#3d8bff',0,.3,3);cyl(scene,2.6,2.6,.65,'#222244',0,.32,3);ridePt([[0,1,3],[0,5,3],[0,1,3],[0,7,3],[0,1,3],[0,9,3],[0,0,8]],7,'🤸 לקפוץ בטרמפולינה',0,7);
 water(-14,10,8,4);water(14,10,8,4);back(0,12.5,'חזרה ללובי','hotel');};
const hotelBase2=P.hotel;P.hotel=()=>{hotelBase2();back(-9,7,'לאטרקציות','resort');sign(scene,'🎹 אטרקציות',-9,3.6,7,'#7b4dd6',5);};
/* ---------- endless sea ---------- */
const seaBase=P.sea;P.sea=()=>{seaBase();bounds=[-1e5,1e5,-1e5,1e5];const sb=[];
 const near=(o,r)=>{const dx=o.position.x-me.position.x,dz=o.position.z-me.position.z;if(Math.hypot(dx,dz)>r){const an=Math.random()*7,d=18+Math.random()*(r-22);o.position.x=me.position.x+Math.sin(an)*d;o.position.z=me.position.z+Math.cos(an)*d;return true;}return false;};
 SEA.flatMap(x=>x[1]).forEach(([n,type,c,sz],i)=>{const a=animal(type,c);a.scale.setScalar(sz*.8);scene.add(a);a.position.set(Math.sin(i*2.4)*(10+i),-3-(i*2.3)%9,-10+Math.cos(i*2.4)*(10+i));anims.push(()=>{a.position.x+=(i%2?1:-1)*.02;a.rotation.y=i%2?0:Math.PI;near(a,55);});});
 const chests=[...Array(7)].map((_,i)=>{const m=new THREE.Group();box(m,2,1.1,1.3,'#8a5a33',0,0,0);const lid=box(m,2.1,.4,1.4,gloss('#ffd45e'),0,.75,0);ball(m,.3,gloss('#ff5fae'),0,1.1,0);m.position.set(Math.sin(i*.9)*(9+i*5),-12.4,3+Math.cos(i*.9)*(9+i*5));const beam=cyl(m,.25,.25,7,new THREE.MeshBasicMaterial({color:col('#fff2a0'),transparent:true,opacity:.3}),0,4.5,0);scene.add(m);return m;});
 const bed=box(scene,240,.2,240,'#c8b47a',0,-14.1,0);const surf=scene.children.filter(o=>o.geometry&&o.geometry.parameters&&o.geometry.parameters.width===400);
 const old=game;game={k:'sea',tick(dt,t){old.tick(dt,t);bed.position.x=me.position.x;bed.position.z=me.position.z;surf.forEach(o=>{o.position.x=me.position.x;o.position.z=me.position.z;});
   chests.forEach(m=>{near(m,70);m.rotation.y+=dt*.5;if(mermaid&&Math.hypot(m.position.x-me.position.x,m.position.y-me.position.y-.6,m.position.z-me.position.z)<2.6){S.money+=10;save();hud();toast('💰 תיבת אוצר! קיבלת 10 מונים');m.position.x+=200;near(m,70);}});
   if(mermaid)stat('🧜 שחו אל קרני האור: בכל תיבה 10 מונים');}};};
/* ---------- twenty more games ---------- */
const prize=(k,msg)=>{record(k);const n=MINI[k][1];S.money+=n;save();hud();const p=panel('🏆 '+(msg||'ניצחת!'));el('h3','הרווחת '+moneyTxt(n),p);btn(p,'לשחק שוב',MINI[k].ui,'go');};
const again=(k,msg)=>{const p=panel(msg);btn(p,'לנסות שוב',MINI[k].ui,'go');};
const grid=(p,cols)=>{const r=el('div',null,p);r.style.cssText='display:grid;gap:6px;justify-content:center;grid-template-columns:repeat('+cols+',64px)';return r;};
const rnd=n=>Math.random()*n|0;
function quizGame(k,title,make,rounds=5){let i=0;(function next(){const [q,a,opts]=make();const p=panel(title+' ('+(i+1)+'/'+rounds+')');el('h3',q,p).style.fontSize='24px';const r=el('div',null,p,'row');pickN(opts).forEach(o=>btn(r,o,()=>{if(o!==a){again(k,'אופס! התשובה: '+a);return;}if(++i>=rounds)prize(k);else next();}));})();}
const UI={
 memory(){const E=['🍓','🐱','⭐','🌈','🍩','🦄'],D=pickN([...E,...E]),p=panel('🃏 זיכרון'),g=grid(p,4);let open=[],done=0;D.forEach(e=>{const b=btn(g,'❔',()=>{if(b.textContent!=='❔'||open.length===2)return;b.textContent=e;open.push(b);if(open.length===2){if(open[0].textContent===open[1].textContent){open=[];if(++done===6)setTimeout(()=>prize('memory'),400);}else setTimeout(()=>{open.forEach(x=>x.textContent='❔');open=[];},800);}});b.style.fontSize='26px';});},
 simon(){const C=['🔴','🔵','🟢','🟡'],seq=[];let pos=0,busy=true;const p=panel('🎵 זוכרים את הצבעים'),h=el('h3','',p),g=grid(p,4);const bs=C.map((c,i)=>{const b=btn(g,c,()=>{if(busy)return;tone([330,392,494,587][i],.3);if(seq[pos]!==i){again('simon','זה לא הסדר');return;}if(++pos===seq.length){if(seq.length===5)prize('simon');else add();}});b.style.fontSize='28px';return b;});
  function add(){busy=true;pos=0;seq.push(rnd(4));h.textContent='תסתכלו... ('+seq.length+'/5)';seq.forEach((v,n)=>setTimeout(()=>{bs[v].classList.add('on');tone([330,392,494,587][v],.3);setTimeout(()=>{bs[v].classList.remove('on');if(n===seq.length-1){busy=false;h.textContent='עכשיו אתם';}},450);},700*(n+1)));}add();},
 xo(){const b=Array(9).fill(''),p=panel('⭕ איקס עיגול'),g=grid(p,3),W=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];const won=s=>W.some(l=>l.every(i=>b[i]===s));
  const bs=b.map((_,i)=>{const x=btn(g,'·',()=>{if(b[i]||won('X')||won('O'))return;set(i,'X');if(won('X')){prize('xo');return;}const free=b.map((v,j)=>v?-1:j).filter(j=>j>=0);if(!free.length){again('xo','תיקו!');return;}const find=s=>free.find(j=>{b[j]=s;const r=won(s);b[j]='';return r;});let m=find('O');if(m==null&&Math.random()<.6)m=find('X');if(m==null)m=free[rnd(free.length)];set(m,'O');if(won('O'))setTimeout(()=>again('xo','המחשב ניצח'),500);else if(free.length===1)again('xo','תיקו!');});x.style.fontSize='26px';return x;});function set(i,s){b[i]=s;bs[i].textContent=s==='X'?'❌':'⭕';}},
 rps(){let me2=0,cpu=0;const C=['✊','✋','✌️'];(function next(msg){const p=panel('✊ אבן נייר ומספריים');el('h3',(msg||'עד 3 ניצחונות')+'   אני '+me2+' : '+cpu+' מחשב',p);const r=el('div',null,p,'row');C.forEach((c,i)=>btn(r,c,()=>{const j=rnd(3),d=(i-j+3)%3;if(d===1)me2++;if(d===2)cpu++;if(me2===3)prize('rps');else if(cpu===3)again('rps','המחשב ניצח');else next('המחשב בחר '+C[j]);}).style.fontSize='30px');})();},
 guess(){const n=1+rnd(50);let t=7,v=25;(function next(msg){const p=panel('🔢 נחשו מספר בין 1 ל־50');el('h3',(msg||'')+' נשארו '+t+' ניחושים. הניחוש: '+v,p);const r=el('div',null,p,'row');r.style.direction='ltr';[-10,-1,1,10].forEach(d=>btn(r,(d>0?'+':'')+d,()=>{v=Math.max(1,Math.min(50,v+d));next(msg);}));btn(r,'לנחש',()=>{if(v===n)prize('guess');else if(--t===0)again('guess','המספר היה '+n);else next(v<n?'יותר גבוה!':'יותר נמוך!');},'go');})();},
 mole(){const p=panel('🐹 תפסו את הכעור'),h=el('h3','',p),g=grid(p,3);let score=0,left=25,at=-1;const bs=[...Array(9)].map((_,i)=>{const b=btn(g,'',()=>{if(i===at){score++;at=-1;b.textContent='💥';}});b.style.cssText='height:52px;font-size:26px';return b;});
  const id=setInterval(()=>{if(!g.isConnected){clearInterval(id);return;}left-=.8;bs.forEach(b=>b.textContent='');at=rnd(9);bs[at].textContent='👾';h.textContent='תפסתם '+score+' מתוך 12   ⏱ '+Math.ceil(left);if(score>=12){clearInterval(id);prize('mole');}else if(left<=0){clearInterval(id);again('mole','הזמן נגמר');}},800);},
 math(){quizGame('math','➕ תרגילי בזק',()=>{const a=2+rnd(20),b=2+rnd(20);return [a+' + '+b,String(a+b),[a+b,a+b+1,a+b-2,a+b+10].map(String)];},6);},
 scramble(){const W=['כעור','לווייתן','קולנוע','בריכה','סקוויש','ארמון','דולפין','שקיעה','מגלשה','חתלתול'];quizGame('scramble','🔤 איזו מילה מתבלבלת כאן?',()=>{const w=W[rnd(W.length)];return [pickN([...w]).join(' · '),w,[w,...pickN(W.filter(x=>x!==w)).slice(0,3)]];});},
 react(){let go=false,t0=0,tm;const p=panel('⚡ מהירות תגובה'),h=el('h3','חכו לירוק ואז לחצו!',p);const b=btn(p,'🔴',()=>{clearTimeout(tm);if(!go){again('react','מוקדם מדי!');return;}const ms=Date.now()-t0;if(ms<700)prize('react',ms+' אלפיות שנייה!');else again('react',ms+' אלפיות. נסו מהר יותר');});b.style.cssText='font-size:60px;width:100%';tm=setTimeout(()=>{if(b.isConnected){go=true;t0=Date.now();b.textContent='🟢';}},1500+rnd(2500));},
 odd(){const P2=[['🐱','🐶'],['🍎','🍅'],['🌕','🌝'],['🐟','🐠'],['💚','💙'],['⭐','🌟']];let n=0;(function next(){const [a,o]=P2[n],w=rnd(15),p=panel('🔍 מצאו את השונה ('+(n+1)+'/5)'),g=grid(p,5);for(let i=0;i<15;i++)btn(g,i===w?o:a,()=>{if(i!==w){again('odd','זה לא השונה');return;}if(++n===5)prize('odd');else next();}).style.fontSize='22px';})();},
 puzzle(){const a=[1,2,3,4,5,6,7,8,0];let z=8;for(let i=0;i<40;i++){const m=[z-3,z+3,z%3?z-1:-1,z%3<2?z+1:-1].filter(x=>x>=0&&x<9),j=m[rnd(m.length)];[a[z],a[j]]=[a[j],a[z]];z=j;}(function draw(){const p=panel('🧩 סדרו מ־1 עד 8'),g=grid(p,3);g.style.direction='ltr';a.forEach((v,i)=>btn(g,v?String(v):' ',()=>{const k=a.indexOf(0);if(Math.abs(i%3-k%3)+Math.abs((i/3|0)-(k/3|0))!==1)return;a[k]=v;a[i]=0;if(a.join('')==='123456780')prize('puzzle');else draw();}).style.fontSize='24px');})();},
 count(){const E=['🐠','🍓','⭐','🎈'];quizGame('count','🔢 כמה יש?',()=>{const n=5+rnd(12),e=E[rnd(4)];return [e.repeat(n),String(n),[n,n+1,n-1,n+2].map(String)];});}
};
[['memory','🃏 זיכרון',4],['simon','🎵 זוכרים צבעים',4],['xo','⭕ איקס עיגול',3],['rps','✊ אבן נייר',2],['guess','🔢 נחשו מספר',3],['mole','🐹 תפסו את הכעור',3],['math','➕ תרגילי בזק',3],['scramble','🔤 מילים מבולבלות',3],['react','⚡ תגובה מהירה',2],['odd','🔍 מצאו את השונה',2],['puzzle','🧩 פאזל מספרים',5],['count','🔢 כמה יש',2]].forEach(([k,n,pr])=>{MINI[k]=[n,pr];MINI[k].ui=UI[k];});
function coinsGame(k,bgc,floor,need,time){scene.background=col(bgc);plats=[];plat(0,0,0,40,30,floor);bounds=[-19,19,-14,14];let got=0,left=time;const list=[...Array(need+5)].map((_,i)=>{const high=i%3===2,x=-17+Math.random()*34,z=-12+Math.random()*24;if(high)plat(x,1.3,z,3,3,RB[i%7]);const c=ball(scene,.6,gloss(k==='stars'?'#fff27a':'#ff5fae'),x,high?2.3:1,z);return c;});
 cp=[0,0,0];exit(0,0);game={k,tick(dt){left-=dt;list.forEach(c=>{if(c.visible&&c.position.distanceTo(new THREE.Vector3(me.position.x,me.position.y+1,me.position.z))<1.5){c.visible=false;got++;tone(600+got*30,.2);}});stat(got+' מתוך '+need+'   ⏱ '+Math.ceil(left));if(got>=need)win(k);else if(left<=0)lose(k,'הזמן נגמר!');}};}
function mazeGame(k,n,c){scene.background=col('#d8f0ff');const M=[...Array(n)].map(()=>Array(n).fill(1));(function dig(x,y){M[y][x]=0;pickN([[2,0],[-2,0],[0,2],[0,-2]]).forEach(([a,b])=>{const i=x+a,j=y+b;if(i>0&&j>0&&i<n-1&&j<n-1&&M[j][i]){M[y+b/2][x+a/2]=0;dig(i,j);}});})(1,1);
 const h=(n-1)/2,w=n*1.5+2;box(scene,w*2,.3,w*2,'#e8e0f0',0,-.15,0);bounds=[-w,w,-w,w];M.forEach((row,j)=>row.forEach((v,i)=>{const x=(i-h)*3,z=(j-h)*3;if(v){box(scene,3,2.4,3,c,x,1.2,z);solids.push([x-1.85,x+1.85,z-1.85,z+1.85]);}}));
 cp=[(1-h)*3,0,(1-h)*3];const gx2=(n-2-h)*3,star=ball(scene,.6,gloss('#ffd45e'),gx2,1.5,gx2);let time=0;exit(0,0);game={k,tick(dt){time+=dt;star.position.y=1.6+Math.sin(time*3)*.3;stat('מצאו את הכוכב  ⏱ '+Math.floor(time));if(Math.hypot(me.position.x-gx2,me.position.z-gx2)<2)win(k);}};}
function dodgeGame(k,bgc,n,time){scene.background=col(bgc);plats=[];plat(0,0,0,18,34,'#e8e0f0');bounds=[-8.5,8.5,-16,16];cp=[0,0,10];let left=time,lives=3,hit=0;const bs=[...Array(n)].map((_,i)=>{const b=ball(scene,.9,k==='meteor'?'#c8502a':'#ffffff',0,1,0);b.userData={x:-7+Math.random()*14,o:i*36/n,sp:10+Math.random()*8};return b;});exit(0,0);
 game={k,tick(dt){left-=dt;hit-=dt;bs.forEach(b=>{const u=b.userData;u.o+=u.sp*dt;if(u.o>36){u.o=0;u.x=-7+Math.random()*14;}b.position.set(u.x,1,-18+u.o);if(hit<=0&&Math.hypot(b.position.x-me.position.x,b.position.z-me.position.z)<1.2&&me.position.y<1.4){lives--;hit=1.5;toast('אופס! נשארו '+lives);}});stat('❤ '+lives+'   ⏱ '+Math.ceil(left));if(lives<=0)lose(k,'נפגעתם!');else if(left<=0)win(k);}};}
const MORE={
 obby4:['🌌 מסלול החלל',5,()=>obby('obby4','#0a0a2a','#1a1a5a',['#8a6bff','#5ee0c8'],{gap:2.5,side:1.1,up:.8,w:3,move:2})],
 obby5:['🧊 מסלול הקרח',5,()=>obby('obby5','#cfefff','#3d8bff',['#e8f8ff','#a8dcf8'],{gap:2.7,side:.9,up:1,w:2.8,move:1.5})],
 obby6:['🌈 מסלול הקשת',6,()=>obby('obby6','#ffe8fa','#c9a8ff',RB,{gap:2.8,side:1.2,up:1.1,w:2.6,move:3})],
 stars:['⭐ ציד כוכבים',4,()=>coinsGame('stars','#1a1240','#4a3a7a',18,55)],
 candy:['🍬 אוספים סוכריות',3,()=>coinsGame('candy','#ffd9ee','#c9f0e0',12,35)],
 maze2:['🌀 המבוך הגדול',6,()=>mazeGame('maze2',17,'#8a6bff')],
 meteor:['☄️ מטר אבנים',4,()=>dodgeGame('meteor','#2a1030',12,30)],
 snowball:['❄️ כדורי שלג',4,()=>dodgeGame('snowball','#bfe0ff',14,35)]};
Object.entries(MORE).forEach(([k,[n,pr,f]])=>{MINI[k]=[n,pr];P[k]=f;NAMES[k]=n;});
const gamesBase=P.games;
P.games=()=>{sky();scene.fog=new THREE.Fog(col('#d9788a'),80,200);box(scene,80,.4,56,tex('tile','#d8c4f0',22,15),0,-.2,0);bounds=[-37,37,-24,24];
 Object.keys(MINI).forEach((k,i)=>{const [n,pr]=MINI[k],x=-30+(i%7)*10,z=-17+Math.floor(i/7)*9,c=RB[i%7];mesh(scene,new THREE.TorusGeometry(1.7,.3,12,30,Math.PI),c,x,0,z);sign(scene,n,x,3,z,c,5.6);
  const f=MINI[k].ui||(()=>goto(k,'games'));spot(x,z+1.2,2.2,'לשחק: '+n+' ('+moneyTxt(pr)+')',f,true);});
 sign(scene,'עולם המשחקים',0,9,-23,'#c2417f',14);back(0,21,'חזרה','city');};
const cityBase6=P.city;P.city=()=>{cityBase6();
 [['theater',55,'#c84a6a','#7a102e'],['safari',80,'#d8b86a','#6a4a1a']].forEach(([k,x,c,r])=>{const z=13;if(BUILD[k])BUILD[k](x,z);else{box(scene,9,6,6,tex('plaster',c,3,2),x,3,z);box(scene,9.6,.6,6.6,r,x,6.3,z);box(scene,3,3,.2,'#2a1640',x,1.5,z+3.05);sign(scene,NAMES[k],x,8.2,z+3,r,8);solids.push([x-4.8,x+4.8,z-3.4,z+3.2]);}
  const f=()=>goto(k,'city'),dz=z+4.6;box(scene,2.6,.1,1.2,'#e8b84a',x,.1,dz);spot(x,dz,2.4,'כניסה: '+NAMES[k],f,true);autos.push({x,z:dz,f});DOORS[k]=[x,dz+2.4];});
 const gf=beast(SAF[5]);gf.position.set(73,0,13);scene.add(gf);};
/* ---------- garden, kitchen, studio, creature home, parties, treasure hunt, train, album ---------- */
const count=(k,n=1)=>{S.cnt=S.cnt||{};S.cnt[k]=(S.cnt[k]||0)+n;save();};
const PLANTS={tomato:['עגבנייה','#e8413c'],carrot:['גזר','#ff8a1a'],sunflower:['חמנייה','#ffd45e'],rose:['ורד','#ff2f7d'],eggplant:['חציל','#6b3fa0'],tulip:['צבעוני','#b05cff']};
const GROW=20000;
function plotMenu(i){S.plots=S.plots||{};const q=S.plots[i];
 if(!q){const p=panel('🌱 מה לשתול?');const r=el('div',null,p,'row');Object.entries(PLANTS).forEach(([k,[n]])=>btn(r,n,()=>{S.plots[i]={k,stage:0,at:0};save();close();toast('שתלת '+n+'. עכשיו להשקות 💧');}));return;}
 if(q.stage>=2&&Date.now()-q.at>=GROW){delete S.plots[i];S.money+=1;count('harvest');save();hud();toast('קטפת '+PLANTS[q.k][0]+'! מון אחד');return;}
 if(Date.now()-q.at<GROW){toast('גדל... עוד '+Math.ceil((GROW-(Date.now()-q.at))/1000)+' שניות');return;}
 q.stage++;q.at=Date.now();save();toast('השקית 💧');}
const DISH={'סלט ירקות':['עגבנייה','מלפפון','שמן זית'],'פסטה ברוטב':['פסטה','עגבנייה','בזיליקום'],'פנקייקים':['קמח','ביצה','חלב'],'שקשוקה':['ביצה','עגבנייה','פלפל'],'מרק ירקות':['גזר','תפוח אדמה','בצל']};
function kitchen(){const p=panel('👩‍🍳 המטבח שלי (הכל כשר)');const r=el('div',null,p,'row');Object.keys(DISH).forEach(n=>btn(r,n,()=>cook(n),'go'));}
function cook(n){const need=DISH[n],got=new Set();const ALL=[...new Set(Object.values(DISH).flat())];const opts=pickN([...need,...pickN(ALL.filter(x=>!need.includes(x))).slice(0,4)]);
 const p=panel('מבשלים '+n);el('h3','המתכון: '+need.join(', '),p);const r=el('div',null,p,'row');opts.forEach(o=>{const b=btn(r,o,()=>{if(!need.includes(o)){toast('זה לא במתכון');return;}got.add(o);b.classList.add('on');if(got.size===3){count('cook');const d=panel('🍽️ '+n+' מוכן!');btn(d,'להגיש לחברים',()=>{close();toast(NPC[Math.random()*4|0].name+': יאמי!! 😋');},'go');}});});}
function studio(){const p=panel('🎨 ציירו באצבע');let color='#ff2f7d',down=false;const r=el('div',null,p,'row');['#ff2f7d','#ff9d3d','#ffd45e','#3fbf5f','#3d8bff','#8a6bff','#3a2116','#111111','#ffffff'].forEach(c=>{const b=btn(r,'',()=>color=c,'sw');b.style.background=c;b.setAttribute('aria-label','צבע '+c);});
 const cv2=el('canvas',null,p);cv2.width=420;cv2.height=260;cv2.style.cssText='display:block;margin:6px auto;border:3px solid var(--ink);border-radius:12px;touch-action:none;width:min(100%,270px);height:auto;background:#fff';const g=cv2.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,420,260);g.lineWidth=8;g.lineCap='round';
 const pt=e=>[e.offsetX*420/cv2.clientWidth,e.offsetY*260/cv2.clientHeight];cv2.onpointerdown=e=>{down=true;cv2.setPointerCapture(e.pointerId);const [x,y]=pt(e);g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(x+.1,y);g.stroke();};cv2.onpointermove=e=>{if(!down)return;const [x,y]=pt(e);g.lineTo(x,y);g.stroke();};cv2.onpointerup=cv2.onpointercancel=()=>down=false;
 const r2=el('div',null,p,'row');p.insertBefore(r2,cv2);btn(r2,'🖼️ לתלות בוילה',()=>{S.art=(S.art||[]).concat(cv2.toDataURL('image/jpeg',.6)).slice(-4);count('art');save();close();toast('הציור תלוי בוילה!');},'go');btn(r2,'לנקות',()=>{g.fillStyle='#fff';g.fillRect(0,0,420,260);});}
function hangArt(){(S.art||[]).forEach((u,i)=>{const x=[-11,-4,4,11][i];box(scene,3.4,2.3,.12,gloss('#e0b84a'),x,2.8,-8.75);const t=srgb(new THREE.TextureLoader().load(u));mesh(scene,new THREE.PlaneGeometry(3.1,2),new THREE.MeshBasicMaterial({map:t,toneMapped:false}),x,2.8,-8.66);});}
const KC=[['#38d6c0',0],['#ff8fd0',3],['#ffd45e',3],['#8a6bff',4],['#3d8bff',4],['#9fd36a',5],['#ff9d3d',5],['#e8413c',6],['#ffffff',8],['#2a2a3a',8],['#ff2f7d',10],['#c9a45c',15]];
const KN=['ניצוץ','בלוני','סוכריה','נקודה','פיצפון','גלי','שוקו','מנטה','ענני','כוכבי'];
function adopt(){S.kaurs=S.kaurs||[];const p=panel('👾 לאמץ כעור ('+S.kaurs.length+' מתוך '+KC.length+')');const r=el('div',null,p,'row');KC.forEach(([c,cost],i)=>{const has=S.kaurs.find(k=>k.c===i);const b=btn(r,has?has.n:(cost?moneyTxt(cost):'חינם'),()=>{if(has){nameKaur(i);return;}if(cost&&!pay(cost))return;S.kaurs.push({c:i,n:KN[i%KN.length]});count('kaur');save();goto('kaurhome','kaurhome');adopt();});b.style.background=c;b.style.color=i===9?'#fff':'';});el('p','לוחצים על כעור שאימצת כדי לתת לו שם',p);}
function nameKaur(i){const k=S.kaurs.find(x=>x.c===i),p=panel('איך לקרוא לכעור?');textRow(p,'שם',KN.slice(0,6),v=>{k.n=v.slice(0,14);save();goto('kaurhome','kaurhome');});}
let partyOn=false;
function party(){if(partyOn)return;partyOn=true;count('party');close();const x=me.position.x,z=Math.min(me.position.z,6)-3;
 box(scene,2,1,2,'#ffffff',x,.5,z);cyl(scene,.8,.8,.6,'#ff8fd0',x,1.3,z);cyl(scene,.55,.55,.5,'#fff1d0',x,1.85,z);for(let i=0;i<6;i++){const a=i;cyl(scene,.05,.05,.35,RB[i],x+Math.sin(a)*.4,2.3,z+Math.cos(a)*.4);mesh(scene,new THREE.SphereGeometry(.07,8,6),glow('#ffd45e'),x+Math.sin(a)*.4,2.55,z+Math.cos(a)*.4);}
 for(let i=0;i<24;i++){const b=ball(scene,.45,RB[i%7],x-9+Math.random()*18,3+Math.random()*3,z-4+Math.random()*8),y=b.position.y;b.scale.y=1.25;anims.push(t=>b.position.y=y+Math.sin(t*2+i)*.3);}
 NPC.forEach((n,i)=>{const v=person(n.skin),px=x+[-3,3,-2,2][i],pz=z+[0,0,2.5,2.5][i];v.position.set(px,0,pz);scene.add(v);anims.push(t=>{v.position.y=Math.abs(Math.sin(t*6+i))*.4;v.rotation.y=Math.sin(t*2+i);v.userData.arms[0].rotation.z=-1.8-Math.sin(t*6)*.5;v.userData.arms[1].rotation.z=1.8+Math.sin(t*6)*.5;});});
 const keep=place;music('party');dance=0;notes.length&&toast('🎉 מסיבה!!');curKey=null;}
const HUNT=[['beach','איפה שיש חול, גלים וארמונות'],['cinema','איפה שהכל ורוד ויושבים בחושך'],['school','איפה שלומדים ועושים מבחנים'],['snow','איפה שקר ולבן'],['luna','איפה שגלגל ענק מסתובב'],['mall','איפה שקונים סקווישים'],['safari','איפה שגרים האריה והפיל'],['theater','איפה שיש וילון אדום'],['airport','איפה שממריאים'],['cafe','איפה שריח של עוגה']];
const huntToday=()=>HUNT[(new Date().getDate()*3+new Date().getMonth())%HUNT.length];
function hunt(){const done=S.hunt===dayStr(new Date()),p=panel('🗺️ חפשו את המטמון');el('h3',done?'מצאת את המטמון של היום! מחר רמז חדש':'הרמז של היום: '+huntToday()[1],p);if(!done)el('p','כשמגיעים למקום הנכון מחפשים תיבה נוצצת',p);}
function placeHunt(name){if(name!==huntToday()[0]||S.hunt===dayStr(new Date()))return;const x=Math.max(bounds[0]+1,Math.min(bounds[1]-1,bounds[1]*.6)),z=name==='snow'?12:name==='luna'||name==='safari'?20:Math.min(bounds[3]-2,6);
 const m=new THREE.Group();box(m,1.4,.8,.9,'#8a5a33',0,.4,0);box(m,1.5,.3,1,gloss('#ffd45e'),0,.95,0);const s2=ball(m,.25,gloss('#ff5fae'),0,1.6,0);m.position.set(x,0,z);scene.add(m);anims.push(t=>s2.position.y=1.7+Math.sin(t*4)*.25);
 spot(x,z,3.5,'💎 לפתוח את המטמון',()=>{if(S.hunt===dayStr(new Date()))return;S.hunt=dayStr(new Date());S.money+=10;count('hunt');save();hud();m.visible=false;toast('🎉 מצאת את המטמון! 10 מונים');curKey=null;});}
function album(){const seen=Object.keys(S.seen||{}),c=S.cnt||{};const A=[['🌍','טיילת בכל המדינות',['paris','newyork','tokyo','london','dubai'].every(k=>seen.includes(k))],['🗺️','ביקרת ב־15 מקומות',seen.length>=15],['🌱','קטפת 5 פעמים',c.harvest>=5],['👩‍🍳','בישלת 3 מנות',c.cook>=3],['🎨','ציירת ציור',c.art>=1],['👾','אימצת 3 כעורים',(S.kaurs||[]).length>=3],['🎂','עשית מסיבה',c.party>=1],['💎','מצאת מטמון',c.hunt>=1],['🚂','נסעת ברכבת',c.train>=1],['💰','יש לך 100 מונים',S.money>=100],['🧜','היית במצפה השמיים',seen.includes('sea')],['🔥','רצף של 7 ימים',S.streak>=7],['💼','סיימת 5 עבודות',c.job>=5],['⭐','מצאת 10 כוכבים',(S.star||[]).length>=10],['🏃','תפסת 5 פעמים',c.tag>=5],['🏡','הזמנת חברים לוילה',c.guest>=1],['⏱️','קבעת 3 שיאים',Object.keys(S.rec||{}).length>=3],['🛋️','יש לך 6 רהיטים',S.furn.length>=6]];
 const p=panel('🏅 אלבום ההישגים: '+A.filter(a=>a[2]).length+' מתוך '+A.length);const r=el('div',null,p,'row');A.forEach(([e,n,ok])=>{const d=el('div',(ok?e:'🔒')+' '+n,r,'chip');d.style.opacity=ok?1:.5;});}
const missionsBase=missions;missions=()=>{missionsBase();const r=el('div',null,$('panel'),'row');btn(r,'🗺️ חפש את המטמון',hunt,'go');btn(r,'🏅 אלבום ההישגים',album,'go');};
const STOPS=[['mall','הקניון',16],['cinema','הקולנוע',-16],['school','בית הספר',-39],['airport','שדה התעופה',40],['hotel','המלון',42],['luna','הלונה פארק',-68],['palace','ארמון המים',68],['garden','הגינה',-95]];
function trainCar(){const g=new THREE.Group();[[0,'#e8413c'],[-3.4,'#ffd45e'],[-6.8,'#3d8bff']].forEach(([x,c],i)=>{box(g,3,1.5,1.9,c,x,1.15,0);box(g,3.1,.2,2,'#ffffff',x,2,0);for(let k=-1;k<=1;k++)mesh(g,new THREE.PlaneGeometry(.6,.6),glow('#cfefff'),x+k*.9,1.45,.97);[-1,1].forEach(a=>{const w=cyl(g,.4,.4,2.1,'#222222',x+a,.4,0);w.rotation.x=Math.PI/2;});});cyl(g,.3,.4,1,'#222222',1,2.5,0);return g;}
function trainMenu(){const p=panel('🚂 לאן הרכבת?');const r=el('div',null,p,'row');STOPS.forEach(([k,n,x])=>btn(r,n,()=>{close();const tr=trainCar();scene.add(tr);const from=me.position.x,dir=x>from?1:-1;tr.rotation.y=dir>0?0:Math.PI;tr.position.set(from,0,0);
  anims.push(()=>{if(ride){tr.position.set(me.position.x,me.position.y-2.2,me.position.z);}});ride={curve:new THREE.CatmullRomCurve3([[from,2.2,0],[(from+x)/2,2.2,0],[x,2.2,0]].map(a=>new THREE.Vector3(...a))),t:0,dur:Math.max(3,Math.abs(x-from)/18),done:()=>{count('train');goto(k,'city');toast('הגעתם ל'+n.replace(/^ה/,'')+'!');}};curKey=null;},'go'));}
Object.assign(P,{
 garden(){sky();box(scene,40,.4,30,tex('grass','#5a9a48',10,8),0,-.2,0);bounds=[-18,18,-12,13];
  for(let i=0;i<12;i++){const x=-10.5+(i%4)*7,z=-7+Math.floor(i/4)*5.5;box(scene,4,.25,3,tex('carpet','#6b4428',2,2),x,.12,z);const g=new THREE.Group();g.position.set(x,.2,z);scene.add(g);let sig='';
   anims.push(t=>{const q=(S.plots||{})[i],k=q?q.k+q.stage+(Date.now()-q.at>=GROW):'';if(k!==sig){sig=k;while(g.children.length)g.remove(g.children[0]);if(q)[-1.2,0,1.2].forEach(d=>{if(!q.stage){ball(g,.15,'#8a5a33',d,.05,0);return;}const h=q.stage*.45;cyl(g,.07,.09,h,'#2f7d3a',d,h/2,0);ball(g,.22,'#48b85c',d+.2,h*.5,0).scale.y=.4;if(q.stage>=2&&Date.now()-q.at>=GROW)ball(g,.38,PLANTS[q.k][1],d,h+.2,0);});}g.rotation.z=Math.sin(t*1.5+i)*.02;});
   spot(x,z,2.6,'🌱 לטפל בערוגה',()=>plotMenu(i));}
  for(let x=-18;x<=18;x+=2)box(scene,.3,1.2,.3,'#ffffff',x,.6,-13);sign(scene,'הגינה שלי',0,5,-13,'#2f9e57',8);back(0,12,'חזרה','city');},
 studio(){shopRoom('#efe6dc','#a8d8e8','סטודיו לציור','#2b6fd0');[-7,0,7].forEach((x,i)=>{box(scene,.2,3,.2,'#8a5a33',x-1,1.5,-4);box(scene,.2,3,.2,'#8a5a33',x+1,1.5,-4);box(scene,3,2.2,.15,'#ffffff',x,2.6,-3.9);for(let k=0;k<6;k++)ball(scene,.22,RB[(k+i)%7],x-1+k*.4,2.2+Math.sin(k*2+i)*.6,-3.8).scale.z=.2;});spot(0,0,999,'🎨 לצייר',studio);},
 kaurhome(){shopRoom('#d8f0e0','#ffd0e8','בית הכעורים','#0f8a78');(S.kaurs||[]).forEach((q,i)=>{const x=-9+(i%4)*6,z=-5+Math.floor(i/4)*4,k=kaur(KC[q.c][0],RB[(q.c+2)%7],RB[(q.c+4)%7]);k.scale.setScalar(.6);scene.add(k);anims.push(t=>{k.position.set(x+Math.sin(t+i)*.8,.7+Math.abs(Math.sin(t*3+i))*.3,z);k.rotation.y=Math.sin(t*.8+i)*.6;});sign(scene,q.n,x,3.4,z,'#6b3fa0',2.6);});
  if(!(S.kaurs||[]).length)sign(scene,'עדיין אין כעורים. אמצו אחד!',0,2.5,-3,'#6b3fa0',9);spot(0,0,999,'👾 לאמץ כעור',adopt);spot(0,0,999,'🎂 מסיבה',party);}
});
const villaBase=P.villa;P.villa=()=>{villaBase();hangArt();spot(8,-2.5,4.5,'👩‍🍳 לבשל',kitchen);spot(0,0,999,'🎂 מסיבה',party);};
const cityBase7=P.city;P.city=()=>{cityBase7();
 [['garden',-95,-10,'#b8e0a0','#2f7d3a'],['kaurhome',95,-10,'#a8f0e0','#0f8a78'],['studio',-95,13,'#c8e0ff','#2b6fd0']].forEach(([k,x,z,c,r])=>{if(BUILD[k])BUILD[k](x,z);else{box(scene,9,5.5,6,tex('plaster',c,3,2),x,2.75,z);box(scene,9.6,.5,6.6,r,x,5.7,z);box(scene,2.6,2.8,.2,'#2a1640',x,1.4,z+3.05);sign(scene,NAMES[k],x,7.4,z+3,r,8);solids.push([x-4.8,x+4.8,z-3.4,z+3.2]);}
  const f=()=>goto(k,'city'),dz=z+4.6;box(scene,2.6,.1,1.2,'#e8b84a',x,.1,dz);spot(x,dz,2.4,'כניסה: '+NAMES[k],f,true);autos.push({x,z:dz,f});DOORS[k]=[x,dz+2.4];});
 BUILD.station(94,13);const tr=bake(trainCar());tr.position.set(98,0,16);scene.add(tr);box(scene,7,.2,3,'#c8a070',94,.1,19.5);sign(scene,'תחנת רכבת',94,5,19,'#a8102e',7);spot(94,19.5,3.6,'🚂 לעלות לרכבת',trainMenu);};
/* ---------- balloon, ice cream, camp, vehicles, farm, space, kaur island, weather, camera, holidays, Menora arena ---------- */
const cone=(p,r,h,c,x,y,z)=>cyl(p,0,r,h,c,x,y,z);
const stars=(n,h)=>{for(let i=0;i<n;i++)ball(scene,.14,glow('#fff6c8'),-60+Math.random()*120,h+Math.random()*30,-55+Math.random()*30);};
function horse(c){const g=new THREE.Group();box(g,1,1,2.2,c,0,1.5,0);const n=box(g,.5,1.3,.6,c,0,2.3,1.1);n.rotation.x=.5;box(g,.55,.55,1,c,0,2.9,1.6);box(g,.12,1,.9,'#3a2116',0,2.4,.8);box(g,.2,1,.2,'#3a2116',0,1.4,-1.2);[-.36,.36].forEach(x=>[-.8,.8].forEach(z=>box(g,.24,1.1,.24,c,x,.55,z)));[-.18,.18].forEach(x=>cone(g,.12,.35,c,x,3.3,1.3));return g;}
function balloonRide(){const g=new THREE.Group();box(g,2.4,1,2.4,'#8a5a33',0,.3,0);const b=ball(g,3,gloss('#ff5fae'),0,8,0);b.scale.y=1.15;[-1,1].forEach(x=>[-1,1].forEach(z=>cyl(g,.04,.04,4.2,'#ffffff',x,2.8,z)));for(let i=0;i<8;i++)ball(g,.8,RB[i%7],Math.sin(i*.8)*2.6,8,Math.cos(i*.8)*2.6);g.position.set(me.position.x,0,me.position.z);scene.add(g);
 anims.push(()=>{if(ride)g.position.set(me.position.x,me.position.y-.4,me.position.z);});const x=me.position.x,z=me.position.z,y=me.position.y;
 ride={curve:new THREE.CatmullRomCurve3([[x,y,z],[x,18,z],[-60,28,0],[0,34,-25],[70,28,0],[30,24,18],[x,18,z],[x,0,z]].map(a=>new THREE.Vector3(...a))),t:0,dur:34,done:()=>{count('balloon');goto('city','city');toast('איזו טיסה! 🎈');}};curKey=null;}
const FL=['וניל','שוקולד','תות','פיסטוק','מנגו','לימון','עוגיות','קרמל'];
function iceCream(){let done=0;(function next(){const want=pickN(FL).slice(0,3);let i=0;const p=panel('🍦 הדוכן שלי ('+(done+1)+'/3)');el('h3',NPC[done%4].name+' רוצה: '+want.join(', ואז '),p);const r=el('div',null,p,'row');pickN(FL).forEach(f=>btn(r,f,()=>{if(f!==want[i]){toast('לא הטעם הזה 🙂');return;}if(++i===3){if(++done===3){S.money+=2;count('ice');save();hud();const d=panel('🍦 כל הלקוחות מרוצים!');el('h3','הרווחת '+moneyTxt(2),d);btn(d,'עוד פעם',iceCream,'go');}else next();}else toast('כדור '+i+' בגביע!');}));})();}
let wheels=null,wheelG=null;
function syncWheels(){if(wheelG){me.remove(wheelG);wheelG=null;}if(!wheels||place!=='city'||driving)return;wheelG=new THREE.Group();const w=(z,r)=>{const m=cyl(wheelG,r,r,.14,'#222222',0,r,z);m.rotation.z=Math.PI/2;};
 if(wheels==='board'){box(wheelG,.6,.08,1.5,'#ff9d3d',0,.18,0);w(-.5,.1);w(.5,.1);}else if(wheels==='scooter'){box(wheelG,.35,.1,1.3,'#3d8bff',0,.3,0);w(-.65,.24);w(.65,.24);box(wheelG,.08,1.4,.08,'#d0d0d8',0,1,.65);box(wheelG,.7,.08,.08,'#222222',0,1.7,.65);}else{w(-.8,.45);w(.8,.45);box(wheelG,.08,.08,1.5,'#ff2f7d',0,.75,0);box(wheelG,.35,.1,.45,'#222222',0,1.1,-.4);box(wheelG,.8,.08,.08,'#222222',0,1.6,.7);box(wheelG,.08,1,.08,'#ff2f7d',0,1.1,.75);}me.add(wheelG);}
function wheelMenu(){const p=panel('🛴 על מה לנסוע?');const r=el('div',null,p,'row');[['scooter','🛴 קורקינט'],['bike','🚲 אופניים'],['board','🛹 סקייטבורד'],[null,'🚶 ברגל']].forEach(([v,n])=>btn(r,n,()=>{wheels=v;driving=false;syncCar();syncWheels();close();curKey=null;},wheels===v?'on':''));}
/* weather */
function weather(){if(!scene.userData.out||!S.wx||['space','flight','sea'].includes(place))return;
 if(S.wx==='rainbow'){RB.forEach((c,i)=>mesh(scene,new THREE.TorusGeometry(46-i*1.3,.65,8,60,Math.PI),glow(c),0,-2,-55));return;}
 const snow=S.wx==='snow',g=new THREE.Group(),m=glow(snow?'#ffffff':'#9fd0ff'),geo=snow?new THREE.SphereGeometry(.09,6,4):new THREE.BoxGeometry(.03,.7,.03);scene.add(g);
 const d=[...Array(260)].map(()=>{const o=new THREE.Mesh(geo,m);o.position.set(-22+Math.random()*44,Math.random()*18,-22+Math.random()*44);g.add(o);return o;});let last=0;
 anims.push(t=>{const dt=Math.min(.1,t-last);last=t;g.position.set(me.position.x,0,me.position.z);d.forEach((o,i)=>{o.position.y-=dt*(snow?2.2:18);if(snow)o.position.x+=Math.sin(t+i)*dt*.5;if(o.position.y<0)o.position.y=18;});});}
const skyBase=skyMenu;skyMenu=()=>{skyBase();const p=$('panel');el('h3','מזג אוויר בחוץ',p);const r=el('div',null,p,'row');[[null,'☀️ נקי'],['rain','🌧️ גשם'],['snow','❄️ שלג'],['rainbow','🌈 קשת']].forEach(([v,n])=>btn(r,n,()=>{S.wx=v;save();close();goto(place,place);},(S.wx||null)===v?'on':''));};
/* camera */
function snap(){close();setTimeout(()=>{R.render(scene,cam);const c=document.createElement('canvas');c.width=360;c.height=Math.round(360*R.domElement.height/R.domElement.width);c.getContext('2d').drawImage(R.domElement,0,0,c.width,c.height);S.photos=(S.photos||[]).concat(c.toDataURL('image/jpeg',.6)).slice(-6);count('photo');save();toast('📸 צילמת! התמונה באלבום');},60);}
function photos(){const p=panel('🖼️ התמונות שלי');if(!(S.photos||[]).length){el('p','עדיין אין תמונות',p);return;}const r=el('div',null,p,'row');S.photos.slice().reverse().forEach(u=>{const i=el('img',null,r);i.src=u;i.style.cssText='width:180px;border-radius:10px;border:3px solid var(--ink)';});}
const missionsBase2=missions;missions=()=>{missionsBase2();const r=el('div',null,$('panel'),'row');btn(r,'📸 לצלם',snap,'go');btn(r,'🖼️ התמונות שלי',photos,'go');};
/* holidays of Israel */
const HM={Tishri:'תשרי',Kislev:'כסלו',Shevat:'שבט',Adar:'אדר','Adar II':'אדר',Nisan:'ניסן',Iyar:'אייר',Sivan:'סיוון'};
const HOL=[['rosh','ראש השנה','Tishri',1,'#f0b030','🍯 לטבול תפוח בדבש',5,'שנה טובה ומתוקה!'],['sukkot','סוכות','Tishri',15,'#3fbf5f','🌿 לקשט את הסוכה',8,'חג סוכות שמח!'],['hanuka','חנוכה','Kislev',25,'#3d8bff','🕯️ להדליק נר',8,'חג אורים שמח!'],['tubishvat','ט״ו בשבט','Shevat',15,'#2f9e57','🌳 לטעת עץ',8,'חג שמח לאילנות!'],['purim','פורים','Adar',14,'#b05cff','🎭 להכין משלוח מנות',6,'פורים שמח!'],['pesach','פסח','Nisan',15,'#c98a3a','🫓 לערוך את שולחן הסדר',6,'חג פסח כשר ושמח!'],['atzmaut','יום העצמאות','Iyar',5,'#1a5fd0','🎆 להפריח זיקוקים',8,'חג עצמאות שמח!'],['lag','ל״ג בעומר','Iyar',18,'#e8602a','🔥 להוסיף עץ למדורה',6,'ל״ג בעומר שמח!'],['shavuot','שבועות','Sivan',6,'#d8b040','🧺 להביא ביכורים',7,'חג שבועות שמח!']];
function nextHoliday(){try{const f=new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric',month:'long'});for(let i=0;i<400;i++){const q=f.formatToParts(new Date(Date.now()+i*864e5)),d=+q.find(x=>x.type==='day').value,m=q.find(x=>x.type==='month').value;const h=HOL.find(h=>h[3]===d&&(h[2]===m||(h[2]==='Adar'&&m==='Adar II')));if(h)return h[0];}}catch(e){}return 'hanuka';}
let holKey=null;
function holMenu(){const p=panel('📅 איזה חג?');const r=el('div',null,p,'row');HOL.forEach(h=>btn(r,h[1],()=>{holKey=h[0];goto('holidays','holidays');},holKey===h[0]?'on':''));}
function flag(x,z){cyl(scene,.08,.08,4,'#d0d0d8',x,2,z);box(scene,1.8,1.2,.06,'#ffffff',x+.95,3.4,z);[3.85,2.95].forEach(y=>box(scene,1.8,.14,.1,'#1a5fd0',x+.95,y,z));const s=mesh(scene,new THREE.TorusGeometry(.22,.05,4,3),glow('#1a5fd0'),x+.95,3.4,z+.07),s2=mesh(scene,new THREE.TorusGeometry(.22,.05,4,3),glow('#1a5fd0'),x+.95,3.4,z+.07);s.rotation.z=Math.PI/2;s2.rotation.z=-Math.PI/2;}
const flame=(x,y,z,s=1)=>{const f=cone(scene,.22*s,.7*s,glow('#ffb020'),x,y,z);anims.push(t=>f.scale.y=1+Math.sin(t*11+x*3)*.18);return f;};
function holStep(k,i){const a=i*2.4,x=-6+i*1.7;
 if(k==='rosh'){ball(scene,.45,'#e8413c',x,1.9,-4);cyl(scene,.35,.25,.35,gloss('#e0a020'),x,1.65,-3);tone(220+i*40,.9);}
 if(k==='sukkot'){for(let j=0;j<4;j++)ball(scene,.28,RB[(i+j)%7],-4+(i%4)*2.6+Math.sin(j)*.5,3.6-j*.25-(i>3?.9:0),-2.9);}
 if(k==='hanuka'){flame(-5.6+i*1.4+(i>3?1.4:0),3.9,-4);tone(440+i*50,.4);}
 if(k==='tubishvat'){const tx=-10+(i%4)*6.5,tz=-7+Math.floor(i/4)*5;cyl(scene,.25,.35,1.6,'#7a5836',tx,.8,tz);ball(scene,1,'#48b85c',tx,2.2,tz);for(let j=0;j<4;j++)ball(scene,.2,j%2?'#ff9d3d':'#e8413c',tx+Math.sin(j*1.6)*.8,2.3,tz+Math.cos(j*1.6)*.8);}
 if(k==='purim'){box(scene,1.1,.6,1.1,RB[i%7],x,1.5,-4);ball(scene,.22,'#ffd45e',x-.2,2,-4);ball(scene,.22,'#ff5fae',x+.25,2,-3.9);}
 if(k==='pesach'){const px=Math.sin(i*1.05)*2.6,pz=-4+Math.cos(i*1.05)*1.3;cyl(scene,.55,.55,.08,'#ffffff',px,1.35,pz);box(scene,.6,.07,.6,'#d8b070',px,1.45,pz);}
 if(k==='atzmaut'){const cx=-12+Math.random()*24,cy=8+Math.random()*5,c=i%2?'#1a8cff':'#ffffff',ps=[...Array(26)].map(()=>{const o=ball(scene,.14,glow(c),cx,cy,-9),v=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().multiplyScalar(4);return [o,v];});let s0=0;anims.push(t=>{if(!s0)s0=t;const u=(t-s0)%2.4;ps.forEach(([o,v])=>o.position.set(cx+v.x*u,cy+v.y*u-u*u*.7,-9+v.z*u));});tone(300+i*60,.6);}
 if(k==='lag'){const l=cyl(scene,.18,.18,2.4,'#8a5a33',Math.sin(a)*.7,.5+i*.12,-5+Math.cos(a)*.7);l.rotation.z=1.2;l.rotation.y=a;flame(Math.sin(a)*.6,1.6+i*.18,-5+Math.cos(a)*.6,1.6+i*.3);}
 if(k==='shavuot'){const px=-6+i*2;cyl(scene,.6,.4,.6,'#c8964a',px,.3,-3);[0,1,2].forEach(j=>ball(scene,.25,['#8a2a5a','#e8b030','#6aaf3a'][j],px-.25+j*.25,.75,-3));}}
function holidayScene(){holKey=holKey||nextHoliday();const h=HOL.find(q=>q[0]===holKey),[k,n,,,c,act,max,greet]=h;sky();box(scene,40,.4,32,tex('tile','#e8dcc8',11,9),0,-.2,0);bounds=[-18,18,-9,13];
 sign(scene,n,0,7,-9,c,11);[-15,15].forEach(x=>flag(x,-8));for(let x=-16;x<=16;x+=2)ball(scene,.22,glow(RB[(x+16)/2%7]),x,5.2,-10);
 if(['rosh','hanuka','purim','pesach'].includes(k)){box(scene,13,.25,2.6,'#ffffff',0,1.15,-4);[-6,6].forEach(x=>box(scene,.3,1.1,.3,'#8a5a33',x,.55,-4));solids.push([-6.7,6.7,-5.5,-2.6]);}
 if(k==='hanuka'){box(scene,12,.25,.25,gloss('#e0b84a'),0,2.6,-4);[-5.6,-4.2,-2.8,-1.4,1.4,2.8,4.2,5.6].forEach(x=>cyl(scene,.13,.13,1,'#ffffff',x,3.1,-4));cyl(scene,.18,.18,2.4,gloss('#e0b84a'),0,2.4,-4);cyl(scene,.13,.13,1,'#ffffff',0,4,-4);flame(0,4.8,-4);}
 if(k==='sukkot'){[-6,6].forEach(x=>[-7,-3].forEach(z=>box(scene,.25,4.2,.25,'#8a5a33',x,2.1,z)));box(scene,12.4,3.6,.15,'#fff1d0',0,1.9,-7);for(let x=-6;x<=6;x+=.7)box(scene,.4,.15,4.6,'#3f8a3a',x,4.3,-5);}
 let i=0;const key=k+':'+dayStr(new Date());spot(0,0,999,act,()=>{if(i>=max)return;holStep(k,i++);if(i===max){toast(greet+' 🎉');if((S.holDone||'')!==key){S.holDone=key;S.money+=3;count('holiday');save();hud();}}else toast(i+' מתוך '+max);});
 spot(0,0,999,'📅 לבחור חג',holMenu);back(0,11,'חזרה','city');}
/* Menora arena: three original singers, one every five minutes */
const SINGERS=[{n:'ליבי אור',c:'#ff2f7d',hair:'#6b2a1a',base:262,gap:.34,tune:[0,2,4,7,7,4,2,4,5,7,9,7,4,2,4,0],words:['אור קטן נדלק בלילה','ואני שרה איתו','כל העיר מוחאת כפיים','בואו נרקוד עד מחר']},
 {n:'תמר ניצוץ',c:'#8a6bff',hair:'#222233',base:294,gap:.3,tune:[0,0,3,5,7,5,3,0,7,7,10,12,10,7,5,3],words:['ניצוץ אחד מספיק לי','לקפוץ גבוה לשמיים','לב פועם בקצב','היום הכל אפשרי']},
 {n:'שירה כוכבי',c:'#1fb8c8',hair:'#ffd45e',base:247,gap:.4,tune:[12,11,7,9,11,7,4,7,9,7,4,2,4,7,9,12],words:['כוכב נופל אל הים','אני לוחשת משאלה','גלים שרים לי בשקט','הבית שלי כאן בעיר']}];
let phoneSong=null,songEnd=0,songStart=0,phoneURL=null;
function stopSong(){if(phoneSong){phoneSong.pause();phoneSong=null;}songEnd=0;}
function sing(s){notes.forEach(o=>{try{o.stop()}catch(e){}});notes=[];try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();const t0=ac.currentTime+.1;songStart=t0;
 const osc=(type,f,at,d,v,out)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(.001,at);g.gain.linearRampToValueAtTime(v,at+.05);g.gain.setValueAtTime(v,at+d*.7);g.gain.exponentialRampToValueAtTime(.001,at+d);o.connect(g);g.connect(out);o.start(at);o.stop(at+d);notes.push(o);return o;};
 const mouth=ac.createGain();mouth.gain.value=1;[[800,6],[1250,8]].forEach(([f,q])=>{const b=ac.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;mouth.connect(b);b.connect(ac.destination);});
 for(let i=0;i<32;i++){const at=t0+i*s.gap,f=s.base*Math.pow(2,s.tune[i%16]/12),v=osc('sawtooth',f,at,s.gap*.95,.5,mouth),l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=5.5;lg.gain.value=f*.015;l.connect(lg);lg.connect(v.frequency);l.start(at);l.stop(at+s.gap);notes.push(l);
  if(i%4===0)osc('triangle',f/4,at,s.gap*3.5,.12,ac.destination);osc('sine',i%2?180:90,at,.12,i%2?.05:.14,ac.destination);}
 songEnd=t0+32*s.gap;}catch(e){}curKey=null;}
function menoraScene(){scene.background=col('#0c0620');room(40,34,tex('carpet','#2a1648',10,9),'#241240');bounds=[-18,18,-5,15];
 box(scene,22,1.4,9,tex('wood','#5a3a6a',7,3),0,.7,-11);solids.push([-11.3,11.3,-16,-6.2]);box(scene,20,7,.3,'#140a28',0,4.8,-16);sign(scene,'היכל מנורה',0,7.9,-15,'#c2417f',13);
 [-1,1].forEach(q=>{cyl(scene,.12,.12,3,gloss('#e0b84a'),q*13,1.5,-7);for(let j=-2;j<=2;j++){cyl(scene,.07,.07,1.6,gloss('#e0b84a'),q*13+j*.45,3.6+Math.abs(j)*.15,-7);ball(scene,.14,glow('#ffd45e'),q*13+j*.45,4.55+Math.abs(j)*.15,-7);}});
 for(let r=0;r<4;r++)for(let x=-12;x<=12;x+=2.4){if(Math.abs(x)<2)continue;box(scene,1.4,.9,1,'#a8235a',x,.45,3+r*3);box(scene,1.4,1.2,.25,'#c2306a',x,1.2,3.6+r*3);if((x*5+r*7)%3){const who=ball(scene,.38,RB[(r+Math.abs(x|0))%7],x,1.6,3+r*3);anims.push(t=>who.position.y=1.6+Math.abs(Math.sin(t*5+x+r))*.25);}}
 const beams=[...Array(6)].map((_,i)=>{const b=mesh(scene,new THREE.ConeGeometry(1.6,11,18,1,true),new THREE.MeshBasicMaterial({color:col(RB[i]),transparent:true,opacity:.13,depthWrite:false,side:THREE.DoubleSide}),-10+i*4,7,-11);b.castShadow=false;return b;});
 lamp(0,8,-8,'#ffffff',.9,24);
 let idx=-1,star=null,txt=null,line=-1;
 anims.push(t=>{const now=Math.floor(Date.now()/300000)%3;if(now!==idx){const first=idx<0;idx=now;const s=SINGERS[idx];if(star)scene.remove(star);star=person({body:'#ffd9bd',hair:s.hair,style:'long',eyes:'#4a2b1a',shirt:s.c,pants:s.c,acc:'crown'});star.scale.setScalar(1.3);scene.add(star);cyl(star,.03,.03,.35,'#222222',.3,1.85,.4);ball(star,.09,'#444450',.3,2.05,.4);line=-1;if(!phoneSong){sing(s);}toast('🎤 על הבמה: '+s.n);}
  const s=SINGERS[idx];star.position.set(Math.sin(t*.7)*5,1.4+Math.abs(Math.sin(t*4))*.25,-9);star.rotation.y=Math.sin(t*1.3)*.5;const A=star.userData.arms;A[1].rotation.z=2+Math.sin(t*4)*.6;A[0].rotation.z=-.6-Math.sin(t*2)*.4;
  beams.forEach((b,i)=>b.rotation.z=Math.sin(t*1.5+i)*.45);
  if(!phoneSong&&ac&&songEnd&&ac.currentTime>songEnd+1.5)sing(s);
  const l=phoneSong?99:ac?Math.max(0,Math.floor((ac.currentTime-songStart)/(s.gap*8)))%4:0;if(l!==line){line=l;if(txt)scene.remove(txt);txt=sign(scene,l===99?'🎵 השיר שלך':s.words[l],0,5.6,-14.5,s.c,11);}});
 spot(0,0,999,'🎤 להתחיל את ההופעה',()=>{stopSong();sing(SINGERS[Math.floor(Date.now()/300000)%3]);count('concert');toast('ההופעה התחילה!');});
 spot(0,0,999,'📱 שיר מהטלפון',()=>{const f=document.createElement('input');f.type='file';f.accept='audio/*';f.onchange=()=>{if(!f.files[0]||place!=='menora')return;stopSong();notes.forEach(o=>{try{o.stop()}catch(e){}});notes=[];if(phoneURL)URL.revokeObjectURL(phoneURL);phoneURL=URL.createObjectURL(f.files[0]);phoneSong=new Audio(phoneURL);phoneSong.loop=true;phoneSong.play().catch(()=>toast('לא הצלחתי להשמיע את הקובץ'));};f.click();});
 back(0,14,'חזרה','city');}
Object.assign(P,{
 holidays:holidayScene,menora:menoraScene,
 camp(){scene.background=col('#101a3a');box(scene,50,.4,36,tex('grass','#3a6a34',14,10),0,-.2,0);bounds=[-22,22,-14,14];stars(120,6);ball(scene,2.2,glow('#fff6d0'),-22,20,-40);
  [[-10,-6,'#ff5fae'],[10,-6,'#3d8bff'],[0,-11,'#ffd45e']].forEach(([x,z,c])=>{cone(scene,3,3.6,c,x,1.8,z);box(scene,1,1.8,.2,'#1b1038',x,.9,z+2.4);solids.push([x-2.2,x+2.2,z-2.2,z+2.2]);});
  for(let i=0;i<7;i++){const a=i*.9;ball(scene,.35,'#8d949c',Math.sin(a)*1.5,.2,Math.cos(a)*1.5);}flame(0,1,0,3);flame(.5,.8,.3,2);flame(-.4,.7,-.3,2);lamp(0,2.5,0,'#ff9030',1.6,22);solids.push([-1.6,1.6,-1.6,1.6]);
  NPC.slice(0,3).forEach((n,i)=>{const v=person(n.skin),a=[-1.6,1.6,3.14][i];v.position.set(Math.sin(a)*3.4,0,Math.cos(a)*3.4);v.rotation.y=a+Math.PI;scene.add(v);anims.push(t=>v.userData.arms[1].rotation.z=.4+Math.sin(t*2+i)*.3);});
  sign(scene,'מחנה הקיץ',0,7,-12,'#2f7d3a',9);spot(0,0,4,'🔥 לצלות תפוחי אדמה',()=>{count('camp');toast('מממ... תפוח אדמה מהמדורה! 🥔');});spot(0,0,999,'🎶 לשיר ליד המדורה',()=>music('slow'));back(0,13,'חזרה','city');},
 farm(){sky();box(scene,54,.4,40,tex('grass','#6aaf4a',14,10),0,-.2,0);bounds=[-24,24,-15,16];
  box(scene,10,5,6,'#c0392b',-16,2.5,-10);cone(scene,6.6,3,'#7a1f14',-16,6.5,-10);box(scene,3,3.4,.2,'#fff1d0',-16,1.7,-6.9);solids.push([-21.2,-10.8,-13.2,-6.8]);
  for(let x=-24;x<=24;x+=3){box(scene,.25,1.2,.25,'#ffffff',x,.6,-15.5);box(scene,3,.15,.1,'#ffffff',x+1.5,.95,-15.5);}
  const hs=[['#8a5a33',-2,-7],['#f4efe6',6,-8],['#3a2a22',14,-6]].map(([c,x,z])=>{const h=horse(c);h.position.set(x,0,z);scene.add(h);spot(x,z+2,3,'🐴 לרכוב',()=>{const o=h.position.clone();ride={curve:new THREE.CatmullRomCurve3([[x,2,z],[x+6,2,2],[0,2,9],[-16,2,3],[-6,2,-4],[x,2,z]].map(a=>new THREE.Vector3(...a))),t:0,dur:16,done:()=>{h.position.copy(o);h.rotation.y=0;count('horse');me.position.set(x,0,z+3);toast('דהרה מעולה! 🐴');}};curKey=null;const f=()=>{if(ride){h.position.set(me.position.x,me.position.y-2.1,me.position.z);h.rotation.y=me.rotation.y;}};anims.push(f);});return h;});
  SAF.filter(a=>['פרה','כבשה','ארנבת','תרנגול'].includes(a.n)).slice(0,4).forEach((a,i)=>{const g=beast(a),x=-6+i*7,z=6;g.position.set(x,0,z);scene.add(g);spot(x,z,2.6,'🥕 להאכיל',()=>{count('feed');toast('תודה מה'+a.n+'! 😋');});});
  sign(scene,'החווה',0,7,-14,'#a8402a',8);back(0,15,'חזרה','city');},
 space(){scene.background=col('#05031a');plats=[];plat(0,0,0,44,34,'#9a9aa8');bounds=[-21,21,-16,16];cp=[0,0,6];stars(260,-5);ball(scene,7,'#2f7de0',-24,18,-45);ball(scene,2.5,'#48b85c',-22,20,-39);
  for(let i=0;i<16;i++){const c=cyl(scene,1+Math.random()*1.4,1.6+Math.random()*1.6,.16,'#7a7a8a',-19+Math.random()*38,.08,-14+Math.random()*28);c.castShadow=false;}
  cyl(scene,1.4,1.4,4,'#ffffff',14,2.4,-9);cone(scene,1.4,2.2,'#e8413c',14,5.5,-9);solids.push([12.4,15.6,-10.6,-7.4]);
  let got=0;const st=[...Array(10)].map((_,i)=>{const s=ball(scene,.55,glow('#ffe04a'),-18+Math.random()*36,1+(i%3)*2,-13+Math.random()*24);return s;});
  anims.push(t=>st.forEach((s,i)=>{s.rotation.y=t;s.scale.setScalar(1+Math.sin(t*4+i)*.15);if(s.visible&&Math.hypot(s.position.x-me.position.x,s.position.y-me.position.y-1.4,s.position.z-me.position.z)<1.8){s.visible=false;got++;tone(500+got*60,.25);toast('⭐ '+got+' מתוך 10');if(got===10){S.money+=5;count('space');save();hud();toast('אספת הכל! 5 מונים');}}}));
  sign(scene,'הירח - קופצים גבוה!',0,8,-15,'#3a2458',11);spot(0,0,999,'🌍 לחזור הביתה',()=>goto('city','space'));},
 island(){sky();const w=mesh(scene,new THREE.PlaneGeometry(400,400),std({color:'#2f9fd0',roughness:.2,metalness:.5}),0,-.5,0);w.rotation.x=-Math.PI/2;w.castShadow=false;cyl(scene,26,28,1,'#f0d890',0,-.5,0);cyl(scene,21,21,.1,tex('grass','#6abf5a',12,12),0,.06,0);bounds=[-19,19,-15,15];
  [[-12,-8,'#ff8fd0'],[-4,-12,'#5ee0c8'],[5,-12,'#ffd45e'],[13,-8,'#8a6bff']].forEach(([x,z,c])=>{const d=ball(scene,2.6,c,x,0,z);d.scale.y=1.2;box(scene,1,1.5,.3,'#2a1640',x,.75,z+2.5);solids.push([x-2.6,x+2.6,z-2.6,z+2.6]);});
  [[-16,3],[16,2],[-13,11],[14,11]].forEach(([x,z])=>palm(x,z));for(let i=0;i<12;i++){const q=KC[i][0];wander(-12+(i%4)*8,.4,-3+Math.floor(i/4)*5,.5,[q,RB[(i+2)%7],RB[(i+4)%7]],1.6,i);}
  sign(scene,'אי הכעורים',0,8,-13,'#0f8a78',10);spot(0,0,999,'👋 להגיד שלום',()=>{tone(700+Math.random()*400,.3);toast('כעור-כעור! 💚');});spot(0,0,999,'🎁 לתת מתנה',()=>{if(!pay(1))return;count('gift');for(let i=0;i<20;i++){const h=ball(scene,.25,glow('#ff5fae'),me.position.x-4+Math.random()*8,1+Math.random()*4,me.position.z-3+Math.random()*6),y=h.position.y;anims.push(t=>h.position.y=y+Math.sin(t*3+i)*.4);}toast('הכעורים שמחים מאוד! 💖');});back(0,14,'חזרה','city');}
});
const shipBase8=P.ship;P.ship=()=>{shipBase8();spot(0,0,999,'🗺️ עוד מקומות',()=>{const p=panel('לאן?');const r=el('div',null,p,'row');['camp','farm','space','island','holidays','menora'].forEach(k=>btn(r,NAMES[k],()=>goto(k,'ship')));});};
const cityBase8=P.city;P.city=()=>{cityBase8();
 [['camp',-112,-10,'#2f7d3a','#e0c890'],['farm',-126,-10,'#a8402a','#f0a090'],['space',112,-10,'#3a2458','#c8c8e0'],['island',126,-10,'#0f8a78','#a8e4f0'],['holidays',-118,13,'#1a5fd0','#ffffff'],['menora',120,13,'#c2417f','#8a6bc8']].forEach(([k,x,z,r,c])=>{const h=k==='menora'?8:5.5;if(BUILD[k])BUILD[k](x,z);else{box(scene,9,h,6,tex('plaster',c,3,2),x,h/2,z);box(scene,9.6,.5,6.6,r,x,h+.2,z);box(scene,2.6,2.8,.2,'#2a1640',x,1.4,z+3.05);sign(scene,NAMES[k],x,h+1.9,z+3,r,8);solids.push([x-4.8,x+4.8,z-3.4,z+3.2]);}
  if(k==='holidays'){flag(x-6,z+3);flag(x+4.4,z+3);}
  const f=()=>goto(k,'city'),dz=z+4.6;box(scene,2.6,.1,1.2,'#e8b84a',x,.1,dz);spot(x,dz,2.4,'כניסה: '+NAMES[k],f,true);autos.push({x,z:dz,f});DOORS[k]=[x,dz+2.4];});
 box(scene,2.4,1.2,1.4,'#ff8fd0',-26,.6,6);box(scene,2.8,.15,1.8,'#ffffff',-26,2.9,6);[-1.2,1.2].forEach(d=>cyl(scene,.06,.06,1.8,'#ffffff',-26+d,2,6));cone(scene,.35,.9,'#e0a850',-26,3.5,6).rotation.x=Math.PI;ball(scene,.42,'#ff5fae',-26,4.2,6);sign(scene,'גלידה',-26,5.4,6,'#c2417f',4);solids.push([-27.3,-24.7,5.2,6.8]);spot(-26,8,2.8,'🍦 לפתוח את הדוכן',iceCream);
 const bb=ball(scene,2,gloss('#ff5fae'),-29,6.5,-14);box(scene,1.6,.9,1.6,'#8a5a33',-29,.45,-14);cyl(scene,.04,.04,4,'#ffffff',-29,2.7,-14);anims.push(t=>bb.position.y=6.5+Math.sin(t)*.3);sign(scene,'כדור פורח',-29,9.6,-14,'#6b3fa0',6);spot(-29,-12,4,'🎈 לטוס בכדור פורח',balloonRide);
 spot(0,0,999,'🛴 כלי רכב קטנים',wheelMenu);setTimeout(syncWheels,0);};
function goto(name,from){jobEnd();tagStop();if(name!=='villa'){visit=null;openV=false;}miniT=MINI[name]?nowS():0;hop=null;pads=[];coins=[];dropGhosts();stopSong();if(name==='city'&&hub==='ship')name='ship';stand();if(name!=='cinema')unwatch();stopMusic();setMermaid(false);partyOn=false;hush();spoken='';plats=null;game=null;atTop=false;vy=0;onGround=true;stat('');if(scene)scene.traverse(o=>{if(o.geometry)o.geometry.dispose();const m=o.material;if(m&&m.map)m.map.dispose();});scene=new THREE.Scene();spots=[];solids=[];anims=[];walls=[];autos=[];pools=[];ride=null;
 const out=['city','villa','water','beach','garden','camp','farm','space','island','holidays','flight','luna','palace','ship','snow','games','race','sea','safari','hood','arena','rally',...Object.keys(DEST)].includes(name),dim=name==='cinema'||name==='aqua';
 scene.userData.out=out;hemi=new THREE.HemisphereLight(col(out?'#b9a0e8':'#ffffff'),col(out?'#8a5a48':'#6a5570'),out?.75:dim?.5:.7);scene.add(hemi);
 sun=new THREE.DirectionalLight(col(out?'#ffab62':'#fff0dc'),out?1.5:dim?.35:.55);sun.castShadow=!lite;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0008;
 Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,far:90});sun.userData.off=out?new THREE.Vector3(-18,17,20):new THREE.Vector3(8,22,10);scene.add(sun,sun.target);
 const prev=place;place=name;P[name]();dressWorld(name);applyPhase();me.visible=name!=='flight';
 if(name==='ship'){const d=SHIPD[from];me.position.set(d?d[0]:0,0,d?d[1]+2.6:8);}
 else if(name==='city'){const d=DOORS[from]||[0,3];me.position.set(d[0],0,d[1]);}
 else if(name==='villa'&&prev==='villa'){me.position.set(2,0,5);}else me.position.set(name==='villa'?2:0,0,name==='villa'?5:bounds[3]-2.5);
 if(name!=='city'&&name!=='race'&&name!=='rally')driving=false;if(name==='arena'||name==='rally')lineUp();if(name==='hood')hoodSpawn(from);if(name==='home')me.position.set(0,0,5.6);
 if(prev!==name){yaw=0;pitch={arena:.5,rally:.75,hood:.3,home:.62,camp:.5,farm:.55,space:.45,island:.55,holidays:.4,menora:.3,garden:.75,studio:.55,kaurhome:.55,theater:.33,safari:.42,resort:.6,obby4:.42,obby5:.42,obby6:.42,stars:.7,candy:.7,maze2:1.25,meteor:.7,snowball:.7,sea:.28,games:.55,obby1:.42,obby2:.42,obby3:.42,coins:.7,maze:1.2,dodge:.7,colors:.85,race:.9,cafe:.65,salon:.55,fashion:.55,stage:.4,snow:.45,luna:.42,palace:.45,ship:.42,airport:.6,flight:.2,paris:.25,newyork:.25,tokyo:.25,london:.25,dubai:.25,school:.7,dining:.65,hotel:.6,hotelroom:.7,water:.55,beach:.35,gym:.55,city:.3,cinema:.55,mall:.55,villa:.75,aqua:.14}[name];dist={arena:15,rally:30,hood:14,home:17,camp:21,farm:24,space:20,island:25,holidays:20,menora:15,garden:24,studio:17,kaurhome:19,theater:19,safari:22,resort:22,obby4:14,obby5:14,obby6:14,stars:24,candy:24,maze2:34,meteor:22,snowball:22,sea:19,games:24,obby1:14,obby2:14,obby3:14,coins:24,maze:28,dodge:22,colors:28,race:34,cafe:16,salon:16,fashion:20,stage:19,snow:24,luna:30,palace:30,ship:24,airport:17,flight:18,paris:17,newyork:17,tokyo:17,london:17,dubai:17,school:21,dining:17,hotel:16,hotelroom:13,water:22,beach:18,gym:22,city:13,cinema:13,mall:15,villa:15,aqua:13}[name];}
 mission('visit:'+name);S.seen=S.seen||{};S.seen[name]=1;save();placeHunt(name);weather();wheelG&&syncWheels();if(name==='menora')me.position.set(0,0,1);$('ann').hidden=true;if(MINI[name]){me.position.set(...cp);if(name==='race')me.rotation.y=Math.PI/2;}$('jump').hidden=name==='flight'||name==='sea';armed=false;me.rotation.y=Math.PI;if(name==='sea'){atTop=true;me.position.set(0,TOP,-7);me.rotation.y=0;pitch=.3;dist=17;}scene.add(me);syncCar();setPet();$('where').textContent=NAMES[name];curKey=null;close();camSnap=true;joinRoom();}
function syncCar(){if(car){me.remove(car);car=null;}if(driving){car=carMesh(S.car);me.add(car);}avatar.visible=!driving;}
function sit(x,z){if(place==='cinema'||place==='theater'){yaw=0;pitch=place==='cinema'?.1:.16;dist=place==='cinema'?5.5:8;}seated=[x,z];me.position.set(x,-.15,z);me.rotation.y=Math.PI;curKey=null;toast('תפסת מקום!');}
function stand(){if(seated){if(place==='cinema'||place==='theater'){pitch=.45;dist=15;if(place==='cinema'){stat('');hush();spoken='';}}me.position.set(seated[0],0,seated[1]-1);seated=null;curKey=null;}}
/* ---------- UI ---------- */
let tt;function toast(m){const e=$('toast');e.textContent=m;e.hidden=false;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,2800);}
const hud=()=>{$('money').textContent=S.money+(S.money===1?' מון':' מונים');$('streak').textContent='רצף: '+S.streak;};
function close(){$('panel').hidden=true;$('panel').innerHTML='';}
function el(tag,txt,p,cls){const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;p.appendChild(e);return e;}
function panel(title){const p=$('panel');p.innerHTML='';p.hidden=false;const h=el('div',null,p,'row');el('h2',title,h).style.marginInlineEnd='auto';el('button','סגירה',h).onclick=close;return p;}
const btn=(p,t,fn,cls)=>{const b=el('button',t,p,cls);b.onclick=fn;return b;};
function pay(n){if(S.money<n){toast('אין מספיק מונים. אפשר לעבוד בקניון');return false;}S.money-=n;save();hud();if(place==='mall'&&$('panel').textContent.includes('סקוויש'))mission('squish');return true;}
function skinPanel(){const p=panel('עיצוב סקין');
 const colors=(t,k,list)=>{el('h3',t,p);const r=el('div',null,p,'row');list.forEach(c=>{const b=btn(r,'',()=>{S.skin[k]=c;save();dress();syncCar();skinPanel();},'sw'+(S.skin[k]===c?' on':''));b.style.background=c;b.setAttribute('aria-label',t+' '+c);});};
 const pick=(t,k,list)=>{el('h3',t,p);const r=el('div',null,p,'row');list.forEach(([v,n])=>btn(r,n,()=>{S.skin[k]=v;save();dress();syncCar();skinPanel();},S.skin[k]===v?'on':''));};
 btn(el('div',null,p,'row'),'👧🧒 לבחור דמות מוכנה',()=>{close();showChars(true);},'go');
 pick('סוג גוף','block',[[true,'קוביות'],[false,'רגיל']]);
 pick('תסרוקת','style',[['long','ארוך'],['short','קצר'],['tails','קוקיות'],['spiky','קוצים']]);
 colors('צבע שיער','hair',['#6b3fa0','#3a2418','#ffd45e','#ff5fae','#2fbfd0','#e8413c','#222233','#f4f4ff']);
 colors('עיניים','eyes',['#2f7de0','#2fa866','#8a4b20','#b03ce0','#e0447a']);
 colors('גוון עור','body',['#ffe6d3','#ffd9bd','#e8b48a','#b87a52','#7d4f33']);
 colors('חולצה','shirt',['#ff5fae','#5ee0c8','#ffd45e','#8a6bff','#ff6b4d','#ffffff','#333344']);
 colors('מכנסיים','pants',['#6f9fd8','#4457c9','#333344','#ff8fd0','#2f9e77','#ffffff']);
 pick('אביזר (קונים בקניון)','acc',[['none','בלי'],['pinkhat','כובע ורוד']].concat(Object.entries(ACC).filter(a=>S.owned.includes(a[0])).map(a=>[a[0],a[1][0]])));}
const ACC={bow:['פפיון',2],ears:['אוזני חתול',3],crown:['כתר',8]};
function clothShop(){const p=panel('חנות בגדים ואביזרים');const r=el('div',null,p,'row');Object.entries(ACC).forEach(([k,[n,c]])=>{const has=S.owned.includes(k);btn(r,has?n+' (ללבוש)':n+', '+moneyTxt(c),()=>{if(!has){if(!pay(c))return;S.owned.push(k);}S.skin.acc=k;save();dress();toast('לבשת: '+n);clothShop();});});}
const FURN={bed:['מיטה',4],sofa:['ספה',3],table:['שולחן',2],lamp:['מנורה',1],plant:['עציץ',1],rug:['שטיח',1],tv:['טלוויזיה',5]};
function furnMesh(t){const g=new THREE.Group();
 if(t==='bed'){box(g,2.2,.6,3,'#8a6bff',0,.3,0);box(g,2,.25,2.1,'#ff8fd0',0,.72,.4);box(g,1.6,.3,.7,'#ffffff',0,.75,-1);box(g,2.3,1.4,.25,'#6b3fa0',0,.7,-1.6);}
 if(t==='sofa'){box(g,2.8,.7,1.2,'#5ee0c8',0,.35,0);box(g,2.8,1,.35,'#37b9a3',0,1,-.5);[-1.5,1.5].forEach(x=>box(g,.35,1,1.2,'#37b9a3',x,.5,0));}
 if(t==='table'){cyl(g,1.1,1.1,.15,'#c98d5b',0,1,0);cyl(g,.15,.3,1,'#9a6440',0,.5,0);ball(g,.2,'#ff4d6d',.3,1.25,0);}
 if(t==='lamp'){cyl(g,.06,.3,1.8,'#6b3fa0',0,.9,0);cyl(g,.3,.6,.6,glow('#fff1a8'),0,2,0);}
 if(t==='plant'){cyl(g,.4,.3,.6,'#c96b4a',0,.3,0);ball(g,.6,'#48b85c',0,1,0);ball(g,.18,'#ff5fae',.3,1.4,.3);}
 if(t==='rug'){cyl(g,1.6,1.6,.05,'#ff8fd0',0,.03,0,0);cyl(g,1,1,.05,'#ffd45e',0,.06,0,0);}
 if(t==='tv'){box(g,2,.6,.8,'#9a6440',0,.3,0);box(g,2.4,1.4,.15,'#2a0f3d',0,1.4,0);mesh(g,new THREE.PlaneGeometry(2.15,1.15),glow('#7fe4ff'),0,1.4,.09);}
 return g;}
function furnShop(){const p=panel('חנות רהיטים');const r=el('div',null,p,'row');Object.entries(FURN).forEach(([k,[n,c]])=>btn(r,n+', '+moneyTxt(c),()=>{if(!pay(c))return;S.inv[k]=(S.inv[k]||0)+1;save();toast(n+' מחכה לך בוילה');}));}
function placePanel(){const p=panel('להניח רהיט איפה שעומדים');const r=el('div',null,p,'row');const have=Object.keys(S.inv).filter(k=>S.inv[k]>0);
 if(!have.length)el('p','אין עדיין רהיטים. קונים אותם בקניון, בחנות הרהיטים.',p);
 have.forEach(k=>btn(r,FURN[k][0]+' ('+S.inv[k]+')',()=>{S.inv[k]--;S.furn.push({t:k,x:me.position.x,z:me.position.z,fl:floor});save();close();goto('villa');me.position.z=Math.min(me.position.z+2,bounds[3]);}));}
function pickUp(){let best=-1,bd=3;S.furn.forEach((f,i)=>{const d=Math.hypot(f.x-me.position.x,f.z-me.position.z);if(f.fl===floor&&d<bd){bd=d;best=i;}});
 if(best<0){toast('תתקרבו לרהיט');return;}const f=S.furn.splice(best,1)[0];S.inv[f.t]=(S.inv[f.t]||0)+1;save();const x=me.position.x,z=me.position.z;goto('villa');me.position.set(x,0,z);}
function foodPanel(){const p=panel('דלפק אוכל (הכל כשר)');const r=el('div',null,p,'row');[['פופקורן ורוד',1],['ברד קשת',1],['צמר גפן מתוק',2],['מגש קולנוע',3]].forEach(([n,c])=>btn(r,n+', '+moneyTxt(c),()=>{if(!pay(c))return;close();toast('בתאבון! קיבלת '+n);}));}
function carPanel(){const p=panel('בחירת מכונית');const r=el('div',null,p,'row');
 [['red','מכונית אדומה'],['blue','מכונית כחולה'],['mint','מכונית מנטה'],['limo','לימוזינה']].forEach(([k,n])=>btn(r,k==='limo'&&!S.limo?n+', 3 מונים':n+(k==='limo'?' (שלך)':', חינם'),()=>{
  if(k==='limo'&&!S.limo){if(!pay(3))return;S.limo=true;}S.car=k;driving=true;save();close();syncCar();curKey=null;toast('נסיעה טובה!');},S.car===k?'on':''));}
function work(){const items=[['תפוח אדום','#ff4d4d'],['בננה צהובה','#ffd45e'],['אבטיח ירוק','#3fbf5f'],['ענבים סגולים','#a45cff']];let n=0;
 (function round(){const p=panel('עבודה בחנות: לקוח '+(n+1)+' מתוך 5');const want=items[Math.random()*4|0];el('h3','הלקוח מבקש: '+want[0],p);const r=el('div',null,p,'row');
  items.slice().sort(()=>Math.random()-.5).forEach(it=>{const b=btn(r,it[0],()=>{if(it!==want){toast('זה לא מה שהלקוח ביקש');return;}if(++n<5)round();else{S.money+=2;save();hud();close();toast('כל הכבוד! הרווחת 2 מונים');}});b.style.background=it[1];});})();}
$('bSkin').onclick=skinPanel;$('bSq').onclick=collection;$('bPhone').onclick=phone;$('bMis').onclick=missions;$('bSky').onclick=()=>skyMenu();$('jump').onpointerdown=e=>{e.preventDefault();jump();};addEventListener('keydown',e=>{if(e.code==='Space'&&!typing())jump();});const petsBase=$('bPets').onclick;$('bPets').onclick=()=>{petsBase();if(S.pet)btn($('panel'),'🛁 לטפל בחיה שלי',petCare,'go');};
$('bMap').onclick=()=>{const p=panel('לאן הולכים?');const r=el('div',null,p,'row');Object.entries(NAMES).filter(([k])=>!MINI[k]&&k!=='flight'&&k!=='ship'&&!DEST[k]).forEach(([k,n])=>btn(r,n,()=>{hub='city';goto(k,place);}));};
$('bPets').onclick=()=>{const p=panel('חיות מחמד');el('p','חיה חדשה נפתחת לפי הרצף היומי.',p);const r=el('div',null,p,'row');
 Object.entries(PETS).forEach(([k,[n,d]])=>{const open=S.streak>=d||S.owned.includes(k);const b=btn(r,open?n:n+', נפתח ביום '+d,()=>{S.pet=S.pet===k?null:k;save();setPet();close();},S.pet===k?'on':'');b.disabled=!open;if(!open)b.style.opacity=.55;});};
Object.entries(PETS).forEach(([k,[n,d]])=>{if(S.streak>=d&&!S.owned.includes(k))S.owned.push(k);});save();
function watch(){const v=P.video;const o=$('player');o.hidden=false;o.prepend(v);v.play().catch(()=>{});}
function unwatch(){$('player').hidden=true;if(P.video)P.video.pause();}
$('closeMovie').onclick=unwatch;
$('movie').onchange=e=>{const f=e.target.files[0],v=P.video;if(!f||!v)return;if(v.src)URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(f);P.screen();watch();
 v.onerror=()=>toast('לא הצלחתי לפתוח את הסרט. נסו סרט אחר');
 if(!spots.some(q=>q.label==='▶ לצפות בסרט'))spot(0,0,99,'▶ לצפות בסרט',watch);curKey=null;e.target.value='';};
/* ---------- input: the whole app is turned sideways on an upright phone ---------- */
let W,H,turned;
function resize(){if(document.activeElement&&['text','password'].includes(document.activeElement.type)&&app.contains(document.activeElement))return;const w=innerWidth,h=innerHeight;turned=h>w;W=turned?h:w;H=turned?w:h;app.style.width=W+'px';app.style.height=H+'px';app.style.transform=turned?'translateX('+w+'px) rotate(90deg)':'none';R.setSize(W,H);cam.aspect=W/H;cam.updateProjectionMatrix();}
addEventListener('resize',resize);resize();
let jx=0,jy=0,pid=null,sx,sy;const joy=$('joy'),knob=$('knob');
function jmove(e){let dx=e.clientX-sx,dy=e.clientY-sy;if(turned){const t=dx;dx=dy;dy=-t;}const l=Math.hypot(dx,dy),m=Math.min(l,40);jx=l?dx/l*m/40:0;jy=l?dy/l*m/40:0;knob.style.transform='translate('+jx*34+'px,'+jy*34+'px)';}
joy.onpointerdown=e=>{pid=e.pointerId;joy.setPointerCapture(pid);const r=joy.getBoundingClientRect();sx=r.left+r.width/2;sy=r.top+r.height/2;jmove(e);};
joy.onpointermove=e=>{if(e.pointerId===pid)jmove(e);};
joy.onpointerup=joy.onpointercancel=()=>{pid=null;jx=jy=0;knob.style.transform='';};
const keys={};addEventListener('keydown',e=>{if(!typing())keys[e.key]=1;});addEventListener('keyup',e=>keys[e.key]=0);
const pts=new Map();let pinch=0;const cv=R.domElement;cv.style.touchAction='none';
cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);pinch=0;};
cv.onpointermove=e=>{const p=pts.get(e.pointerId);if(!p)return;let dx=e.clientX-p[0],dy=e.clientY-p[1];pts.set(e.pointerId,[e.clientX,e.clientY]);
 if(pts.size>1){const[a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch)zoom(pinch/d);pinch=d;return;}
 if(turned){const t=dx;dx=dy;dy=-t;}yaw-=dx*.008;pitch=Math.max(.06,Math.min(1.25,pitch+dy*.005));};
cv.onpointerup=cv.onpointercancel=e=>{pts.delete(e.pointerId);pinch=0;};
const zoom=f=>dist=Math.max(5,Math.min(26,dist*f));cv.addEventListener('wheel',e=>zoom(e.deltaY>0?1.1:.9),{passive:true});
/* ---------- loop ---------- */
let gx=0,gz=0,curKey=null,camSnap=true,last=0,walk=0;const target=new THREE.Vector3(),look=new THREE.Vector3();
function actions(){const list=[];if(ride){}else if(seated)list.push(['לקום',stand]);else{const seen={};spots.map(s=>({s,d:Math.hypot(s.x-me.position.x,s.z-me.position.z)})).filter(o=>o.d<o.s.r&&!(driving&&o.s.go)).sort((a,b)=>a.d-b.d).forEach(o=>{if(!seen[o.s.label]){seen[o.s.label]=1;list.push([o.s.label,o.s.fn]);}});
  if(place==='city'){if(driving)list.push(['לצאת מהמכונית',()=>{driving=false;syncCar();curKey=null;}]);else if(S.car)list.push(['לנהוג',()=>{driving=true;syncCar();curKey=null;}]);}}
 if(game&&game.over){const k=game.k;list.unshift(['🔁 לשחק שוב',()=>goto(k,'games')],['🎡 לעולם המשחקים',()=>goto('games',k)]);}
 if(mermaid&&!ride){list.unshift(['⬆ לעלות',()=>swimY=place==='sea'?Math.min(WATERY,swimY+1.8):Math.min(8,swimY+1.5)],['⬇ לצלול',()=>swimY=place==='sea'?Math.max(-12,swimY-1.8):Math.max(.6,swimY-1.5)]);}if(bfx)list.push(['✨ לחזור לגודל רגיל',()=>setFx('')]);if(dance>0)list.unshift(['⏹ לעצור',()=>{stopMusic();avatar.userData.arms[0].rotation.z=-.1;avatar.userData.arms[1].rotation.z=.1;me.position.y=0;me.position.z=-1;}]);
 if(place==='sea'){if(ride)list.length=0;else if(atTop){list.length=0;list.push(['🌊 להתגלש לים',()=>splash(me.userData.slide)],['🛗 לרדת לרציף',goDown],['🏙️ חזרה לעיר',()=>goto('city','sea')]);}else if(mermaid){list.length=2;list.push(['🏖️ לצאת לרציף',()=>{setMermaid(false);me.position.set(0,0,10);curKey=null;}]);}}
 if(place==='home'||place==='hood')homeActs(list);
 if(invite&&nowS()>invite.until)invite=null;if(invite&&place!=='villa'&&!MINI[place])list.unshift(['🏡 לוילה של '+invite.name,acceptInvite]);if(tg)list.unshift(['⏹ לצאת מהתופסת',tagStart]);if(job)list.unshift(['⏹ להפסיק לעבוד',()=>{jobEnd('העבודה הופסקה');curKey=null;}]);
 const key=list.map(a=>a[0]).join('|');if(key===curKey)return;curKey=key;const a=$('acts');a.innerHTML='';list.forEach(([t,fn],i)=>btn(a,t,fn,i?'':'go'));}
// מכשיר איטי: מורידים חדות בהדרגה במקום שהמשחק ייתקע
let slowN=0,slowT=0,scaleQ=1;function adapt(ms){if(document.hidden||gateOpen()){slowT=ms;slowN=0;return;}slowN++;if(ms-slowT<2500)return;const f=slowN*1000/(ms-slowT);slowN=0;slowT=ms;const top=lite?1:Math.min(devicePixelRatio,2);if(f>3&&f<32&&top*scaleQ>1){scaleQ=Math.max(1/top,scaleQ*.8);R.setPixelRatio(top*scaleQ);}}
function tick(ms){requestAnimationFrame(tick);adapt(ms);const t=ms/1000,dt=Math.min(t-last,.05);last=t;
 let x=jx+((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0)),z=jy+((keys.ArrowDown?1:0)-(keys.ArrowUp?1:0));const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}
 let moving=l>.1&&$('panel').hidden&&!ride&&!atTop&&!gateOpen();isMoving=moving;{const c=Math.cos(yaw),s=Math.sin(yaw),a=x*c+z*s,b=z*c-x*s;x=a;z=b;}
 if(moving){if(seated)stand();const sp=(plats?9:driving?(place==='city'?27:21):wheels&&place==='city'?17:11)*dt,p=me.position;const blocked=(a,b)=>solids.some(s=>a>s[0]&&a<s[1]&&b>s[2]&&b<s[3]);
  const nx=Math.max(bounds[0],Math.min(bounds[1],p.x+x*sp)),nz=Math.max(bounds[2],Math.min(bounds[3],p.z+z*sp));if(!blocked(nx,p.z))p.x=nx;if(!blocked(p.x,nz))p.z=nz;me.rotation.y=Math.atan2(x,z);walk+=dt*15;}
 const sw=moving?Math.sin(walk)*.7:0;avatar.userData.legs[0].rotation.x=seated?-1.4:sw;avatar.userData.legs[1].rotation.x=seated?-1.4:-sw;avatar.userData.arms[0].rotation.x=-sw;avatar.userData.arms[1].rotation.x=sw;
 if(pet){const d=me.position.distanceTo(pet.position);if(d>1.8){pet.lookAt(me.position.x,pet.position.y,me.position.z);pet.position.lerp(me.position,Math.min(1,dt*(d>5?5:2.5)));}pet.position.y=d>1.8?Math.abs(Math.sin(t*10))*.2:0;}
 anims.forEach(f=>f(t));if(phaseNow()!==phase){phase=phaseNow();applyPhase();toast('השמיים התחלפו: '+PH[phase].n);}
 if(place==='snow'&&!ride&&Math.hypot(me.position.x+13,me.position.z)<10){if(moving){gx+=(x*9-gx)*dt*1.5;gz+=(z*9-gz)*dt*1.5;}else{gx*=1-dt*.5;gz*=1-dt*.5;}me.position.x+=gx*dt*.7;me.position.z+=gz*dt*.7;}else gx=gz=0;
 const inPool=!ride&&pools.some(q=>me.position.x>q[0]&&me.position.x<q[1]&&me.position.z>q[2]&&me.position.z<q[3]);
 if(ride){ride.t+=dt/ride.dur;const u=Math.min(ride.t,1),p=ride.curve.getPointAt(u),d=ride.curve.getTangentAt(u);me.position.set(p.x,p.y+.1,p.z);me.rotation.y=Math.atan2(d.x,d.z);avatar.userData.legs.forEach(l=>l.rotation.x=-1.5);if(ride.walk){const w=Math.sin(t*9)*.6,L=avatar.userData.legs;L[0].rotation.x=w;L[1].rotation.x=-w;}if(u>=1){const done=ride.done;ride=null;me.position.y=0;curKey=null;armed=false;if(done)done();}}
 else if(atTop){me.position.y=TOP;}
 else if(place==='sea'&&!mermaid){me.position.y=0;}
 else if(plats){vy-=(place==='space'?9:24)*dt;const py=me.position.y;let ny=py+vy*dt,ground=null;plats.forEach(q=>{q.on=false;if(!q.off&&Math.abs(me.position.x-q.x)<q.w/2+.25&&Math.abs(me.position.z-q.z)<q.d/2+.25&&vy<=0&&py>=q.y-.45&&ny<=q.y){ny=q.y;ground=q;}});me.position.y=ny;onGround=!!ground;if(ground){vy=0;ground.on=true;if(ground.flag)cp=[ground.x,ground.y,ground.z];if(ground.goal&&game)win(game.k);}else{avatar.userData.legs[0].rotation.x=-.9;avatar.userData.legs[1].rotation.x=.5;}if(ny<-7&&(place!=='colors'||(game&&game.over)))respawn('נפלת! חוזרים לדגל');}
 else if(mermaid){me.position.y+=(swimY+Math.sin(t*2)*.2-me.position.y)*Math.min(1,dt*4);if(tail)tail.rotation.x=Math.sin(t*5)*.18;}
 else if(dance>0){dance-=dt;me.position.y=1+Math.abs(Math.sin(t*7))*.35;me.rotation.y=Math.sin(t*2.5)*1.2;const a=avatar.userData.arms;a[0].rotation.z=-1.7-Math.sin(t*7)*.8;a[1].rotation.z=1.7-Math.sin(t*7)*.8;if(dance<=0||moving){stopMusic();a[0].rotation.z=-.1;a[1].rotation.z=.1;}}
 else if(hop!==null&&!seated&&!driving){me.position.y+=hop*dt;hop-=24*dt;avatar.userData.legs[0].rotation.x=-.9;avatar.userData.legs[1].rotation.x=.5;avatar.userData.arms[0].rotation.x=avatar.userData.arms[1].rotation.x=-2.6;if(hop<0&&me.position.y<=(inPool?-1.5:0)){me.position.y=inPool?-1.5:0;hop=null;}}
 else if(!seated){hop=null;me.position.y+=((inPool?-1.5:0)-me.position.y)*Math.min(1,dt*8);}if(inPool){avatar.userData.arms[0].rotation.x=Math.sin(t*5)*1.2;avatar.userData.arms[1].rotation.x=-Math.sin(t*5)*1.2;}
 if(!armed)armed=autos.every(a=>Math.hypot(a.x-me.position.x,a.z-me.position.z)>1.6);
 else if(moving&&!driving){const a=autos.find(a=>Math.hypot(a.x-me.position.x,a.z-me.position.z)<1);if(a){armed=false;a.f();return;}}
 if(game&&game.tick&&!game.over&&$('panel').hidden)game.tick(dt,t);
 target.set(me.position.x,place==='sea'?me.position.y+1.6:1.9*fxK()+(plats?Math.max(-2,me.position.y):Math.max(0,me.position.y)),me.position.z);if(camSnap)look.copy(target);else look.lerp(target,Math.min(1,dt*8));camSnap=false;
 const cp=Math.cos(pitch);{const D=dist*fxD();cam.position.set(look.x+Math.sin(yaw)*cp*D,look.y+Math.sin(pitch)*D,look.z+Math.cos(yaw)*cp*D);}if(place==='city'&&talls.length)camClip();
 if(place==='sea'&&mermaid&&!ride){cam.position.y=Math.min(cam.position.y,Math.max(-12.5,me.position.y+2.5),-1.4);}
 if(place==='aqua'&&!mermaid){cam.position.z=Math.max(cam.position.z,-3.5);look.y=1.9;}cam.lookAt(look.x,look.y+(place==='aqua'?1.5:0),look.z);
 walls.forEach(w=>w.m.visible=(cam.position.x-w.x)*w.nx+(cam.position.z-w.z)*w.nz<0);
 sun.target.position.copy(me.position);sun.position.copy(me.position).add(sun.userData.off);
 extraTick();actions();R.render(scene,cam);}
const LOOK={girl:{body:'#ffd0a8',hair:'#3b2116',style:'long',eyes:'#5a2c12',shirt:'#ffffff',pants:'#6f9fd8',acc:'none',lip:'#d9707a',blush:'#ff9d8a',crop:true,hoops:true,neck:true},
 boy:{body:'#ffd0a8',hair:'#3b2116',style:'short',eyes:'#5a2c12',shirt:'#ffffff',pants:'#6f9fd8',acc:'none'}};
/* ---------- buildings: each one has its own shape ---------- */
// מאחד את כל החלקים הקבועים של מבנה לפי חומר, כדי שמבנה מפורט יצויר בכמה פעולות בודדות
function bake(g){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),by=new Map();
 g.traverse(m=>{if(!m.isMesh)return;const k=m.material.uuid+m.castShadow;if(!by.has(k))by.set(k,[]);by.get(k).push(m);});
 const out=[];by.forEach(list=>{const P0=[],N=[],U=[];list.forEach(m=>{const q=(m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()).applyMatrix4(inv.clone().multiply(m.matrixWorld));
   const a=q.attributes;P0.push(a.position.array);N.push(a.normal.array);U.push(a.uv?a.uv.array:new Float32Array(a.position.count*2));});
  const cat=(L,n)=>{const r=new Float32Array(L.reduce((s,a)=>s+a.length,0));let o=0;L.forEach(a=>{r.set(a,o);o+=a.length;});return new THREE.BufferAttribute(r,n);};
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',cat(P0,3));geo.setAttribute('normal',cat(N,3));geo.setAttribute('uv',cat(U,2));
  const m=new THREE.Mesh(geo,list[0].material);m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;out.push(m);});
 while(g.children.length)g.remove(g.children[0]);out.forEach(m=>g.add(m));return g;}
const gl=c=>mats['b'+c]||(mats['b'+c]=glow(c));
const bgroup=(x,z,y=0)=>{const g=new THREE.Group();g.position.set(x,y,z);scene.add(g);return g;};
const pane=(g,w,h,c,x,y,z,back)=>{const m=mesh(g,new THREE.PlaneGeometry(w,h),gl(c),x,y,z);if(back)m.rotation.y=Math.PI;return m;};
// חלון עם מסגרת ואדן. back = פונה לכביש
function bwin(g,x,y,z,w=1.5,h=1.7,c='#ffdf9a',back,f='#ffffff'){const s=back?-1:1;box(g,w+.3,h+.3,.14,f,x,y,z);pane(g,w,h,c,x,y,z+s*.08,back);box(g,.09,h,.06,f,x,y,z+s*.09);box(g,w,.09,.06,f,x,y,z+s*.09);box(g,w+.5,.14,.34,f,x,y-h/2-.18,z+s*.12);}
function prism(g,w,h,d,c,x,y,z){const s=new THREE.Shape();s.moveTo(-w/2,0);s.lineTo(w/2,0);s.lineTo(0,h);const q=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});q.translate(0,0,-d/2);return mesh(g,q,c,x,y,z);}
function vault(g,r,d,c,x,y,z){const s=new THREE.Shape();s.absarc(0,0,r,0,Math.PI,false);const q=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:16});q.translate(0,0,-d/2);return mesh(g,q,c,x,y,z);}
const sph=(g,r,c,x,y,z)=>mesh(g,new THREE.SphereGeometry(r,10,8),c,x,y,z);
const bpic=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.direction='rtl';g.textAlign='center';g.textBaseline='middle';draw(g,w,h);return new THREE.MeshBasicMaterial({map:srgb(new THREE.CanvasTexture(c)),toneMapped:false});};
// נורות שמהבהבות לסירוגין
function bulbs(g,pts){const M=[glow('#fff3b8'),glow('#ff9d3d')],a=col('#fff6c8'),b=col('#c8701a');pts.forEach(([x,y,z],i)=>mesh(g,new THREE.SphereGeometry(.13,6,5),M[i%2],x,y,z));anims.push(t=>{const k=Math.floor(t*2.5)%2;M[0].color.copy(k?a:b);M[1].color.copy(k?b:a);});}
const frame=(w,h,y,z,step)=>{const p=[];for(let x=-w/2;x<=w/2+.01;x+=step)p.push([x,y+h/2,z],[x+step/2,y-h/2,z]);for(let q=y-h/2+step;q<y+h/2-.1;q+=step)p.push([-w/2,q,z],[w/2,q,z]);return p;};
const BUILD={
 cinema(x,z){const g=bgroup(x,z),wine=tex('plaster','#a82f5e',3,2);
  box(g,11,7,6,wine,0,3.5,0);box(g,11.4,.5,6.4,'#3d1533',0,.25,0);box(g,11.5,.4,6.5,'#ffd45e',0,7.1,0);
  box(g,7.6,11,5,wine,0,5.5,-.2);box(g,8.1,.4,5.5,'#ffd45e',0,11.1,-.2);[-4.15,4.15].forEach(d=>{box(g,.5,6,.6,'#ffd45e',d,8.1,2.95);box(g,.34,5.4,.1,gl('#ff7ec8'),d,8.1,3.3);});
  box(g,7.4,4.3,.3,'#1b0a1f',0,7.9,2.75);
  const scr=bpic(768,420,(c,w,h)=>{const q=c.createLinearGradient(0,0,0,h);q.addColorStop(0,'#241a6b');q.addColorStop(.6,'#b0408f');q.addColorStop(1,'#ffb057');c.fillStyle=q;c.fillRect(0,0,w,h);c.fillStyle='#fff';for(let i=0;i<50;i++)c.fillRect(i*97%w,i*53%230,3,3);c.fillStyle='#ffe27a';c.beginPath();c.arc(w/2,300,86,Math.PI,0);c.fill();c.fillStyle='#1b1038';for(let i=0;i<13;i++){const b=50+i*37%90;c.fillRect(i*62,h-b,50,b);}c.fillStyle='#fff';c.strokeStyle='#2a0f3d';c.lineWidth=14;c.font='900 92px Rubik,Arial';c.strokeText('עכשיו בקולנוע',w/2,120);c.fillText('עכשיו בקולנוע',w/2,120);});
  mesh(g,new THREE.PlaneGeometry(6.8,3.7),scr,0,7.9,2.92);
  box(g,8.6,.9,1.8,'#ffd45e',0,4.4,3.3);box(g,8.2,.55,1.84,gl('#fff6e0'),0,4.4,3.32);
  const mar=bpic(1024,72,(c,w,h)=>{c.fillStyle='#fff6e0';c.fillRect(0,0,w,h);c.fillStyle='#a8102e';c.font='900 54px Rubik,Arial';c.fillText('★ סרטים ★ פופקורן ★ כיף ★',w/2,h/2+4);});mesh(g,new THREE.PlaneGeometry(8.1,.52),mar,0,4.4,4.26);
  box(g,3.6,3.5,.2,'#ffd45e',0,1.75,3.02);[-.8,.8].forEach(d=>{box(g,1.45,3.1,.22,'#3d1533',d,1.55,3.05);pane(g,1,2.1,'#ffcf7a',d,1.8,3.18);box(g,.08,.8,.1,'#ffd45e',d-Math.sign(d)*.45,1.5,3.22);});
  [-4,4].forEach((d,i)=>{box(g,1.9,2.7,.14,'#ffd45e',d,2,3.05);const p=bpic(256,360,(c,w,h)=>{c.fillStyle=i?'#0f6a8a':'#5b2f9e';c.fillRect(0,0,w,h);c.font='130px Arial';c.fillText(i?'🦈':'🚀',w/2,150);c.fillStyle='#fff';c.font='900 50px Rubik,Arial';c.fillText(i?'מתחת למים':'אל הירח',w/2,290);});mesh(g,new THREE.PlaneGeometry(1.6,2.4),p,d,2,3.14);});
  for(let i=0;i<14;i++){const a=i*Math.PI/7,r=new THREE.Mesh(new THREE.CylinderGeometry(1.75,1.25,2.9,2,1,true,a,Math.PI/7),mats.pop||(mats.pop=[0,1].map(k=>Object.assign(std({color:k?'#ffffff':'#e02a3c',roughness:.6}),{side:THREE.DoubleSide}))));r.material=mats.pop[i%2];r.position.set(0,12.7,-.2);r.castShadow=true;g.add(r);}
  for(let i=0;i<26;i++){const a=i*2.4,r=Math.sqrt(i/26)*1.6;sph(g,.5,i%3?'#fff3c4':'#ffe08a',Math.cos(a)*r,14.2+(1.6-r)*.55,-.2+Math.sin(a)*r);}
  bulbs(g,[...frame(7.3,4.2,7.9,2.98,.7),...Array.from({length:13},(_,i)=>[-4.2+i*.7,3.9,4.2])]);bake(g);
  sign(scene,'קולנוע',x,11.9,z+3.2,'#c22a72');lamp(x,3.4,z+4.4,'#ffb060',.9,10);solids.push([x-5.9,x+5.9,z-3.4,z+3.2]);},
 mall(x,z){const g=bgroup(x,z),white=tex('plaster','#f4efe8',3,2);
  [-1,1].forEach((s,i)=>{const X=s*4.1,c=i?'#5ee0c8':'#ff7eb6';box(g,3.9,7.6,6,white,X,3.8,0);box(g,4.1,.5,6.2,c,X,7.7,0);box(g,4.1,.5,6.2,'#8a8fa0',X,.25,0);
   box(g,3.3,2.7,.2,'#3a3f52',X,1.95,3);pane(g,3,2.4,'#fff0c8',X,1.95,3.12);
   for(let k=0;k<6;k++){const a=box(g,.6,.1,1.1,k%2?'#ffffff':c,X-1.5+k*.6,3.55,3.5);a.rotation.x=.38;}
   if(i){[-.9,0,.9].forEach((d,n)=>{cyl(g,.05,.05,1.2,'#8a8fa0',X+d,1.3,3.2);prism(g,.75,.95,.12,['#ff5fae','#8a6bff','#ffb057'][n],X+d,1.3,3.24);});}
   else{[-.9,0,.9].forEach((d,n)=>{box(g,.62,.5,.16,['#3d8bff','#ffd45e','#e8413c'][n],X+d,1.15,3.2);sph(g,.24,['#5ee0c8','#ff5fae','#8a6bff'][n],X+d,1.75,3.2);});}
   [-.95,.95].forEach(d=>bwin(g,X+d,5.5,3,1.3,2,'#bfeaff',false,c));[-.95,.95].forEach(d=>bwin(g,X+d,5,-3,1.3,2,'#bfeaff',true,c));});
  box(g,4.4,9,5.4,'#7fb8d8',0,4.5,-.1);for(let c=0;c<4;c++)for(let r=0;r<5;r++)pane(g,1,1.55,(c+r)%3?'#a8e0fa':'#d8f4ff',-1.62+c*1.08,2+r*1.6,2.64);
  for(let c=0;c<5;c++)box(g,.1,9,.16,'#ffffff',-2.16+c*1.08,4.5,2.66);for(let r=0;r<6;r++)box(g,4.4,.1,.16,'#ffffff',0,1.2+r*1.6,2.66);
  vault(g,2.3,5.6,gloss('#5fb8e0'),0,9,-.1);vault(g,1.95,.1,gl('#d8f4ff'),0,9,2.76);[-.9,0,.9].forEach(d=>box(g,.1,Math.sqrt(3.8-d*d),.12,'#ffffff',d,9+Math.sqrt(3.8-d*d)/2,2.84));mesh(g,new THREE.TorusGeometry(2.25,.14,6,20,Math.PI),'#ffffff',0,9,2.75);
  box(g,3,3,.3,'#ffffff',0,1.5,2.95);[-.66,.66].forEach(d=>pane(g,1.15,2.6,'#2b4f68',d,1.35,3.12));box(g,4,.25,1.5,gloss('#ffd45e'),0,3.3,3.4);
  rbox(g,2.6,3,1.3,'#ff5fae',-4.1,9.5,.4,.08);box(g,2.64,.5,1.34,'#ffffff',-4.1,9.1,.4);[-.4,.4].forEach(d=>mesh(g,new THREE.TorusGeometry(.6,.09,6,14,Math.PI),'#ffffff',-4.1,11,.4+d));const heart=bpic(128,128,(c,w,h)=>{c.fillStyle='#ff5fae';c.fillRect(0,0,w,h);c.font='90px Arial';c.fillText('💖',w/2,h/2+6);});mesh(g,new THREE.PlaneGeometry(1,1),heart,-4.1,10.1,1.08);
  [['#8a6bff',3.4,1.3],['#ffd45e',4.7,1],['#5ee0c8',4.1,.7]].forEach(([c,X,s],i)=>{const y=i===2?8+1.3+.35:8+s/2;rbox(g,s,s,s,c,X,y,.4,.06);box(g,.16,s+.02,s+.04,'#ffffff',X,y,.4);});
  bake(g);sign(scene,'קניון',x,12.3,z+2.9,'#2b6fd0');lamp(x,3.2,z+4.2,'#ffe0b0',.9,10);solids.push([x-6.4,x+6.4,z-3.4,z+3.2]);},
 school(x,z){const g=bgroup(x,z),brick=tex('plaster','#f0b95a',4,2),red='#c8452f';
  box(g,15,6.4,6,brick,0,3.2,0);box(g,15.3,.5,6.3,'#8a5a48',0,.25,0);box(g,15.4,.3,6.4,'#ffffff',0,6.4,0);const roof=prism(g,7.2,2.3,15.8,red,0,6.5,0);roof.rotation.y=Math.PI/2;
  [-6.2,-3.9,3.9,6.2].forEach(d=>[2,4.7].forEach(y=>{bwin(g,d,y,3,1.5,1.6,'#ffe3a0');bwin(g,d,y,-3,1.5,1.6,'#ffe3a0',true);}));[-1.5,1.5].forEach(d=>bwin(g,d,2.4,-3.35,1.5,2,'#ffe3a0',true));
  box(g,4.4,11.6,6.7,brick,0,5.8,0);box(g,4.8,.3,7.1,'#ffffff',0,11.6,0);[-1,1].forEach(a=>[-1,1].forEach(b=>box(g,.5,2.2,.5,'#ffffff',a*1.5,12.8,b*1.5)));box(g,3.9,.3,3.9,'#ffffff',0,14,0);const top=mesh(g,new THREE.ConeGeometry(3,2.6,4),red,0,15.4,0);top.rotation.y=Math.PI/4;
  cyl(g,.05,.05,2.2,'#d0d0d8',0,17.6,0);
  [1,-1].forEach(s=>{const c=mesh(g,new THREE.CylinderGeometry(1.5,1.5,.2,28),'#ffffff',0,9.2,s*3.4);c.rotation.x=Math.PI/2;const r=mesh(g,new THREE.TorusGeometry(1.5,.14,6,28),red,0,9.2,s*3.5);for(let i=0;i<12;i++){const a=i*Math.PI/6;box(g,.1,.1,.05,'#2a0f3d',Math.sin(a)*1.2,9.2+Math.cos(a)*1.2,s*3.52);}});
  box(g,4.6,.4,1.9,'#ffffff',0,4.3,3.9);prism(g,4.6,1.1,1.7,red,0,4.5,3.9);box(g,2.8,3.3,.3,'#ffffff',0,1.65,3.35);[-.62,.62].forEach(d=>{box(g,1.15,2.8,.2,'#2b6fd0',d,1.4,3.5);pane(g,.7,.9,'#ffe3a0',d,2,3.62);});
  const A='אבגד';[-1.9,1.9].forEach(d=>cyl(g,.16,.2,4.2,'#ffffff',d,2.1,3.72));
  [['#e8413c',-6.9],['#3fbf5f',-5.9],['#3d8bff',-4.9],['#8a6bff',-3.9]].forEach(([c,X],i)=>{rbox(g,.9,.9,.9,c,X,.45,5,.06);mesh(g,new THREE.PlaneGeometry(.7,.7),bpic(64,64,(q,w,h)=>{q.fillStyle=c;q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='900 52px Rubik,Arial';q.fillText(A[i],w/2,h/2+4);}),X,.45,5.46);});
  bake(g);
  const fl=mesh(scene,new THREE.PlaneGeometry(1.7,1),Object.assign(bpic(128,80,(c,w,h)=>{c.fillStyle='#ff5fae';c.fillRect(0,0,w,h);c.font='56px Arial';c.fillText('⭐',w/2,h/2+4);}),{side:THREE.DoubleSide}),x+.9,18.1,z);anims.push(t=>{fl.rotation.y=Math.sin(t*2)*.25;});
  const bell=new THREE.Group();bell.position.set(x,13.8,z);scene.add(bell);cyl(bell,.35,.75,1,gloss('#ffc928'),0,-.8,0);sph(bell,.2,'#8a5a1a',0,-1.35,0);anims.push(t=>bell.rotation.x=Math.sin(t*2.2)*.35);
  [1,-1].forEach(s=>{const H=[[.9,.15,12],[1.25,.1,1]].map(([L,w,k])=>{const p=new THREE.Group();p.position.set(x,9.2,z+s*3.56);scene.add(p);box(p,w,L,.05,'#2a0f3d',0,L/2-.1,0);return p;});anims.push(()=>{const d=new Date(),m=d.getMinutes()/60,h=(d.getHours()%12+m)/12;H[0].rotation.z=-s*h*Math.PI*2;H[1].rotation.z=-s*m*Math.PI*2;});});
  const b=bgroup(x-11.5,z-.5),Y='#ffc21a';rbox(b,2.3,2,6.6,Y,0,1.65,-.3,.15);rbox(b,2.1,1.1,1.5,Y,0,1.15,3.5,.12);box(b,2.34,.16,6.62,'#2a1a10',0,1.35,-.3);[-1,1].forEach(s=>{for(let i=0;i<5;i++)box(b,.05,.75,.95,gl('#bfeaff'),s*1.17,2.05,-2.9+i*1.2);[2.9,-2.3].forEach(q=>{const w=cyl(b,.52,.52,.3,'#16161c',s*1.05,.52,q);w.rotation.z=Math.PI/2;const r=cyl(b,.25,.25,.32,'#d8d8e0',s*1.06,.52,q);r.rotation.z=Math.PI/2;});sph(b,.18,gl('#fff6c8'),s*.7,1.1,4.25);sph(b,.14,gl('#ff2a2a'),s*.8,2.8,2.9);});pane(b,1.8,.8,'#bfeaff',0,2.1,3.03);bake(b);
  solids.push([x-7.9,x+7.9,z-3.4,z+3.4],[x-13,x-10,z-4.3,z+4.3],[x-7.5,x-3.4,z+4.4,z+5.6]);sign(scene,'בית ספר',x,7.4,z+4.9,'#c2417f',7);},
 theater(x,z){const g=bgroup(x,z),cream=tex('plaster','#f3e3c8',3,2),gold=gloss('#ffc94a'),red='#b01030';
  box(g,9,6.6,6,cream,0,3.3,0);box(g,6.4,9.6,3.4,'#8c1c3a',0,4.8,-1.2);box(g,6.8,.4,3.8,gold,0,9.7,-1.2);
  [0,1,2].forEach(i=>box(g,9.6-i*.5,.12,1.9-i*.5,'#e8dcc8',0,.06+i*.12,3.7-i*.2));
  [-3.9,-2.3,2.3,3.9].forEach(d=>{cyl(g,.34,.4,5,'#fffaf0',d,2.9,3.55);box(g,1,.35,1,'#fffaf0',d,.5,3.55);box(g,1,.3,1,gold,d,5.5,3.55);});
  box(g,9.8,.8,2,'#fffaf0',0,6.05,3.3);box(g,9.9,.14,2.1,gold,0,6.5,3.3);prism(g,9.8,2.4,1.9,'#fffaf0',0,6.55,3.3);prism(g,8,1.8,.1,red,0,6.75,4.28);
  [[-.85,1],[.85,-1]].forEach(([d,s])=>{const m=mesh(g,new THREE.SphereGeometry(.62,14,10),gold,d,7.45,4.3);m.scale.set(1,1.15,.35);[-.22,.22].forEach(e=>{const y=mesh(g,new THREE.CircleGeometry(.11,10),gl('#2a0f1a'),d+e,7.6,4.53);});const mo=mesh(g,new THREE.TorusGeometry(.24,.06,5,12,Math.PI),gl('#2a0f1a'),d,s>0?7.3:7.05,4.53);if(s>0)mo.rotation.z=Math.PI;});
  box(g,3.7,4.5,.2,gold,0,2.5,3.02);box(g,3.3,4.2,.2,'#2a0812',0,2.3,3.06);
  for(let i=0;i<5;i++)[-1,1].forEach(s=>{const c=cyl(g,.17+i*.01,.2-i*.01,3.9,i%2?'#d01a3c':red,s*(1.55-i*.2),2.3,3.24);c.rotation.z=s*-.05*i;});
  for(let i=0;i<5;i++){const v=mesh(g,new THREE.SphereGeometry(.4,10,8),i%2?'#d01a3c':red,-1.3+i*.65,4.2,3.22);v.scale.set(1,.95,.3);}
  [-1,1].forEach(s=>{box(g,1,3.6,.08,red,s*3.1,3.1,3.06);box(g,1,.14,.1,gold,s*3.1,1.3,3.08);});
  [-3,0,3].forEach(d=>{box(g,1.7,3.6,.1,gold,d,3.4,-3.02);box(g,1.4,3.3,.14,red,d,3.4,-3.04);});
  const Mk=bpic(256,256,(c,w,h)=>{c.fillStyle='#8c1c3a';c.fillRect(0,0,w,h);c.font='190px Arial';c.fillText('🎭',w/2,h/2+14);});const bk=mesh(g,new THREE.PlaneGeometry(2.6,2.6),Mk,0,8.1,-2.93);bk.rotation.y=Math.PI;
  bulbs(g,Array.from({length:15},(_,i)=>[-4.55+i*.65,6.05,4.36]));bake(g);
  [-2.4,2.4].forEach((d,i)=>{const s=new THREE.Group();s.position.set(x+d,9.9,z-.6);scene.add(s);const k=mesh(s,new THREE.CylinderGeometry(.16,1.5,11,14,1,true),new THREE.MeshBasicMaterial({color:col('#fff0b0'),transparent:true,opacity:.16,side:THREE.DoubleSide,depthWrite:false}),0,5.5,0);k.rotation.x=Math.PI;cyl(s,.35,.25,.6,'#2a2a34',0,.1,0);anims.push(t=>{s.rotation.z=Math.sin(t*.7+i*2)*.5;s.rotation.x=.2;});});
  solids.push([x-5,x+5,z-3.4,z+3.9]);sign(scene,'התאטרון',x,10.2,z+4.4,'#7a102e',7);},
 airport(x,z){const g=bgroup(x,z),n=5;
  box(g,13,4,5.4,'#eef2f6',-1,2,.3);box(g,13.2,.4,5.6,'#5a6f88',-1,.2,.3);
  for(let i=0;i<n;i++){const X=-6.2+i*2.6;vault(g,1.34,6.6,i%2?'#ffffff':'#4fb4e0',X,4,.4);[1,-1].forEach(s=>{const p=mesh(g,new THREE.CircleGeometry(1.08,14,0,Math.PI),gl('#d8f4ff'),X,4.1,.4+s*3.33);if(s<0)p.rotation.y=Math.PI;
    if(s>0&&i===2)return;pane(g,2.2,2.9,i%2?'#a8e0fa':'#bfeaff',X,2.1,.3+s*2.73,s<0);[-.55,.55].forEach(d=>box(g,.08,2.9,.1,'#ffffff',X+d,2.1,.3+s*2.75));box(g,2.3,.1,.1,'#ffffff',X,2.3,.3+s*2.75);});}
  box(g,3,3.1,.3,'#ffd45e',0,1.55,3.05);[-.64,.64].forEach(d=>pane(g,1.15,2.6,'#2b4f68',d,1.35,3.22));box(g,4,.25,1.3,gloss('#4fb4e0'),0,3.35,3.5);
  cyl(g,.8,1.1,12,'#f4f4f8',6.6,6,-.8);for(let i=0;i<3;i++)cyl(g,1-i*.06,1.03-i*.06,.7,'#e8413c',6.6,3+i*3,-.8);cyl(g,2,1.2,1,'#f4f4f8',6.6,12.3,-.8);cyl(g,2.15,1.8,1.5,gloss('#3a8fc0'),6.6,13.5,-.8);cyl(g,2.3,2.3,.3,'#f4f4f8',6.6,14.4,-.8);
  box(g,20,.06,2.9,tex('road','#33343c',5,1),0,.05,-5.1);for(let i=0;i<8;i++)box(g,1.3,.03,.2,'#ffffff',-8.2+i*2.35,.1,-5.1);for(let i=0;i<11;i++)[-6.5,-3.7].forEach(q=>sph(g,.13,gl(i%2?'#7fe0ff':'#fff0a0'),-9.6+i*1.92,.16,q));
  [-5,-4.1,-3.2].forEach((d,i)=>{const c=['#ff5fae','#8a6bff','#3fbf5f'][i];rbox(g,.7,1,.45,c,d,.6,3.7,.06);box(g,.3,.25,.08,'#2a2a34',d,1.2,3.7);});bake(g);
  const rad=new THREE.Group();rad.position.set(x+6.6,15.1,z-.8);scene.add(rad);cyl(rad,.08,.08,1,'#8a8fa0',0,0,0);box(rad,2.2,.7,.14,'#e8413c',0,.5,0);anims.push(t=>rad.rotation.y=t*1.4);
  const red=sph(scene,.22,glow('#ff2a2a'),x+6.6,16.3,z-.8);anims.push(t=>red.visible=t%1.4<.7);
  // המטוס ממריא, עושה סיבוב וחוזר לנחות
  const pl=plane();pl.scale.setScalar(.45);scene.add(pl);const X0=x-7,Y0=.75,Z0=z-5.3;anims.push(t=>{const c=t%44;let X=X0,Y=Y0,r=0;if(c<10){}else if(c<24){const u=(c-10)/14;X=X0+u*u*150;const k=Math.max(0,X-X0-11);Y=Y0+k*.34;r=Math.min(.3,k*.03);}else if(c<30){X=X0+150;Y=60;}else{const u=(44-c)/14;X=X0-u*u*150;const k=Math.max(0,X0-X-6);Y=Y0+k*.3;r=-Math.min(.16,k*.02);}pl.position.set(X,Y,Z0);pl.rotation.z=r;pl.visible=!(c>=24&&c<30);});
  solids.push([x-7.9,x+8.2,z-2.7,z+3.3],[x-5.5,x-2.7,z+3.3,z+4.1]);sign(scene,'שדה תעופה',x,7.6,z+3.4,'#1786ad',7);},
 space(x,z){const g=bgroup(x,z),w='#eceef8';
  box(g,9,3.8,6,w,0,1.9,0);box(g,9.3,.4,6.3,'#3a2458',0,.2,0);box(g,9.4,.4,6.4,'#6b4fd0',0,3.9,0);
  mesh(g,new THREE.SphereGeometry(2.3,20,10,0,Math.PI*2,0,Math.PI/2),gloss('#7fb8ff'),-2,4.1,-.4);cyl(g,2.45,2.45,.4,w,-2,4.2,-.4);const tel=cyl(g,.35,.5,2.6,'#3a2458',-2.9,6.1,.7);tel.rotation.set(.7,0,.5);
  [-3.1,3.1].forEach(d=>{const c=mesh(g,new THREE.CircleGeometry(.95,20),gl('#8fe8ff'),d,2.1,3.03);mesh(g,new THREE.TorusGeometry(1,.14,6,20),'#6b4fd0',d,2.1,3.03);});
  box(g,3,3.2,.3,'#6b4fd0',0,1.6,3);box(g,2.4,2.8,.3,'#1b1038',0,1.4,3.05);box(g,.1,2.7,.34,gl('#8fe8ff'),0,1.4,3.06);[-1.35,1.35].forEach(d=>box(g,.12,2.9,.34,gl('#8fe8ff'),d,1.5,3.04));
  for(let i=0;i<4;i++)pane(g,1.2,1.2,'#8fe8ff',-3.3+i*2.2,2.3,-3.02,true);
  const px=-8.3,pz=-2.6;cyl(g,2.2,2.5,.5,'#5a5a68',px,.25,pz);cyl(g,1.5,1.5,.1,'#ffc21a',px,.52,pz);for(let y=0;y<6;y++){[-.5,.5].forEach(a=>{box(g,.14,2,.14,'#e8413c',px+2.2+a,1.5+y*2,pz-.4);box(g,.14,2,.14,'#e8413c',px+2.2+a,1.5+y*2,pz+.6);});box(g,1.2,.12,1.2,'#e8413c',px+2.2,2.5+y*2,pz+.1);const k=box(g,.1,2.2,.1,'#ffffff',px+2.2,1.5+y*2,pz+.6);k.rotation.z=y%2?.5:-.5;}
  box(g,1.2,.2,.5,'#ffffff',px+1.5,8.5,pz+.1);bake(g);
  const dish=new THREE.Group();dish.position.set(x+2.6,4.1,z-.4);scene.add(dish);cyl(dish,.12,.2,1.4,'#8a8fa0',0,.7,0);const ds=mesh(dish,new THREE.SphereGeometry(1.5,16,8,0,Math.PI*2,0,.9),Object.assign(std({color:'#ffffff',roughness:.5}),{side:THREE.DoubleSide}),0,2.5,1);ds.rotation.x=-2.2;anims.push(t=>dish.rotation.y=Math.sin(t*.4)*1.2);
  const r=bgroup(x+px,z+pz,.55);[[.55,.9,.7,'#3a3a46',.35],[1.15,1.05,6.4,'#ffffff',3.9],[1.15,1.15,.7,'#e8413c',2.4],[1,1.15,1.6,'#ffffff',7.9],[0,1,2.4,'#e8413c',9.9]].forEach(([a,b,h,c,y])=>cyl(r,a,b,h,c,0,y,0));
  for(let i=0;i<4;i++){const f=new THREE.Group();f.rotation.y=i*Math.PI/2+.78;r.add(f);const q=box(f,.16,2.2,1.3,'#e8413c',0,1.5,1.35);q.rotation.x=.3;}const wn=mesh(r,new THREE.SphereGeometry(.55,14,10),gl('#8fe8ff'),0,6,.85);wn.scale.z=.45;mesh(r,new THREE.TorusGeometry(.58,.12,6,18),gloss('#c0c4d0'),0,6,1.06);const st=bpic(128,128,(c,a,b)=>{c.fillStyle='#fff';c.fillRect(0,0,a,b);c.font='96px Arial';c.fillText('⭐',a/2,b/2+8);});mesh(r,new THREE.PlaneGeometry(.9,.9),st,0,4,1.16);bake(r);
  const fire=new THREE.Group();r.add(fire);const f1=mesh(fire,new THREE.ConeGeometry(.7,3,12),glow('#ff9d3d'),0,-1.5,0),f2=mesh(fire,new THREE.ConeGeometry(.4,2,12),glow('#fff3b0'),0,-1,0);f1.rotation.x=f2.rotation.x=Math.PI;
  const sm=Array.from({length:9},(_,i)=>mesh(scene,new THREE.SphereGeometry(.8,10,8),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.6,depthWrite:false}),0,0,0));
  // כל 40 שניות הטיל ממריא, ואחר כך נוחת בחזרה
  anims.push(t=>{const c=(t+14)%40;let y=0;if(c>=28&&c<34)y=Math.pow((c-28)/6,2.4)*110;else if(c>=34)y=Math.pow((40-c)/6,2)*110;r.position.y=.55+y;fire.visible=c>26.5;fire.scale.y=.8+Math.random()*.5;const big=c>26.5&&c<31||c>38.4;sm.forEach((m,i)=>{const u=(t*(big?.9:.3)+i/9)%1,a=i*2.4;m.position.set(x+px+Math.cos(a)*(.8+u*(big?4.5:1.6)),.5+u*(big?1.8:1.5),z+pz+Math.sin(a)*(.8+u*(big?3.5:1.4)));m.scale.setScalar((big?1.1:.45)+u*(big?1.6:.6));m.material.opacity=(1-u)*(big?.85:.4);});});
  solids.push([x-4.8,x+4.8,z-3.4,z+3.2],[x+px-2.5,x+px+3,z+pz-2.5,z+pz+2.5]);sign(scene,'טיסה לחלל',x+1.2,8.9,z+2.6,'#3a2458',7);},
 villa(x,z){const g=bgroup(x,z),fl=Math.min(S.streak,30),white=tex('plaster','#fbf6ee',3,1),wood=tex('wood','#a8703c',2,1),H=3;
  for(let i=0;i<fl;i++){const y=i*H,s=i%2?-1:1;box(g,9,H-.2,6,white,0,y+(H-.2)/2,0);box(g,9.6,.24,6.6,'#e0d4c4',0,y+H-.1,0);box(g,2.6,H-.2,6.1,wood,s*3.15,y+(H-.2)/2,0);
   [[-3.1,1.5],[0,2.2],[3.1,1.5]].forEach(([d,w])=>bwin(g,d,y+1.5,-3.06,w,1.5,(i+d)%2?'#ffe3a0':'#bfeaff',true));
   if(!i){box(g,4.2,2.5,.14,'#3a3f52',-2,1.35,3);[-3,-2,-1].forEach(d=>pane(g,.9,2.3,'#ffe3a0',d,1.35,3.1));box(g,1.9,2.6,.2,'#ffffff',1.05,1.3,3.06);box(g,1.5,2.4,.24,'#ff5fae',1.05,1.2,3.1);sph(g,.1,gloss('#ffd45e'),1.55,1.2,3.28);bwin(g,3.15,1.6,3.06,1.3,1.4,'#ffe3a0');}
   else{box(g,4.4,2.3,.14,'#3a3f52',-s*1.6,y+1.3,3);[-1.05,0,1.05].forEach((d,k)=>pane(g,.95,2.1,(i+k)%3?'#ffe3a0':'#bfeaff',-s*1.6+d,y+1.3,3.1));bwin(g,s*3.15,y+1.5,3.06,1.3,1.4,'#ffe3a0');
    box(g,5.2,.18,1.5,'#e0d4c4',-s*1.6,y,3.7);box(g,5.2,.85,.07,glass,-s*1.6,y+.5,4.4);box(g,5.2,.09,.12,'#ffffff',-s*1.6,y+.95,4.4);[-2.2,2.2].forEach(d=>{cyl(g,.26,.2,.4,'#c96b2a',-s*1.6+d,y+.3,4);sph(g,.42,'#3fae4a',-s*1.6+d,y+.75,4);});}}
  const top=fl*H;box(g,5,2.4,4,white,1.4,top+1.2,-.7);box(g,2,2.44,4.04,wood,2.9,top+1.2,-.7);const rf=box(g,6,.3,5,'#c8452f',1.4,top+2.6,-.5);rf.rotation.z=-.07;box(g,2.6,1.8,.14,'#3a3f52',.3,top+1.2,1.33);[-.62,.62].forEach(d=>pane(g,1.1,1.6,'#ffe3a0',.3+d,top+1.2,1.42));
  box(g,9.2,.7,.07,glass,0,top+.4,3.1);box(g,9.2,.09,.12,'#ffffff',0,top+.78,3.1);cyl(g,.06,.06,2.4,'#ffffff',-3,top+1.2,1);mesh(g,new THREE.ConeGeometry(1.5,.7,8),'#ff5fae',-3,top+2.5,1);box(g,.9,.3,1.9,'#5ee0c8',-3.1,top+.3,1.1);
  const px=-9.8,pz=0;box(g,4.6,.3,5.6,tex('tile','#f0e6d8',3,3),px,.15,pz);box(g,3.5,.1,4.4,gl('#36c5e8'),px,.3,pz);[-1,1].forEach(s=>{box(g,.3,.2,4.8,'#ffffff',px+s*1.85,.36,pz);box(g,4,.2,.3,'#ffffff',px,.36,pz+s*2.3);});[['#e8413c',-.7,-.9],['#ffd45e',.6,.9]].forEach(([c,a,b])=>{const t=mesh(g,new THREE.TorusGeometry(.48,.2,8,16),c,px+a,.45,pz+b);t.rotation.x=Math.PI/2;});[-.3,.3].forEach(d=>cyl(g,.05,.05,1.2,'#d0d0d8',px+1.9,.8,pz+d));
  [-4.4,-3.3,3.5,4.6].forEach((d,i)=>{rbox(g,.95,.8,.8,'#3fae4a',d,.4,3.75,.12);sph(g,.15,['#ff5fae','#ffd45e','#ffffff','#e8413c'][i],d-.2,.85,3.9);sph(g,.15,['#ffd45e','#ff5fae','#e8413c','#ffffff'][i],d+.25,.82,4);});cyl(g,.07,.07,1.1,'#8a5a33',2.5,.55,4.2);rbox(g,.5,.45,.7,'#3d8bff',2.5,1.2,4.2,.06);
  bake(g);solids.push([x-4.7,x+4.7,z-3.2,z+3.3],[x+px-2.4,x+px+2.4,z+pz-2.9,z+pz+2.9]);sign(scene,'הוילה שלי',x,top+4.3,z+2,'#b4533a');}};
// מאחד את כל החלקים הקבועים בעיר, לפי חומר ואזור. מה שזז (נבדק בהרצת האנימציות) נשאר נפרד
function bakeScene(){scene.updateMatrixWorld(true);const list=scene.children.filter(m=>m.isMesh&&!m.material.isShaderMaterial&&!m.children.length&&m.visible&&!m.userData.keep);
 const sig=m=>[...m.position.toArray(),...m.scale.toArray(),m.rotation.x,m.rotation.y,m.rotation.z,m.visible,m.material.color?m.material.color.getHex():0,m.material.opacity].map(v=>typeof v==='number'?v.toFixed(4):v).join();
 const a=list.map(sig),moving=new Set();[1.3,12.7,29.1,33.3].forEach(t=>{anims.forEach(f=>f(t));list.forEach((m,i)=>{if(sig(m)!==a[i])moving.add(m);});});
 const mk=m=>m.map||m.alphaMap||m.vertexColors?m.uuid:[m.type,m.color&&m.color.getHex(),m.emissive&&m.emissive.getHex(),m.emissiveIntensity,m.roughness,m.metalness,m.opacity,m.transparent,m.side,m.toneMapped,m.depthWrite].join();
 const by=new Map();list.forEach(m=>{if(moving.has(m))return;m.geometry.computeBoundingSphere();if(m.geometry.boundingSphere.radius*Math.max(...m.scale.toArray())>45)return;const k=mk(m.material)+m.castShadow+m.receiveShadow+Math.floor((m.position.x+150)/50);if(!by.has(k))by.set(k,[]);by.get(k).push(m);});
 by.forEach(L=>{if(L.length<2)return;const g=new THREE.Group();scene.add(g);const mat=L[0].material;L.forEach(m=>{m.material=mat;g.add(m);});bake(g);});}
/* ---------- buildings, part two ---------- */
const bdoor=(g,c,f='#ffffff',w=2.4,h=2.8,z=3)=>{box(g,w+.5,h+.3,.24,f,0,(h+.3)/2,z);[-1,1].forEach(s=>{box(g,w/2-.05,h,.2,c,s*w/4,h/2,z+.08);sph(g,.09,'#ffd45e',s*.2,h*.45,z+.24);});};
const post=(g,r,h,c,x,y,z)=>mesh(g,new THREE.CylinderGeometry(r,r,h,10),c,x,y,z);
const done=(g,x,z,w=4.8,f=3.2)=>{bake(g);solids.push([x-w,x+w,z-3.4,z+f]);};
const spire=(g,r,h,c,x,y,z,n=6)=>mesh(g,new THREE.ConeGeometry(r,h,n),c,x,y+h/2,z);
const emo=(t,bg)=>bpic(160,160,(c,w,h)=>{c.fillStyle=bg;c.fillRect(0,0,w,h);c.font='112px Arial';c.fillText(t,w/2,h/2+10);});
Object.assign(BUILD,{
 gym(x,z){const g=bgroup(x,z),C=['#ff5f5f','#ffd45e','#4fc96a','#4a9dff'];
  for(let i=0;i<5;i++)rbox(g,10.4,1,5.6,C[i%4],0,.55+i*1,0,.3);rbox(g,10.8,.9,6,'#8a6bff',0,.45,0,.3);
  [[-4.9,2.5],[4.9,2.5],[-4.9,-2.5],[4.9,-2.5]].forEach(([a,b],i)=>{for(let k=0;k<4;k++)mesh(g,new THREE.CylinderGeometry(.95,.95,1.7,14),C[(i+k)%4],a,.85+k*1.7,b);spire(g,1.3,1.9,C[(i+2)%4],a,6.8,b,14);sph(g,.28,'#ffffff',a,8.8,b);});
  const ar=mesh(g,new THREE.TorusGeometry(1.9,.55,10,18,Math.PI),'#ff7ec8',0,1.5,3);[-1.9,1.9].forEach(d=>mesh(g,new THREE.CylinderGeometry(.55,.55,1.5,12),'#ff7ec8',d,.75,3));box(g,3,3,.1,'#2a1640',0,1.5,2.86);const ci=mesh(g,new THREE.CircleGeometry(1.5,18,0,Math.PI),'#2a1640',0,2.2,2.92);
  for(let i=0;i<34;i++){const a=i*2.4,r=Math.sqrt(i/34);sph(g,.5,C[i%4],Math.cos(a)*r*3.7,5.55+(1-r)*.9,Math.sin(a)*r*1.9);}
  const sl=box(g,1.5,.25,5,'#ffd45e',3.1,2.5,3.1);sl.rotation.x=1.02;[-.75,.75].forEach(d=>{const q=box(g,.2,.6,5,'#ff9d3d',3.1+d,2.6,3.2);q.rotation.x=1.02;});
  [-2.6,0,2.6].forEach((d,i)=>{mesh(g,new THREE.PlaneGeometry(1.6,1.6),emo(['🐸','🐼','🦄'][i],C[(i+1)%4]),d,2.9,-2.83).rotation.y=Math.PI;});
  done(g,x,z,6,3.3);solids.push([x+2.2,x+4,z+3.2,z+4.9]);sign(scene,'ג\'ימבורי',x,7.6,z+2,'#c2417f',6);},
 hotel(x,z){const g=bgroup(x,z),wall=tex('plaster','#ffe9dc',3,4),pk='#e0608f';
  box(g,11,15,6,wall,0,7.5,0);box(g,11.3,1.2,6.3,'#c98a6a',0,.6,0);box(g,11.6,.5,6.6,pk,0,15.2,0);[-5.3,5.3].forEach(d=>box(g,.5,15,6.3,pk,d,7.5,0));
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){const X=[-4,-2.2,2.2,4][c],y=5.2+r*2.6;box(g,1.5,1.9,.14,'#ffffff',X,y,3);pane(g,1.25,1.65,(r*3+c*5)%4?'#ffe3a0':'#bfeaff',X,y,3.09);box(g,1.7,.14,.9,'#ffffff',X,y-1,3.4);box(g,1.7,.5,.06,[pk,'#5ee0c8'][(r+c)%2],X,y-.68,3.82);pane(g,1.25,1.65,(r+c)%3?'#ffe3a0':'#bfeaff',X,y,-3.04,true);}
  box(g,2.1,11.6,.3,'#8fb8cc',0,9.2,3);[-1,1].forEach(s=>box(g,.14,11.6,1.3,'#ffffff',s*1,9.2,3.5));
  box(g,6.4,.35,2.6,pk,0,3.75,3.9);box(g,6.5,.14,2.7,gloss('#ffd45e'),0,3.55,3.9);[-2.9,2.9].forEach(d=>post(g,.14,3.5,gloss('#ffd45e'),d,1.75,4.9));bdoor(g,'#3a6f8a',gloss('#ffd45e'));box(g,2.2,.05,2.4,'#c8102e',0,.1,4.3);
  [-4.2,4.2].forEach(d=>{cyl(g,.45,.35,.7,'#c96b2a',d,.35,3.6);sph(g,.75,'#3fae4a',d,1.2,3.6);});
  for(let i=0;i<5;i++)mesh(g,new THREE.PlaneGeometry(1.3,1.3),bpic(64,64,(q,w,h)=>{q.fillStyle=pk;q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='900 54px Rubik,Arial';q.fillText('מלון★★'[i],w/2,h/2+4);}),3-i*1.5,16.3,2.9);
  [[-3.4,-1],[3.4,-1]].forEach(([a,b],i)=>{post(g,.06,2.2,'#ffffff',a,16.5,b);spire(g,1.5,.7,i?'#5ee0c8':'#ff5fae',a,17.4,b,8);});
  const px=-8.4;box(g,3.9,.35,6.4,tex('tile','#f0e6d8',2,4),px,.17,0);box(g,2.9,.1,5.3,gl('#36c5e8'),px,.36,0);
  const c3=new THREE.CatmullRomCurve3([[-4.6,15.2,-1.5],[-6.6,14,-1],[-9.4,11.6,.6],[-8.4,9.2,2.4],[-6.6,7,.4],[-8,5,-1.6],[-9.6,3,0],[-8.4,1,1.6]].map(p=>new THREE.Vector3(...p)));mesh(g,new THREE.TubeGeometry(c3,60,.62,8,false),gloss('#2fd0d8'),0,0,0);[[-9.9,10.8,.8],[-9.9,3,-.4]].forEach(([a,h,b])=>post(g,.14,h,'#ffffff',a,h/2,b));
  const cab=box(scene,1.7,1.9,.8,gl('#fff3b8'),x,5,z+3.5);anims.push(t=>cab.position.y=8.9+Math.sin(t*.45)*4.6);
  done(g,x,z,6,3.4);solids.push([x+px-2,x+px+2,z-3.3,z+3.3]);sign(scene,'מלון ופארק מים',x,5.1,z+5.1,'#a8466f',6);},
 stage(x,z){const g=bgroup(x,z),C=['#ff5fae','#5ee0c8','#ffd45e','#8a6bff'];
  box(g,9.4,1.1,6,'#2a2038',0,.55,0);box(g,9.5,.12,6.1,gl('#ff5fae'),0,1.1,0);box(g,9.2,.1,5.8,tex('wood','#8a5a3a',3,2),0,1.17,0);[0,1,2].forEach(i=>box(g,3,.36*(3-i),.5,'#4a3a5e',0,.18*(3-i),3.2+i*.45));
  const sc=bpic(512,256,(c,w,h)=>{const q=c.createLinearGradient(0,0,w,h);C.forEach((k,i)=>q.addColorStop(i/3,k));c.fillStyle=q;c.fillRect(0,0,w,h);c.fillStyle='#fff';c.strokeStyle='#2a0f3d';c.lineWidth=12;c.font='900 84px Rubik,Arial';c.strokeText('♪ הופעה! ♪',w/2,h/2);c.fillText('♪ הופעה! ♪',w/2,h/2);});
  box(g,7.6,4,.3,'#14101c',0,3.8,-2.6);mesh(g,new THREE.PlaneGeometry(7.2,3.6),sc,0,3.8,-2.43);const bk=mesh(g,new THREE.PlaneGeometry(7.2,3.6),sc,0,3.8,-2.77);bk.rotation.y=Math.PI;
  [-4.4,4.4].forEach(a=>{[-2.6,2.6].forEach(b=>{for(let k=0;k<7;k++){box(g,.5,.08,.5,'#c8ccd8',a,1.3+k,b);}[-.2,.2].forEach(d=>[-.2,.2].forEach(e=>box(g,.07,6.6,.07,'#c8ccd8',a+d,4.4,b+e)));});});[-2.6,2.6].forEach(b=>[7.4,7.8].forEach(y=>box(g,9.3,.1,.1,'#c8ccd8',0,y,b)));[-4.4,4.4].forEach(a=>box(g,.4,.5,5.6,'#c8ccd8',a,7.6,0));
  const as=new THREE.Shape();as.absarc(0,0,5,0,Math.PI,false);as.absarc(0,0,4.55,Math.PI,0,true);const aq=new THREE.ExtrudeGeometry(as,{depth:6.2,bevelEnabled:false,curveSegments:20});aq.translate(0,0,-3.1);mesh(g,aq,'#6b3fd0',0,7.7,0).scale.y=.46;mesh(g,new THREE.TorusGeometry(4.8,.16,6,26,Math.PI),gl('#ff7ec8'),0,7.7,3.12).scale.y=.46;
  [-3.5,3.5].forEach(d=>{for(let k=0;k<3;k++){box(g,1.3,1.1,1,'#1a1620',d,1.8+k*1.12,1.9);[.28].forEach(()=>{const q=mesh(g,new THREE.CircleGeometry(.4,16),'#5a5566',d,1.8+k*1.12,2.42);});}});
  const dr=mesh(g,new THREE.CylinderGeometry(.7,.7,.7,16),'#e8413c',0,2,-1);dr.rotation.x=Math.PI/2;mesh(g,new THREE.CircleGeometry(.62,16),'#ffffff',0,2,-.64);[-.8,.8].forEach(d=>{cyl(g,.38,.38,.5,'#e8413c',d,2.1,-.8);cyl(g,.5,.5,.04,gloss('#ffd45e'),d*1.5,3,-1);post(g,.03,1.8,'#c8ccd8',d*1.5,2.1,-1);});post(g,.04,1.5,'#c8ccd8',0,1.9,1.2);sph(g,.15,'#2a2a34',0,2.7,1.2);
  done(g,x,z,4.9,3.1);
  C.forEach((c,i)=>{const s=new THREE.Group();s.position.set(x-3+i*2,7.3,z+2.6);scene.add(s);const k=mesh(s,new THREE.CylinderGeometry(.12,1,6,12,1,true),new THREE.MeshBasicMaterial({color:col(c),transparent:true,opacity:.3,side:THREE.DoubleSide,depthWrite:false}),0,-3,0);cyl(s,.25,.2,.4,'#1a1620',0,0,0);anims.push(t=>{s.rotation.z=Math.sin(t*1.6+i*1.4)*.5;s.rotation.x=.25+Math.sin(t+i)*.15;});});
  sign(scene,'הבמה',x,11.1,z+2,'#3a2458',6);},
 games(x,z){const g=bgroup(x,z),pu='#6b3fd0';
  const sh=new THREE.Shape();[[-3,0],[3,0],[3,3.6],[3.4,4.2],[2,4.9],[1.5,8.3],[2.9,8.8],[2.9,10.8],[-3,10.8]].forEach((p,i)=>i?sh.lineTo(...p):sh.moveTo(...p));
  [[-3.9,.5,'#ff5fae'],[3.9,.5,'#ff5fae']].forEach(([a,w,c])=>{const q=new THREE.ExtrudeGeometry(sh,{depth:w,bevelEnabled:false});q.translate(0,0,-w/2);const m=mesh(g,q,c,a,0,0);m.rotation.y=-Math.PI/2;});
  box(g,7.4,3.8,5.8,pu,0,1.9,0);box(g,7.4,7,4.3,'#2a1a5a',0,7.1,-.8);box(g,7.4,1.9,5.7,pu,0,9.8,0);
  const mr=bpic(768,190,(c,w,h)=>{c.fillStyle='#ffd45e';c.fillRect(0,0,w,h);c.fillStyle='#c2317f';c.font='900 118px Rubik,Arial';c.fillText('עולם המשחקים',w/2,h/2+6);});mesh(g,new THREE.PlaneGeometry(7.1,1.65),mr,0,9.8,2.95);const mb=mesh(g,new THREE.PlaneGeometry(7.1,1.65),mr,0,9.8,-3.02);mb.rotation.y=Math.PI;
  const con=box(g,7.4,.3,2.1,'#ff9d3d',0,4.35,2.6);con.rotation.x=.38;
  [[1,'#e8413c'],[1.8,'#3fbf5f'],[2.6,'#3d8bff']].forEach(([a,c],i)=>mesh(g,new THREE.CylinderGeometry(.3,.34,.25,14),c,a,4.75-(i%2)*.15,2.3+(i%2)*.4));
  for(let i=0;i<7;i++)box(g,1.1,7.2,.1,RB[i],-3.3+i*1.1,7,-2.98).scale.y=.8;
  bdoor(g,'#1b1038',gl('#5ee0ff'));[-2.6,2.6].forEach(d=>{box(g,1.2,1.5,.12,'#14101c',d,1.9,2.95);box(g,.14,.7,.1,gl('#ffd45e'),d,2,3.03);});
  bulbs(g,Array.from({length:13},(_,i)=>[-3.5+i*.583,8.8,2.95]));bake(g);solids.push([x-4.3,x+4.3,z-3.4,z+3.3]);
  const js=new THREE.Group();js.position.set(x-1.9,4.5,z+2.5);scene.add(js);post(js,.1,1,'#d8d8e0',0,.5,0);ball(js,.36,gloss('#ff2f6d'),0,1.15,0);anims.push(t=>{js.rotation.z=Math.sin(t*2)*.35;js.rotation.x=Math.cos(t*2.7)*.25;});
  // מסך המשחק: דמות שאוכלת נקודות
  const cv=document.createElement('canvas');cv.width=256;cv.height=128;const c=cv.getContext('2d'),tx=srgb(new THREE.CanvasTexture(cv));const sm=mesh(scene,new THREE.PlaneGeometry(7,3.3),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}),x,6.75,z+1.72);sm.rotation.x=-.145;let fr=-1;anims.push(t=>{const f=Math.floor(t*8);if(f===fr||Math.abs(me.position.x-x)>50)return;fr=f;c.fillStyle='#0a0630';c.fillRect(0,0,256,128);const X=(f*6)%300-20;c.fillStyle='#ffe27a';for(let i=0;i<9;i++)if(i*30+15>X){c.beginPath();c.arc(i*30+15,64,5,0,7);c.fill();}const m=f%2?.25:.05;c.fillStyle='#ffd45e';c.beginPath();c.moveTo(X,64);c.arc(X,64,24,m*Math.PI,(2-m)*Math.PI);c.fill();c.font='40px Arial';c.fillText('👾',X-76,79);tx.needsUpdate=true;});},
 safari(x,z){const g=bgroup(x,z),w1='#9a6a3c',w2='#7a4f2a',th='#d8b45a';
  for(let i=0;i<20;i++){const a=-4.75+i*.5;if(Math.abs(a)>2.2)post(g,.25,2.5+(i%3)*.3,i%2?w1:w2,a,1.3,2.8);post(g,.25,2.5+(i%3)*.3,i%2?w2:w1,a,1.3,-2.9);}
  for(let i=0;i<11;i++)[-4.75,4.75].forEach(a=>post(g,.25,2.5+(i%3)*.3,i%2?w1:w2,a,1.3,-2.6+i*.52));box(g,9.3,.1,5.6,'#c8a860',0,.06,0);
  [-2.7,2.7].forEach(a=>{[[-.55,-.55],[.55,-.55],[-.55,.55],[.55,.55]].forEach(([b,c])=>post(g,.17,5.4,w2,a+b,2.7,2.5+c));box(g,1.9,.25,1.9,w1,a,5,2.5);[[0,1],[0,-1],[1,0],[-1,0]].forEach(([b,c])=>box(g,b?.12:1.9,.6,c?.12:1.9,w1,a+b*.9,5.5,2.5+c*.9));[[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([b,c])=>post(g,.07,1.5,w2,a+b,6.1,2.5+c));spire(g,1.7,1.5,th,a,6.8,2.5,8);});
  const beam=post(g,.28,4.2,w2,0,4.3,2.7);beam.rotation.z=Math.PI/2;[-1.4,1.4].forEach(d=>{const t=mesh(g,new THREE.TorusGeometry(.75,.13,6,12,2),'#fff6e0',d,4.7,2.7);t.rotation.z=d>0?-.4:1.6;});
  [-1,1].forEach(s=>{const q=box(g,1.5,2.5,.16,w1,s*1.55,1.3,3.1);q.rotation.y=s*.9;});box(g,3,.06,2,'#e0c080',0,.1,3.6);
  [[-3.9,3.5],[4,3.5],[-4.3,-3.3],[3.6,-3.2],[0,-3.3]].forEach(([a,b])=>{for(let k=0;k<5;k++){const l=mesh(g,new THREE.ConeGeometry(.22,1.5,4),k%2?'#3fae4a':'#2f8a3a',a+Math.sin(k*1.26)*.3,.7,b+Math.cos(k*1.26)*.3);l.rotation.set(Math.cos(k*1.26)*.5,0,-Math.sin(k*1.26)*.5);}});
  done(g,x,z,5.1,3.1);[[4,-.9,-.7,.9],[6,2.7,-.9,.9],[0,.4,.9,.75]].forEach(([i,a,b,s],n)=>{const q=beast(SAF[i]);bake(q);q.scale.setScalar(s);q.position.set(x+a,.6,z+b);q.rotation.y=-Math.PI/2+(n-1)*.5;scene.add(q);anims.push(t=>q.position.y=.6+Math.abs(Math.sin(t*1.3+n*2))*.22);});
  sign(scene,'הספארי',x,5.8,z+3.6,'#6a4a1a',4);},
 station(x,z){const g=bgroup(x,z),br=tex('plaster','#c8553d',3,1),cr='#fff0d8',gr='#1f6a5a';
  box(g,10,4.2,3.6,br,0,2.1,-1.6);box(g,10.2,.4,3.8,cr,0,.2,-1.6);box(g,10.3,.25,3.9,cr,0,4.25,-1.6);const r=prism(g,4.4,1.5,10.6,gr,0,4.35,-1.6);r.rotation.y=Math.PI/2;
  box(g,2.6,7.2,3,br,0,3.6,-1.7);box(g,3,.25,3.4,cr,0,7.2,-1.7);const tp=spire(g,2.3,1.9,gr,0,7.3,-1.7,4);tp.rotation.y=Math.PI/4;[1,-1].forEach(s=>{const c=mesh(g,new THREE.CylinderGeometry(.9,.9,.12,22),'#ffffff',0,5.9,-1.7+s*1.53);c.rotation.x=Math.PI/2;mesh(g,new THREE.TorusGeometry(.9,.1,6,22),gloss('#ffd45e'),0,5.9,-1.7+s*1.58);box(g,.1,.6,.05,'#2a0f3d',0,6.15,-1.7+s*1.62);box(g,.45,.1,.05,'#2a0f3d',s*.2,5.9,-1.7+s*1.62);});
  [-3.8,-2.2,2.2,3.8].forEach(d=>[1,-1].forEach(s=>{const Z=-1.6+s*1.82;box(g,1.15,2.3,.1,cr,d,1.9,Z);pane(g,.9,1.5,'#ffe3a0',d,1.7,Z+s*.07,s<0);const a=mesh(g,new THREE.CircleGeometry(.45,12,0,Math.PI),gl('#ffe3a0'),d,2.45,Z+s*.07);if(s<0)a.rotation.y=Math.PI;}));box(g,1.7,2.7,.14,gr,0,1.45,.03);
  box(g,11,.2,1,'#c8b8a0',0,.1,.7);[-4.8,-1.6,1.6,4.8].forEach(d=>{post(g,.1,3.3,gr,d,1.7,1);});const cn=box(g,11.2,.16,2.6,'#2f9e88',0,3.5,.5);cn.rotation.x=.12;for(let i=0;i<11;i++)box(g,.5,.5,.06,i%2?cr:gr,-5+i,3.15,1.78);
  [-3.2,3.2].forEach(d=>{box(g,1.6,.1,.5,'#a8703c',d,.65,.65);box(g,1.6,.5,.08,'#a8703c',d,1,.42);});
  for(let i=0;i<27;i++)box(g,.35,.08,2,'#6a4a30',-8.5+i*1,.06,3);[-.65,.65].forEach(d=>box(g,27,.12,.12,'#9aa0ac',4.5,.16,3+d));bake(g);solids.push([x-5.6,x+5.6,z-3.5,z+1.2]);},
 fashion(x,z){const g=bgroup(x,z),L='#d8a8f0',gold=gloss('#ffd45e');
  rbox(g,9,5.6,5.8,L,0,2.8,0,.5);rbox(g,9.3,.5,6,'#8a3b9a',0,5.8,0,.2);box(g,9.1,.4,5.9,'#8a3b9a',0,.2,0);
  [-3,3].forEach((d,i)=>{box(g,2.3,3.4,.2,gold,d,2.3,2.95);pane(g,2,3.1,'#fff0f8',d,2.3,3.07);post(g,.05,1,'#8a8fa0',d,1.2,3.2);spire(g,.62,1.5,['#ff5fae','#3d8bff'][i],d,1.4,3.25,12);cyl(g,.24,.2,.7,['#ff5fae','#3d8bff'][i],d,3,3.25);sph(g,.2,'#f4dcc8',d,3.55,3.25);});
  bdoor(g,'#8a3b9a',gold);box(g,2,.05,2.3,'#ff5fae',0,.1,4.2);[-1.2,1.2].forEach(d=>[3.4,4.1,4.8].forEach(b=>sph(g,.11,gl('#fff3b8'),d,.15,b)));
  const s=new THREE.Shape();s.moveTo(-3,0);s.lineTo(-1.4,0);s.quadraticCurveTo(.6,.35,1.5,1.9);s.lineTo(1.75,0);s.lineTo(2.15,0);s.lineTo(2.7,3.1);s.quadraticCurveTo(1.6,3.2,1.1,2.5);s.quadraticCurveTo(-.2,.95,-1.7,.95);s.quadraticCurveTo(-3.1,.9,-3,0);const q=new THREE.ExtrudeGeometry(s,{depth:1.2,bevelEnabled:true,bevelSize:.1,bevelThickness:.12,bevelSegments:2,curveSegments:10});q.translate(0,0,-.6);mesh(g,q,gloss('#ff2f8d'),0,6.2,0);sph(g,.35,gold,-1.9,7.25,.1);
  [-2.9,0,2.9].forEach((d,i)=>mesh(g,new THREE.PlaneGeometry(2,2.6),emo(['👗','👠','🎀'][i],'#f8d8ff'),d,2.9,-2.97).rotation.y=Math.PI);
  done(g,x,z);sign(scene,NAMES.fashion,x,5.4,z+3.6,'#8a3b9a',6);},
 snow(x,z){const g=bgroup(x,z),I=gloss('#a8e0ff'),sn='#f4fbff';
  mesh(g,new THREE.SphereGeometry(4.2,18,9,0,Math.PI*2,0,Math.PI/2),sn,0,0,-.4).scale.set(1.08,1.05,.72);for(let r=0;r<4;r++)mesh(g,new THREE.TorusGeometry(4.2*Math.cos(r*.34+.14),.05,4,28),'#b8dcf0',0,4.35*Math.sin(r*.34+.14),-.4).rotation.x=Math.PI/2;g.children.slice(-4).forEach(m=>m.scale.set(1.08,.72,1));
  const t=mesh(g,new THREE.CylinderGeometry(1.9,1.9,2,16,1,false,-Math.PI/2,Math.PI),sn,0,1.1,2.3);t.rotation.x=-Math.PI/2;vault(g,1.9,1.5,sn,0,1.1,2.5);[-1.6,1.6].forEach(d=>box(g,.6,1.2,1.5,sn,d,.6,2.5));box(g,2.7,1.3,.1,'#1b3a5a',0,.65,3.22);const dc=mesh(g,new THREE.CircleGeometry(1.35,16,0,Math.PI),'#1b3a5a',0,1.3,3.27);
  [[-4.1,-1.5,6.5],[4.1,-1.5,7.4],[-2.6,-2.6,8.6],[2.7,-2.7,9.4],[0,-2.9,11],[-4.3,1,4],[4.4,1,4.4]].forEach(([a,b,h],i)=>{const q=spire(g,.95,h,i%2?I:gloss('#d0c8ff'),a,0,b,6);q.rotation.z=-a*.03;});
  const sx=-3.5,sz=3.1;sph(g,.75,sn,sx,.6,sz);sph(g,.55,sn,sx,1.6,sz);sph(g,.4,sn,sx,2.35,sz);[-.14,.14].forEach(d=>sph(g,.06,'#1a1a22',sx+d,2.45,sz+.37));const n=mesh(g,new THREE.ConeGeometry(.09,.5,6),'#ff8a1a',sx,2.33,sz+.55);n.rotation.x=Math.PI/2;cyl(g,.3,.3,.45,'#2a2a34',sx,2.9,sz);cyl(g,.5,.5,.06,'#2a2a34',sx,2.7,sz);mesh(g,new THREE.TorusGeometry(.38,.12,6,14),'#e8413c',sx,2,sz).rotation.x=Math.PI/2;
  done(g,x,z,4.9,3.5);const fl=Array.from({length:16},(_,i)=>sph(scene,.1,gl('#ffffff'),x,0,z));anims.push(t=>fl.forEach((m,i)=>{const u=(t*.12+i/16)%1;m.position.set(x-4.5+(i*3.7%9)+Math.sin(t+i)*.4,10-u*10,z-2+(i*2.3%6));}));sign(scene,NAMES.snow,x,6.2,z+3.4,'#5b7bd6',6);},
 salon(x,z){const g=bgroup(x,z),p='#ffb0d4',gold=gloss('#ffd45e');
  rbox(g,9,5,5.8,p,0,2.5,0,.6);rbox(g,9.3,.5,6.1,'#c2417f',0,5.2,0,.2);box(g,9.1,.4,5.9,'#c2417f',0,.2,0);bdoor(g,'#c2417f','#ffffff');
  [-3,3].forEach(d=>{const m=mesh(g,new THREE.CircleGeometry(1.15,24),gl('#e8f8ff'),d,2.5,3);m.scale.y=1.25;const r=mesh(g,new THREE.TorusGeometry(1.2,.16,6,24),gold,d,2.5,3);r.scale.y=1.25;});
  for(let k=0;k<8;k++)box(g,1.15,.1,1.1,k%2?'#ffffff':'#ff5fae',-4.03+k*1.15,4.45,3.4).rotation.x=.35;
  cyl(g,1,1,2.2,gloss('#2a2034'),-2.2,6.5,0);cyl(g,.85,.85,1,gold,-2.2,8,0);const ls=mesh(g,new THREE.CylinderGeometry(.68,.68,2,16),'#e0104a',-2.2,9.4,0),tp=mesh(g,new THREE.SphereGeometry(.68,14,8),'#e0104a',-2.2,10.4,0);tp.scale.set(1,1.1,1);
  cyl(g,.55,.55,1.9,'#8a6bff',2.4,6.5,0);cyl(g,.5,.5,.2,gold,2.4,7.5,0);const br=box(g,.14,2.4,.14,'#2a2034',2.9,8.2,0);br.rotation.z=-.5;rbox(g,1.2,.9,.5,'#ff9ecb',3.6,9.3,0,.2);
  [-3,0,3].forEach((d,i)=>mesh(g,new THREE.PlaneGeometry(2,2),emo(['💅','💇','💄'][i],'#ffe0f0'),d,2.6,-2.97).rotation.y=Math.PI);
  bulbs(g,[-3,3].flatMap(d=>Array.from({length:10},(_,i)=>[d+Math.cos(i*.628)*1.42,2.5+Math.sin(i*.628)*1.72,3.1])));done(g,x,z);sign(scene,NAMES.salon,x,6.4,z+3.4,'#c2417f',6);},
 cafe(x,z){const g=bgroup(x,z),w=tex('wood','#c48a58',3,2),cr='#fff3dc',br='#7a4a30';
  box(g,9,5,5.8,w,0,2.5,0);box(g,9.2,.5,6,br,0,.25,0);box(g,9.5,.4,6.3,br,0,5.2,0);bdoor(g,'#2f9e77',cr);[-3.05,3.05].forEach(d=>{bwin(g,d,2.3,2.95,2.1,2.2,'#ffe3a0',false,cr);bwin(g,d,2.5,-2.95,2,2,'#ffe3a0',true,cr);});mesh(g,new THREE.PlaneGeometry(2,2),emo('🧁','#fff3dc'),0,2.6,-2.96).rotation.y=Math.PI;
  for(let k=0;k<9;k++){box(g,1,.1,1.5,k%2?cr:'#e8413c',-4+k,4.2,3.5).rotation.x=.36;}
  mesh(g,new THREE.CylinderGeometry(2.9,2.9,.25,24),'#ffffff',0,5.55,0);mesh(g,new THREE.CylinderGeometry(2,1.35,2.5,22),'#ffffff',0,6.95,0);mesh(g,new THREE.CylinderGeometry(2.02,1.86,.6,22),'#ff7eb6',0,7.5,0);cyl(g,1.8,1.8,.1,br,0,8.18,0);mesh(g,new THREE.TorusGeometry(.75,.22,8,16),'#ffffff',2.2,7.1,0);
  [[-3.7,4.4],[3.7,4.4]].forEach(([a,b],i)=>{cyl(g,.75,.75,.1,cr,a,1.05,b);post(g,.07,2.9,br,a,1.45,b);spire(g,1.35,.7,i?'#5ee0c8':'#ff5fae',a,2.8,b,8);[-.95,.95].forEach(d=>{cyl(g,.32,.32,.1,'#e8413c',a+d,.6,b);post(g,.05,.6,br,a+d,.3,b);});cyl(g,.14,.1,.2,'#ffffff',a+.25,1.2,b+.2);});
  done(g,x,z);solids.push([x-5,x-2.5,z+3.6,z+5.2],[x+2.5,x+5,z+3.6,z+5.2]);
  const st=Array.from({length:5},()=>mesh(scene,new THREE.SphereGeometry(.4,8,6),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.5,depthWrite:false}),x,8,z));anims.push(t=>st.forEach((m,i)=>{const u=(t*.25+i/5)%1;m.position.set(x+Math.sin(t+i*2)*.5,8.4+u*3,z);m.scale.setScalar(.6+u);m.material.opacity=(1-u)*.5;}));sign(scene,NAMES.cafe,x,5.3,z+4.1,'#8a5a48',6);},
 garden(x,z){const g=bgroup(x,z),f='#ffffff',gn='#2f9e4a';
  box(g,9,.7,5.8,tex('plaster','#d88a5a',3,1),0,.35,0);box(g,8.6,.1,5.4,'#5a3a24',0,.72,0);
  for(let i=0;i<=6;i++){const a=-4.4+i*1.467;[-2.8,2.8].forEach(b=>box(g,.13,3.4,.13,f,a,2.1,b));[-1,1].forEach(s=>{const q=box(g,.13,3.35,.13,f,a,4.72,s*1.42);q.rotation.x=s*1.0;});}
  [-2.8,2.8].forEach(b=>[1.9,3.8].forEach(y=>box(g,9,.13,.13,f,0,y,b)));box(g,9,.18,.18,f,0,5.62,0);[-4.4,4.4].forEach(a=>[1.9,3.8].forEach(y=>box(g,.13,.13,5.7,f,a,y,0)));
  const gs=std({color:'#c8f4ff',roughness:.05,metalness:.2,transparent:true,opacity:.22});[-2.8,2.8].forEach(b=>box(g,8.9,3.1,.04,gs,0,2.3,b));[-1,1].forEach(s=>{const q=box(g,8.9,3.3,.04,gs,0,4.72,s*1.42);q.rotation.x=s*1.0;});[-4.4,4.4].forEach(a=>box(g,.04,3.1,5.6,gs,a,2.3,0));
  for(let i=0;i<14;i++){const a=-3.8+(i%7)*1.25,b=i<7?-1.5:1.1;if(Math.abs(a)<1&&b>0)continue;post(g,.05,1,gn,a,1.2,b);sph(g,.5,i%2?'#4cc45a':gn,a,1.5+(i%3)*.3,b);sph(g,.2,['#e8413c','#ffd45e','#ff5fae','#ff8a1a'][i%4],a+.2,2+(i%3)*.3,b+.3);}
  bdoor(g,'#5cc46a',f,2.2,2.7,2.9);
  const sx=-5.4;post(g,.14,6,gn,sx,3,2);[[2,.7],[3.4,-.7]].forEach(([y,d])=>{const l=sph(g,.7,'#4cc45a',sx+d,y,2);l.scale.set(1,.2,.5);l.rotation.z=d*.5;});
  [-3.4,-2.4,2.4,3.4].forEach((a,i)=>{box(g,.9,.35,.7,'#a8703c',a,.2,3.6);['#ff5fae','#ffd45e','#8a6bff'].forEach((c,k)=>{sph(g,.15,c,a-.28+k*.28,.62,3.6);post(g,.03,.3,gn,a-.28+k*.28,.42,3.6);});});
  const fl=bgroup(x+sx,z+2.15,6.1);for(let i=0;i<14;i++){const p=sph(fl,.42,i%2?'#ffc21a':'#ffd45e',Math.cos(i*.449)*1.1,Math.sin(i*.449)*1.1,0);p.scale.set(1.3,.6,.35);p.rotation.z=i*.449;}mesh(fl,new THREE.SphereGeometry(.75,14,8),'#6a3f1a',0,0,.05).scale.z=.4;[-.22,.22].forEach(d=>sph(fl,.1,gl('#ffffff'),d,.12,.34));const sm=mesh(fl,new THREE.TorusGeometry(.25,.05,5,12,Math.PI),gl('#ffffff'),0,-.1,.36);sm.rotation.z=Math.PI;bake(fl);anims.push(t=>fl.rotation.z=Math.sin(t*1.2)*.25);
  done(g,x,z,4.9,3.9);solids[solids.length-1][3]=z+3.2;sign(scene,NAMES.garden,x+.6,6.9,z+2.6,'#2f7d3a',5);},
 kaurhome(x,z){const g=bgroup(x,z),b='#38d6c0',p='#ff5fae',y='#ffd45e';
  const egg=mesh(g,new THREE.SphereGeometry(4,24,16),b,0,3.4,-.3);egg.scale.set(1.08,1.12,.78);cyl(g,4,4.3,.4,'#0f8a78',0,.2,-.2).scale.z=.76;
  [-1.5,1.5].forEach(d=>{const q=sph(g,1.15,'#ffffff',d,6.1,2);sph(g,1.16,'#ffffff',d,6.1,2);});
  const m=mesh(g,new THREE.CylinderGeometry(1.9,1.9,.5,20,1,false,-Math.PI/2,Math.PI),'#5a0f3a',0,1.6,2.85);m.rotation.x=-Math.PI/2;box(g,3.6,1.7,.5,'#5a0f3a',0,.85,2.85);box(g,2.4,.16,1.3,'#ff6f91',0,.12,3.5);for(let i=0;i<4;i++)spire(g,.24,.5,'#ffffff',-1.05+i*.7,0,0,4).position.set(-1.05+i*.7,2.85-Math.abs(i-1.5)*.18,3.15);g.children.slice(-4).forEach(t=>t.rotation.x=Math.PI);
  [-1,1].forEach(s=>{for(let i=0;i<9;i++){const u=i/8;sph(g,.72-u*.32,Math.floor(i/2)%2?y:p,s*(3.9+Math.sin(u*1.6)*1),2.6+u*3.6,-.2);}sph(g,.5,p,s*4.9,6.6,-.2);});
  [[-2.8,4.4],[2.9,4.2],[-2.4,2],[2.6,2.2],[0,4.6],[-3.2,3.2],[3.3,3.1]].forEach(([a,c],i)=>{const r=Math.sqrt(Math.max(.05,1-(a/4.32)**2-((c-3.4)/4.48)**2));sph(g,.36,[y,p,'#8a6bff','#ffffff'][i%4],a,c,-.3+r*3.1).scale.z=.4;});
  RB.slice(0,5).forEach((c,i)=>{for(let k=0;k<4;k++)sph(g,.24-k*.03,c,-1+i*.5+Math.sin(k+i)*.14,7.9+k*.36,-.4);});
  [-1.7,1.7].forEach((d,i)=>bwin(g,d,3.4,-3.35,1.4,1.5,'#ffe3a0',true,p));done(g,x,z,4.9,3.2);
  const ey=[-1.5,1.5].map(d=>sph(scene,.5,gl('#140a26'),x+d,6.1,z+3));anims.push(t=>ey.forEach((e,i)=>{const s=i?1.5:-1.5,k=Math.max(-1,Math.min(1,(me.position.x-x)/10));e.position.set(x+s+k*.5,6+Math.sin(t*.7)*.12,z+2.9-Math.abs(k)*.15);e.scale.y=t%3.6<.13?.1:1;}));sign(scene,NAMES.kaurhome,x,10.2,z+1,'#0f8a78',6);},
 studio(x,z){const g=bgroup(x,z),W='#ffffff';
  box(g,8.4,4.8,5.6,W,0,2.4,0);box(g,8.7,.35,5.9,'#2b6fd0',0,4.95,0);box(g,8.6,.35,5.8,'#2b6fd0',0,.18,0);bdoor(g,'#ff8a1a','#2b6fd0');
  const sp=(c,a,b,s,bk)=>{const Z=bk?-2.83:2.83;[[0,0,.55],[.5,.3,.3],[-.45,.35,.25],[.15,-.55,.28],[-.35,-.3,.22],[.05,.65,.18]].forEach(([p,q,r])=>{const m=mesh(g,new THREE.CircleGeometry(r*s,14),c,a+p*s,b+q*s,Z+(bk?-1:1)*Math.random()*.02);if(bk)m.rotation.y=Math.PI;});};
  [['#ff5fae',-3,3.4,1.3],['#3fbf5f',2.9,1.5,1.2],['#ffd45e',2.5,3.6,1],['#8a6bff',-2.6,1.4,1]].forEach(a=>{sp(...a);sp(...a,true);});
  [[-4.5,2.9,'#e8413c',7.6],[4.5,2.9,'#3d8bff',7.6],[-4.5,-2.7,'#3fbf5f',6.8],[4.5,-2.7,'#ffd45e',6.8]].forEach(([a,b,c,h])=>{mesh(g,new THREE.CylinderGeometry(.5,.5,h,6),c,a,h/2,b);mesh(g,new THREE.CylinderGeometry(.16,.5,.9,6),'#f4d4a8',a,h+.45,b);spire(g,.17,.35,c,a,h+.88,b,6);cyl(g,.54,.54,.3,'#ff9ecb',a,.15,b);cyl(g,.53,.53,.2,'#c8ccd8',a,.42,b);});
  const s=new THREE.Shape();s.absellipse(0,0,2.7,1.9,0,Math.PI*2);const ho=new THREE.Path();ho.absellipse(1.4,-.75,.45,.38,0,Math.PI*2);s.holes.push(ho);const q=new THREE.ExtrudeGeometry(s,{depth:.25,bevelEnabled:false,curveSegments:20});mesh(g,q,'#d8a060',0,7.1,.2);RB.slice(0,6).forEach((c,i)=>{const m=sph(g,.42,c,Math.cos(i*.75+.3)*1.75,7.2+Math.sin(i*.75+.3)*1.15,.48);m.scale.z=.4;const n=sph(g,.42,c,Math.cos(i*.75+.3)*1.75,7.2+Math.sin(i*.75+.3)*1.15,.17);n.scale.z=.4;});
  done(g,x,z,5,3.4);sign(scene,NAMES.studio,x,5.2,z+3.3,'#2b6fd0',6);},
 camp(x,z){const g=bgroup(x,z),wd='#8a5a33';
  const T=(a,b,w,h,d,c,c2)=>{prism(g,w,h,d,c,a,0,b);prism(g,w*.96,h*.96,d+.06,c2,a,0,b);prism(g,w*.42,h*.72,d+.12,'#2a1a10',a,0,b);[-1,1].forEach(s=>{const q=post(g,.07,h*1.28,wd,a,h*.52,b+s*(d/2+.05));});};
  T(0,-.2,6.2,5.2,5.6,'#ff8a3d','#ffb060');T(-3.7,-1.4,2.8,2.6,3.2,'#3fbf5f','#7be08a');T(3.7,-1.4,2.8,2.6,3.2,'#3d8bff','#8fc0ff');
  [-4.6,4.6].forEach((a,i)=>{blockish(g,a,-2.9,1.1);});for(let i=0;i<16;i++){sph(g,.13,gl(['#ffd45e','#ff5fae','#5ee0c8','#ffffff'][i%4]),-4.6+i*.613,3.4-Math.sin(i/15*Math.PI)*.0-Math.abs(Math.sin(i*Math.PI/5))*.45,3);}[-4.7,4.7].forEach(a=>post(g,.09,3.5,wd,a,1.75,3));
  const fx=-3.3,fz=4;for(let i=0;i<5;i++){const l=post(g,.13,1.1,wd,fx,.25,fz);l.rotation.set(Math.PI/2.3,i*1.256,0);}for(let i=0;i<8;i++)sph(g,.2,'#8a8a94',fx+Math.cos(i*.785)*.85,.12,fz+Math.sin(i*.785)*.85);[[-1.5,.2],[1.5,.2]].forEach(([a,b])=>{const l=post(g,.24,1.4,wd,fx+a,.28,fz+b);l.rotation.x=Math.PI/2;});
  done(g,x,z,5,2.9);solids.push([x+fx-.9,x+fx+.9,z+fz-.9,z+fz+.9]);const fi=new THREE.Group();fi.position.set(x+fx,.3,z+fz);scene.add(fi);spire(fi,.5,1.3,gl('#ff8a1a'),0,0,0,8);spire(fi,.28,.9,gl('#fff0a0'),0,0,.1,8);anims.push(t=>{fi.scale.set(1+Math.sin(t*9)*.1,.9+Math.sin(t*13)*.2,1);});sign(scene,NAMES.camp,x,6.6,z+2.9,'#2f7d3a',5);},
 farm(x,z){const g=bgroup(x,z),rd=tex('plaster','#d03a2c',3,2),W='#ffffff';
  const s=new THREE.Shape();[[-3.6,0],[3.6,0],[3.6,3.9],[2.6,5.8],[0,7],[-2.6,5.8],[-3.6,3.9]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const q=new THREE.ExtrudeGeometry(s,{depth:5.6,bevelEnabled:false});q.translate(0,0,-2.8);mesh(g,q,'#d03a2c',-.9,0,0);
  [[3.1,4.85,2.15,-1.085],[-3.1,4.85,2.15,1.085],[1.32,6.46,2.95,-.43],[-1.32,6.46,2.95,.43]].forEach(([a,b,w,r])=>{const m=box(g,w,.22,6.1,'#5a4a4a',a-.9,b,0);m.rotation.z=r;});
  [1,-1].forEach(k=>{const Z=k*2.84;box(g,3.2,3.2,.12,W,-.9,1.6,Z);box(g,2.9,2.95,.14,'#d03a2c',-.9,1.5,Z);[.79,-.79].forEach(r=>{const m=box(g,.2,3.9,.16,W,-.9,1.5,Z);m.rotation.z=r;});box(g,.16,2.9,.17,W,-.9,1.5,Z);box(g,1.3,1.3,.12,W,-.9,5,Z);box(g,1,1,.14,'#2a1a10',-.9,5,Z);box(g,1,.45,.18,'#e8c050',-.9,4.75,Z);});
  cyl(g,1.35,1.35,7.4,'#d8dce4',4.1,3.7,-1);for(let i=0;i<5;i++)cyl(g,1.4,1.4,.12,'#a8b0bc',4.1,1+i*1.5,-1);mesh(g,new THREE.SphereGeometry(1.4,18,8,0,Math.PI*2,0,Math.PI/2),'#e8413c',4.1,7.4,-1);
  [[3.7,2.2],[4.5,2.4]].forEach(([a,b],i)=>{const h=mesh(g,new THREE.CylinderGeometry(.6,.6,.9,14),'#e8c050',a,.6+i*0,b);h.rotation.z=Math.PI/2;});[-4.6,-3.4,2.4,3.6,4.8].forEach(a=>{box(g,.16,1.1,.16,W,a,.55,3.6);});[[-4,1.5],[3.6,2.6]].forEach(([a,w])=>[.45,.85].forEach(y=>box(g,w,.13,.1,W,a,y,3.6)));
  done(g,x,z,5.4,3);sign(scene,NAMES.farm,x-.9,8.2,z+2.6,'#a8402a',5);
  // תרנגולת שמנקרת
  const c=bgroup(x+3.2,z+4.3);sph(c,.42,W,0,.6,0).scale.set(1,1,1.2);const hd=new THREE.Group();hd.position.set(0,.8,.35);c.add(hd);sph(hd,.24,W,0,.25,.1);spire(hd,.08,.2,'#ff9d3d',0,0,0,5).position.set(0,.24,.4);hd.children[1].rotation.x=Math.PI/2;sph(hd,.1,'#e8413c',0,.5,.1);[-.1,.1].forEach(d=>{sph(hd,.035,gl('#111111'),d*1.3,.3,.3);post(c,.03,.3,'#ff9d3d',d,.15,0);});anims.push(t=>{hd.rotation.x=Math.max(0,Math.sin(t*3))*1.1;});},
 island(x,z){const g=bgroup(x,z),sd='#f0d898',rk='#7a5a50';
  mesh(g,new THREE.CylinderGeometry(4.7,5.2,.5,22),sd,0,.25,-.1).scale.z=.66;
  mesh(g,new THREE.CylinderGeometry(1,3.6,6.2,11),rk,1.2,3.3,-1.2).scale.z=.66;mesh(g,new THREE.CylinderGeometry(1.06,1.25,.5,11),gl('#ff6a1a'),1.2,6.3,-1.2).scale.z=.7;[[-.3,.9],[.9,1.2],[2,.8]].forEach(([a,l],i)=>{const q=box(g,.35,3+i*.5,.25,gl('#ff8a2a'),1.2+(a-.9)*1,4.6-i*.25,-.18+i*.05);q.rotation.x=-.32;q.rotation.z=(a-.9)*.2;});
  cyl(g,1.9,1.9,2.9,'#d8a868',-1.1,1.7,1.3);for(let i=0;i<12;i++)post(g,.1,2.9,'#a8703c',-1.1+Math.cos(i*.524)*1.93,1.7,1.3+Math.sin(i*.524)*1.93);spire(g,2.9,2.3,'#e0b850',-1.1,3,1.3,14);spire(g,2.2,1.6,'#f0cc68',-1.1,4.2,1.3,14);
  box(g,1.9,2.4,.5,'#5a3a1a',-.3,1.3,3);box(g,1.5,2.1,.54,'#2a1640',-.3,1.2,3.02);
  const pt=(a,b,h,l)=>{for(let i=0;i<6;i++)post(g,.19-i*.014,h/6+.05,i%2?'#8a5a33':'#9a6a40',a+l*(i/6)**2,(i+.5)*h/6,b);for(let k=0;k<7;k++){const r=k*.898,f=sph(g,1,k%2?'#2f9e4a':'#4cc45a',a+l*.8+Math.cos(r)*1,h-.1,b+Math.sin(r)*1);f.scale.set(1.25,.08,.32);f.rotation.set(0,-r,-.35);}[0,1,2].forEach(k=>sph(g,.2,'#6a4420',a+l*.8+Math.cos(k*2)*.25,h-.3,b+Math.sin(k*2)*.25));};pt(-4,.3,5.4,-.5);pt(4,1,4.8,.6);
  const q=mesh(g,new THREE.TorusGeometry(.5,.18,8,16),'#ff5fae',3.3,.75,2.1);q.rotation.x=-.3;done(g,x,z,5,3.1);
  const sm=Array.from({length:6},()=>mesh(scene,new THREE.SphereGeometry(.7,8,6),new THREE.MeshBasicMaterial({color:'#d8ccd0',transparent:true,opacity:.5,depthWrite:false}),x,7,z));anims.push(t=>sm.forEach((m,i)=>{const u=(t*.16+i/6)%1;m.position.set(x+1.2+u*1.5+Math.sin(t+i)*.3,6.6+u*4,z-1.2);m.scale.setScalar(.5+u*1.3);m.material.opacity=(1-u)*.55;}));
  const kk=kaur();kk.scale.setScalar(.5);scene.add(kk);anims.push(t=>{kk.position.set(x+2.6,1.25+Math.abs(Math.sin(t*2.4))*.5,z+1.6);kk.rotation.y=Math.sin(t)*.4;});sign(scene,NAMES.island,x-1,7.6,z+2.5,'#0f8a78',5);},
 holidays(x,z){const g=bgroup(x,z),bl='#2b6fe0',gold=gloss('#ffd45e'),W='#ffffff';
  mesh(g,new THREE.CylinderGeometry(4.6,4.8,.4,8),'#e8eef8',0,.2,-.1).scale.z=.68;for(let i=0;i<8;i++){const a=i*Math.PI/4+.39;post(g,.22,3.9,W,Math.cos(a)*4.1,2.2,Math.sin(a)*2.75);}mesh(g,new THREE.CylinderGeometry(4.7,4.7,.5,8),bl,0,4.3,-.1).scale.z=.68;mesh(g,new THREE.ConeGeometry(4.9,1.7,8),W,0,5.4,-.1).scale.z=.68;
  rbox(g,6.4,3.6,3.6,'#bcd4ff',0,2,-.4,.2);bdoor(g,bl,gold,2.2,2.7,1.5);[-2.3,2.3].forEach((d,i)=>{mesh(g,new THREE.PlaneGeometry(1.4,1.4),emo(i?'🍯':'🍎','#fff6e0'),d,2.2,1.44);});[-2,0,2].forEach((d,i)=>mesh(g,new THREE.PlaneGeometry(1.5,1.5),emo(['🎭','🌿','🕯️'][i],'#fff6e0'),d,2.2,-2.24).rotation.y=Math.PI);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;sph(g,.19,RB[i%7],Math.cos(a)*4.5,3.85-(i%2)*.25,Math.sin(a)*3.05-.1);}box(g,2.2,.06,2.2,bl,0,.43,2.6);
  const wr=(t,c)=>bpic(96,96,(q,w,h)=>{q.fillStyle=c;q.fillRect(0,0,w,h);q.fillStyle='#ffe27a';q.font='900 78px Rubik,Arial';q.fillText(t,w/2,h/2+6);});
  done(g,x,z,4.8,2.9);const d=bgroup(x,z-.1,9.1);rbox(d,2,2,2,'#8a3bd0',0,0,0,.1);const tp=mesh(d,new THREE.ConeGeometry(1.35,1.3,4),'#8a3bd0',0,-1.6,0);tp.rotation.set(Math.PI,Math.PI/4,0);post(d,.2,1.3,gold,0,1.6,0);['נ','ג','ה','פ'].forEach((t,i)=>{const a=i*Math.PI/2;const m=mesh(d,new THREE.PlaneGeometry(1.5,1.5),wr(t,'#8a3bd0'),Math.sin(a)*1.07,0,Math.cos(a)*1.07);m.rotation.y=a;});bake(d);anims.push(t=>{d.rotation.y=t*1.5;d.rotation.z=Math.sin(t*1.1)*.1;});sign(scene,NAMES.holidays,x,5,z+3.4,'#1a5fd0',5);},
 menora(x,z){const g=bgroup(x,z),pu='#6b4fd0',gold=gloss('#ffd45e');
  const E=(r1,r2,h,c,y)=>{const m=mesh(g,new THREE.CylinderGeometry(r1,r2,h,28),c,0,y,0);m.scale.z=.66;return m;};
  E(4.9,4.5,2.6,'#e4e0f4',1.3);E(5.1,5.1,.3,gold,2.7);E(4.9,4.9,1.5,gl('#7fd8ff'),3.5);for(let i=0;i<28;i++){const a=i*.2244;const q=box(g,.16,1.6,.16,'#ffffff',Math.cos(a)*4.95,3.5,Math.sin(a)*3.28);}E(5.3,5.1,.9,pu,4.7);E(5.35,5.35,.14,gl('#ff7ec8'),5.15);const dm=mesh(g,new THREE.SphereGeometry(5.1,26,9,0,Math.PI*2,0,Math.PI/2),'#f4f2fc',0,5.1,0);dm.scale.set(1,.5,.66);for(let i=0;i<6;i++){const a=mesh(g,new THREE.TorusGeometry(5.12,.07,5,26,Math.PI),pu,0,5.1,0);a.scale.set(1,.5,1);a.rotation.y=i*Math.PI/6;const k=Math.hypot(Math.cos(i*Math.PI/6),.66*Math.sin(i*Math.PI/6));a.scale.x=k;}
  box(g,5,3.9,1.2,pu,0,1.95,2.7);box(g,5.2,.25,1.5,gold,0,3.95,2.75);bdoor(g,'#2a1a5a',gold,2.6,2.7,3.25);const sc=bpic(512,110,(c,w,h)=>{c.fillStyle='#14102a';c.fillRect(0,0,w,h);c.fillStyle='#ffe27a';c.font='900 66px Rubik,Arial';c.fillText('🎤 הופעה הערב 🏀',w/2,h/2+4);});mesh(g,new THREE.PlaneGeometry(4.7,.85),sc,0,3.4,3.33);
  bulbs(g,Array.from({length:20},(_,i)=>{const a=i*Math.PI/10;return [Math.cos(a)*5.25,5.35,Math.sin(a)*3.5];}));done(g,x,z,5.2,3.5);
  [-4,4].forEach((d,i)=>{const s=new THREE.Group();s.position.set(x+d,5.4,z+.8);scene.add(s);const k=mesh(s,new THREE.CylinderGeometry(.14,1.3,12,12,1,true),new THREE.MeshBasicMaterial({color:col(i?'#ff9ed8':'#9ed8ff'),transparent:true,opacity:.2,side:THREE.DoubleSide,depthWrite:false}),0,6,0);k.rotation.x=Math.PI;anims.push(t=>{s.rotation.z=Math.sin(t*.8+i*2.5)*.55;s.rotation.x=Math.cos(t*.6+i)*.3;});});sign(scene,NAMES.menora,x,8.6,z+2.6,'#c2417f',6);}
});
function blockish(g,x,z,s){box(g,.4*s,1.5*s,.4*s,'#8a5a33',x,.75*s,z);[[1.9,1.9],[1.4,2.8],[.8,3.6]].forEach(([w,y],i)=>rbox(g,w*s,1*s,w*s,['#2f8a3a','#3fae4a','#4cc45a'][i],x,y*s,z,.1));}
/* ---------- block style: characters, trees, clouds, coins, jump pads ---------- */
const HEX=/^#[0-9a-f]{6}$/i,STY=['long','short','tails','spiky','bun','braids'],ACCS=['none','pinkhat','bow','ears','crown','cap'];
const rgeo={};
function rbox(p,w,h,d,c,x,y,z,r=.07){const key=[w,h,d,r].join();let g=rgeo[key];if(!g){const a=w/2-r,b=h/2-r,s=new THREE.Shape();s.moveTo(-a,-b-r);s.lineTo(a,-b-r);s.quadraticCurveTo(a+r,-b-r,a+r,-b);s.lineTo(a+r,b);s.quadraticCurveTo(a+r,b+r,a,b+r);s.lineTo(-a,b+r);s.quadraticCurveTo(-a-r,b+r,-a-r,b);s.lineTo(-a-r,-b);s.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
  g=rgeo[key]=new THREE.ExtrudeGeometry(s,{depth:d-r,bevelEnabled:true,bevelSize:0,bevelThickness:r/2,bevelSegments:1,curveSegments:4});g.translate(0,0,-(d-r)/2);}return mesh(p,g,c,x,y,z);}
function blockPerson(k){const g=new THREE.Group(),girl=['long','tails','bun','braids'].includes(k.style);
 const legs=[-.25,.25].map(x=>{const l=new THREE.Group();l.position.set(x,1.2,0);g.add(l);rbox(l,.47,1.06,.5,k.pants,0,-.5,0);rbox(l,.5,.22,.64,'#f4f4f6',0,-1.09,.06);return l;});
 rbox(g,1,1.05,.52,k.shirt,0,1.7,0);if(k.crop)rbox(g,.96,.2,.5,k.body,0,1.24,0);
 const badge=ball(g,.13,gloss('#ffd45e'),.24,1.95,.26);badge.scale.z=.25;
 const arms=[-1,1].map(q=>{const a=new THREE.Group();a.position.set(q*.74,2.1,0);a.rotation.z=q*.1;g.add(a);rbox(a,.42,.5,.46,k.shirt,0,-.12,0);rbox(a,.4,.68,.44,k.body,0,-.68,0);if(k.nails)box(a,.34,.05,.46,k.nails,0,-1,0);return a;});
 const hg=new THREE.Group();hg.position.y=2.7;g.add(hg);rbox(hg,.86,.82,.8,k.body,0,0,0,.14);
 [-.2,.2].forEach(x=>{mesh(hg,new THREE.PlaneGeometry(.17,.23),glow('#ffffff'),x,.04,.412);mesh(hg,new THREE.PlaneGeometry(.12,.19),glow(k.eyes),x,.03,.416);mesh(hg,new THREE.PlaneGeometry(.07,.12),glow('#140a06'),x,.03,.42);mesh(hg,new THREE.PlaneGeometry(.04,.04),glow('#ffffff'),x+.025,.08,.424);
  const br=mesh(hg,new THREE.PlaneGeometry(.2,.045),glow(k.hair),x,.22,.414);br.rotation.z=-x*.5;if(k.blush)mesh(hg,new THREE.CircleGeometry(.06,12),glow(k.blush),x*1.45,-.13,.412);if(girl)[-.07,0,.07].forEach(d=>mesh(hg,new THREE.PlaneGeometry(.018,.05),glow('#140a06'),x+d,.17,.416));if(k.hoops)mesh(hg,new THREE.TorusGeometry(.07,.016,6,16),gloss('#e0b84a'),x*2.25,-.2,0);});
 const sm=mesh(hg,new THREE.TorusGeometry(.12,.022,6,16,Math.PI),glow(k.lip||'#8a3b3b'),0,-.15,.414);sm.rotation.z=Math.PI;
 const H=k.hair;rbox(hg,.98,.3,.92,H,0,.36,-.02,.1);rbox(hg,.98,.62,.24,H,0,.14,-.38,.08);[-1,1].forEach(q=>rbox(hg,.1,.46,.5,H,q*.45,.14,-.12,.04));rbox(hg,.56,.16,.1,H,-.18,.33,.42,.04);
 if(k.style==='long'){rbox(hg,1,1.15,.24,H,0,-.5,-.4,.09);[-1,1].forEach(q=>rbox(hg,.16,.95,.26,H,q*.46,-.34,.06,.06));}
 if(k.style==='bun')rbox(hg,.42,.36,.42,H,0,.64,-.1,.12);
 if(k.style==='tails')[-1,1].forEach(q=>{rbox(hg,.14,.14,.14,'#ff5fae',q*.55,.16,-.1,.04);rbox(hg,.26,.8,.28,H,q*.66,-.26,-.1,.08);});
 if(k.style==='braids')[-1,1].forEach(q=>{for(let i=0;i<4;i++)rbox(hg,.22-i*.02,.24,.22-i*.02,H,q*.5,-.2-i*.24,.12,.07);box(hg,.16,.08,.16,'#ff5fae',q*.5,-1.1,.12);});
 if(k.style==='spiky')[-.3,-.1,.1,.3].forEach((x,i)=>{const c=box(hg,.2,.32,.3,H,x,.56,i%2?.1:-.1);c.rotation.z=-x*1.2;});
 if(k.acc==='crown'){rbox(hg,.6,.16,.6,gloss('#ffd45e'),0,.58,0,.03);[-.22,0,.22].forEach(x=>box(hg,.1,.2,.1,gloss('#ffd45e'),x,.72,.24));}
 if(k.acc==='ears')[-.3,.3].forEach(x=>{const e=cyl(hg,0,.17,.3,H,x,.64,0);e.rotation.z=-x*.5;});
 if(k.acc==='bow'){[-1,1].forEach(q=>rbox(hg,.22,.24,.12,'#ff2f6d',.26+q*.15,.55,.3,.05));box(hg,.1,.12,.16,'#c2185b',.26,.55,.3);}
 if(k.acc==='pinkhat'){rbox(hg,1.06,.36,1,'#ff6fc0',0,.42,0,.12);[-1,1].forEach(q=>{rbox(hg,.2,1,.22,'#ff6fc0',q*.6,-.2,.1,.06);rbox(hg,.26,.26,.26,'#ffe27a',q*.6,-.78,.1,.08);});}
 if(k.acc==='cap'){rbox(hg,1.02,.26,.96,k.shirt,0,.46,0,.1);rbox(hg,.8,.07,.4,k.shirt,0,.36,.6,.03);}
 g.userData={legs,arms};return g;}
function blockTree(x,z,s=1){const c=['#3fae4a','#4cc45a','#58d468'];box(scene,.5*s,1.8*s,.5*s,'#8a5a33',x,.9*s,z);[[2.3,2.2],[1.8,3.2],[1.1,4.1]].forEach(([w,y],i)=>rbox(scene,w*s,1.1*s,w*s,c[i],x,y*s,z,.12));}
let pads=[],coins=[],isMoving=false;
const QUIET=['sea','space','flight','safari'];
function dressWorld(name){if(!scene.userData.out||MINI[name]||['sea','flight','arena','rally'].includes(name))return;
 if(name!=='space')for(let i=0;i<12;i++){const c=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.85});[[5,1.4,3,0,0],[3,1.3,2.4,1,1.1],[2.4,1.1,2.6,-2,.7],[2.2,1,2,2.9,.3]].forEach(([w,h,d,px,py])=>mesh(c,new THREE.BoxGeometry(w,h,d),m,px,py,0));
  const x0=-130+i*23,y=21+(i*7%9),z=-55-(i*13%35);c.scale.setScalar(1+(i%3)*.4);scene.add(c);anims.push(t=>c.position.set((x0+t*.8+150)%300-150,y,z));}
 const free=(x,z)=>!solids.some(s=>x>s[0]-.8&&x<s[1]+.8&&z>s[2]-.8&&z<s[3]+.8)&&!pools.some(q=>x>q[0]-1&&x<q[1]+1&&z>q[2]-1&&z<q[3]+1);
 if(name==='city'){
  [-30,30].forEach((x,i)=>{[-4.4,4.4].forEach(z=>{rbox(scene,1.1,6,1.1,i?'#5ee0c8':'#ff5fae',x,3,z,.1);rbox(scene,1.4,.5,1.4,'#ffd45e',x,6.1,z,.1);solids.push([x-.7,x+.7,z-.7,z+.7]);});rbox(scene,1,1.1,9.8,i?'#5ee0c8':'#ff5fae',x,6.9,0,.1);sign(scene,'אריאל סיטי',x,8.3,0,'#c2417f',7);});
  for(let x=-132;x<=132;x+=11)if(Math.abs(x)>33)blockTree(x,-18.6,1+((x*x)%3)*.12);
  lifeCity();bakeScene();bigCity();
  [[-24,4.9,'#ff5fae'],[24,-4.9,'#5ee0c8'],[-52,-4.9,'#ffd45e'],[52,4.9,'#8a6bff'],[-100,4.9,'#5ee0c8'],[100,-4.9,'#ff5fae']].forEach(([x,z,c])=>{cyl(scene,1.35,1.5,.24,'#3b1650',x,.18,z);const t=cyl(scene,1.1,1.1,.14,std({color:c,emissive:c,emissiveIntensity:.35}),x,.36,z);pads.push([x,z]);anims.push(q=>t.position.y=.36+Math.sin(q*4+x)*.05);coinAt(x,6.3,z);});}
 if(QUIET.includes(name))return;
 const n=name==='city'?26:8,X=name==='city'?[-128,128]:[bounds[0]+1,bounds[1]-1];for(let i=0,k=0;i<n&&k<200;k++){const x=X[0]+Math.random()*(X[1]-X[0]),z=name==='city'?(Math.random()-.5)*11:bounds[2]+1+Math.random()*(bounds[3]-bounds[2]-2);if(free(x,z)){coinAt(x,i%4===3?3.1:1.3,z);i++;}}}
function coinAt(x,y,z){const g=new THREE.Group();const c=cyl(g,.42,.42,.12,gloss('#ffc928'),0,0,0);c.rotation.x=Math.PI/2;box(g,.12,.4,.16,'#fff0a8',0,0,0);g.position.set(x,y,z);scene.add(g);coins.push(g);anims.push(t=>g.rotation.y=t*2.4+x);}
const DAYCOINS=30;
function worldTick(){ghostTick();emoteTick();tagTick();jobTick();holdTick();socialTick();bigTick();fxTick();if(gateOpen()||!coins.length&&!pads.length)return;const p=me.position;
 if(hop===null&&!driving&&!ride&&!seated&&p.y<.2&&pads.some(q=>Math.hypot(q[0]-p.x,q[1]-p.z)<1.2)){hop=15.5;tone&&beep(520);}
 for(let i=coins.length;i--;){const c=coins[i];if(Math.hypot(c.position.x-p.x,c.position.z-p.z)<1.2&&Math.abs(c.position.y-(p.y+1.5))<1.9){scene.remove(c);coins.splice(i,1);const d=dayStr(new Date());if(!S.coinDay||S.coinDay.d!==d)S.coinDay={d,n:0};if(S.coinDay.n>=DAYCOINS){toast('אספת את כל המונים של היום. מחר יהיו חדשים!');continue;}S.coinDay.n++;S.money++;save();hud();beep(880);toast('🪙 +1 ('+S.coinDay.n+' מתוך '+DAYCOINS+' היום)');}}}
let bctx;function beep(f){try{bctx=bctx||new (window.AudioContext||window.webkitAudioContext)();const o=bctx.createOscillator(),g=bctx.createGain(),t=bctx.currentTime;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.5,t+.12);g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.0005,t+.25);o.connect(g).connect(bctx.destination);o.start();o.stop(t+.26);}catch(e){}}
/* ---------- living city: plaza, traffic, people, night lights ---------- */
let pool=null,night=false;
const NIGHTGLASS={'#ffe3a0':['#dfe9ec','#ffcf6a'],'#ffdf9a':['#dfe9ec','#ffcf6a'],'#fff0c8':['#f4efe2','#ffd98a'],'#bfeaff':['#bfeaff','#ffdf9a'],'#a8e0fa':['#a8e0fa','#7fa8ff'],'#d8f4ff':['#d8f4ff','#ffe6b0'],'#ffe2a0':['#f2ead8','#ffe9a8']};
// בלילה נדלקים החלונות, הפנסים והאור שעל הרצפה
function nightLook(){night=phase===2&&!!scene&&scene.userData.out;for(const k in NIGHTGLASS)gl(k).color.copy(col(NIGHTGLASS[k][night?1:0]));if(pool)pool.opacity=night?.5:0;}
function lifeCity(){beds.length=0;const g=bgroup(0,0),W='#ffffff',st='#e8e0d8',pk='#ff7eb6';
 const free=(x,z,m=.9)=>!solids.some(s=>x>s[0]-m&&x<s[1]+m&&z>s[2]-m&&z<s[3]+m)&&!spots.some(p=>p.r<50&&Math.hypot(p.x-x,p.z-z)<2.3);
 // כיכר עם מזרקה
 const F=-12;cyl(g,6.2,6.2,.1,tex('tile','#f2e2d4',6,6),0,.06,F);mesh(g,new THREE.TorusGeometry(6.2,.16,6,36),pk,0,.1,F).rotation.x=Math.PI/2;
 mesh(g,new THREE.CylinderGeometry(2.7,2.9,.9,10),st,0,.5,F);mesh(g,new THREE.TorusGeometry(2.7,.18,6,30),pk,0,.95,F).rotation.x=Math.PI/2;cyl(g,2.45,2.45,.1,gl('#4fd0f0'),0,.93,F);cyl(g,.35,.55,1.7,st,0,1.6,F);cyl(g,1.35,.5,.4,st,0,2.5,F);cyl(g,1.2,1.2,.06,gl('#4fd0f0'),0,2.71,F);cyl(g,.2,.3,.9,st,0,3.1,F);sph(g,.36,gloss('#ffd45e'),0,3.75,F);
 solids.push([-2.9,2.9,F-2.9,F+2.9]);
 const N=54,dr=new THREE.InstancedMesh(new THREE.SphereGeometry(.09,6,4),new THREE.MeshBasicMaterial({color:'#d8f6ff',transparent:true,opacity:.85}),N),M=new THREE.Matrix4();dr.frustumCulled=false;scene.add(dr);anims.push(t=>{if(Math.abs(me.position.x)>70)return;for(let i=0;i<N;i++){const u=(t*.75+i/N*3)%1,a=i*Math.PI*2/9+(i%2)*.35,top=i<18,r=(top?1:2)*u+.15;M.makeTranslation(Math.cos(a)*r,(top?3.7:2.8)+Math.sin(u*Math.PI)*(top?.9:.9)-u*(top?1.1:1.9),F+Math.sin(a)*r);dr.setMatrixAt(i,M);}dr.instanceMatrix.needsUpdate=true;});
 const WISH=['המשאלה בדרך אליך ✨','מישהו יחייך אליך היום 😊','מחכה לך הפתעה טובה 🎁','היום יהיה יום מצחיק 😂','חבר טוב חושב עליך 💛','תצליחו במשהו קשה 💪'];spot(0,F+4.2,1.7,'⛲ להביע משאלה',()=>{toast(WISH[Math.random()*WISH.length|0]);beep(1040);showEmote(0,'✨');});
 const bench=(x,z)=>{box(g,2,.12,.7,'#a8703c',x,.5,z);box(g,2,.5,.1,'#a8703c',x,.95,z+.36);[-.8,.8].forEach(d=>box(g,.12,.5,.6,'#3a3a46',x+d,.25,z));spot(x,z,1.2,'🪑 לשבת',()=>sit(x,z));};
 bench(-4.2,-7.3);bench(4.2,-7.3);bench(-34,6.7);bench(34,-6.2);bench(-88,-6.4);bench(88,7.2);bench(108,6.8);bench(-106,7);
 // מעברי חצייה ורמזורים
 [-5.2,5.2].forEach(x=>{for(let i=0;i<6;i++)box(g,1.7,.03,.55,W,x,.065,-2.9+i*1.16);});[-4.9,5.2].forEach(z=>{for(let i=0;i<5;i++)box(g,.55,.03,1.5,W,-2.3+i*1.15,.07,z);});[-72,-100,73,106].forEach(x=>{for(let i=0;i<6;i++)box(g,2,.03,.55,W,x,.065,-2.9+i*1.16);});
 const LT=[['#ff3030','#4a1212'],['#3fe070','#0f3a1c']].map(c=>({on:col(c[0]),off:col(c[1])}));const TL=[];[[-7,-4.1],[7,4.1]].forEach(([x,z])=>{post(g,.09,4.2,'#2c2c38',x,2.1,z);box(g,.6,1.3,.5,'#1a1a22',x,4.6,z);const f=x<0?1:-1;const m=[0,1].map(i=>{const q=mesh(scene,new THREE.SphereGeometry(.2,10,8),new THREE.MeshBasicMaterial(),x-f*.27,4.92-i*.6,z);return q;});TL.push(m);});
 const red=()=>Date.now()/1000%18>11;let was=null;anims.push(()=>{const r=red();if(r===was)return;was=r;TL.forEach(([a,b])=>{a.material.color.copy(r?LT[0].on:LT[0].off);b.material.color.copy(r?LT[1].off:LT[1].on);});});
 // שלט כיוונים
 post(g,.12,4.6,'#8a5a33',4.9,2.3,-5.9);[['חלל · רכבת · ספארי ◀','#2b6fd0',4],['שלג · לונה פארק · חווה ▶','#c2417f',3.2]].forEach(([t,c,y],i)=>{const m=bpic(512,96,(q,w,h)=>{q.fillStyle=c;q.fillRect(0,0,w,h);q.fillStyle='#fff';q.font='900 46px Rubik,Arial';q.fillText(t.replace('◀','').replace('▶',''),w/2,h/2+3);q.beginPath();const X=i?34:w-34,d=i?-20:20;q.moveTo(X+d,h/2);q.lineTo(X-d,h/2-24);q.lineTo(X-d,h/2+24);q.fill();});box(g,3.9,.74,.1,c,4.9+(i?-.4:.4),y,-5.9);mesh(g,new THREE.PlaneGeometry(3.8,.7),m,4.9+(i?-.4:.4),y,-5.83);});
 // תחנת אוטובוס
 const bx=-37,bz=-6.2;[[-1.8,-.6],[1.8,-.6],[-1.8,.6],[1.8,.6]].forEach(([a,b])=>post(g,.07,2.7,'#3a3a46',bx+a+0,1.35,bz+b-.3));box(g,4.2,.15,1.7,'#ffc21a',bx,2.75,bz-.3);box(g,3.4,1.7,.05,glass,bx,1.5,bz-.95);box(g,2.6,.12,.5,'#a8703c',bx,.55,bz-.6);
 // ערוגות פרחים ופנסים לאורך כל הרחוב
 const fc=['#ff5fae','#ffd45e','#ffffff','#8a6bff','#ff6b4d'];for(let i=0,k=0;i<26&&k<160;k++){const x=-130+Math.random()*260,z=k%2?-7.2-Math.random()*1.5:7.4+Math.random()*2;if(Math.abs(x)<7.5||!free(x,z,1.2))continue;i++;beds.push([x,z]);mesh(g,new THREE.CylinderGeometry(.95,1,.25,10),'#b87a4a',x,.12,z);for(let f=0;f<6;f++){const a=f*1.05,c=fc[(i+f)%5];post(g,.03,.4,'#2f9e4a',x+Math.cos(a)*.5,.4,z+Math.sin(a)*.5);const q=sph(g,.17,c,x+Math.cos(a)*.5,.66,z+Math.sin(a)*.5);q.scale.y=.7;}}
 pool=new THREE.MeshBasicMaterial({color:col('#ffc860'),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,map:srgb((()=>{const c=document.createElement('canvas');c.width=c.height=64;const q=c.getContext('2d'),r=q.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fff');r.addColorStop(1,'#000');q.fillStyle=r;q.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})())});
 const light=(x,z)=>{const p=mesh(g,new THREE.PlaneGeometry(7,7),pool,x,.16,z);p.rotation.x=-Math.PI/2;};for(let x=-28;x<=28;x+=8)if(Math.abs(x)>6){light(x,-5.4);light(x,5.4);}
 for(let x=-131;x<=131;x+=12)if(Math.abs(x)>34)[-6.5,6.5].forEach(z=>{if(!free(x,z,.4))return;post(g,.1,4,'#2c2c38',x,2,z);sph(g,.26,gl('#ffe2a0'),x,4.1,z);light(x,z*.85);});[[-3,-9],[3,-9],[-5,-13],[5,-13]].forEach(([x,z])=>light(x,z));
 bake(g);
 // ציפורים
 for(let i=0;i<4;i++){const b=new THREE.Group();scene.add(b);const w=[-1,1].map(s=>{const p=new THREE.Group();b.add(p);box(p,.9,.05,.35,W,s*.45,0,0);return p;});box(b,.22,.18,.75,W,0,0,0);anims.push(t=>{const a=t*.12+i*1.6;b.position.set(Math.cos(a)*(38+i*9),15+i*1.7+Math.sin(t+i),-8+Math.sin(a)*13);b.rotation.y=-a+Math.PI;w[0].rotation.z=Math.sin(t*7+i)*.6;w[1].rotation.z=-Math.sin(t*7+i)*.6;});}
 traffic(red);walkers();}
function roadCar(kind,c){const g=new THREE.Group(),L=kind==='bus'?6.4:kind==='van'?4.4:3.8,H=kind==='bus'?2.1:kind==='van'?1.9:.85;
 rbox(g,L,H,1.9,c,0,.55+H/2,0,.12);if(kind==='car'||kind==='taxi'){rbox(g,2.1,.8,1.7,c,-.2,1.75,0,.1);[-1,1].forEach(s=>box(g,1.8,.5,.04,gl('#bfeaff'),-.2,1.78,s*.87));[-1,1].forEach(s=>box(g,.04,.5,1.4,gl('#bfeaff'),-.2+s*1.07,1.78,0));}
 else{for(let i=0;i<(kind==='bus'?5:1);i++)[-1,1].forEach(s=>box(g,.85,.7,.04,gl('#bfeaff'),L/2-.8-i*1.15,1.95,s*.97));box(g,.04,.8,1.5,gl('#bfeaff'),L/2+.02,1.9,0);}
 if(kind==='taxi')box(g,.6,.25,.3,gl('#ffe27a'),-.2,2.3,0);if(kind==='van'){const k=mesh(g,new THREE.ConeGeometry(.35,.9,8),'#e0a850',-.6,3,0);k.rotation.x=Math.PI;sph(g,.45,'#ff8fd0',-.6,3.65,0);box(g,1.6,.5,.05,'#ffffff',-.9,1.5,.98);}
 [-1,1].forEach(s=>{[L/2-.8,-L/2+.8].forEach(x=>{const w=mesh(g,new THREE.CylinderGeometry(.4,.4,.28,12),'#16161c',x,.4,s*.88);w.rotation.x=Math.PI/2;});box(g,.06,.18,.34,gl('#fff6c8'),L/2+.03,.85,s*.6);box(g,.06,.18,.34,gl('#ff2a2a'),-L/2-.03,.85,s*.6);});bake(g);g.userData.L=L;return g;}
// המכוניות עוצרות ברמזור, מאחורי מכונית אחרת, ולפני שחקן שעומד בכביש
function traffic(red){const T=[['taxi','#ffc21a'],['car','#3d8bff'],['van','#fff0f6'],['bus','#e8413c'],['car','#3fbf5f'],['car','#ff7eb6'],['taxi','#ffc21a'],['car','#8a6bff']];if(lite)T.length=4;
 const A=T.map(([k,c],i)=>{const g=roadCar(k,c),d=i%2?-1:1;g.rotation.y=d>0?0:Math.PI;g.position.set(-130+i*33,0,d*1.75);scene.add(g);return {g,d,v:0,max:7+i%3*1.3,L:g.userData.L};});let lt=0;
 anims.push(t=>{const dt=Math.max(0,Math.min(.05,t-lt));lt=t;const r=red(),P=[me.position,...[...ghosts.values()].map(o=>o.g.position)];A.forEach(a=>{const p=a.g.position,ahead=x=>(x-p.x)*a.d;let gap=60;A.forEach(b=>{if(b!==a&&b.d===a.d){const q=ahead(b.g.position.x);if(q>0)gap=Math.min(gap,q-(a.L+b.L)/2-1.2);}});P.forEach(q=>{const k=ahead(q.x);if(k>-.5&&Math.abs(q.z-p.z)<(driving?1.9:1.7)&&q.y<3)gap=Math.min(gap,k-a.L/2-1.6);});if(r){const k=ahead(-a.d*7.2);if(k>a.L/2-.4)gap=Math.min(gap,k-a.L/2);}
  const want=Math.max(0,Math.min(a.max,gap*1.5));a.v+=Math.max(-26*dt,Math.min(6*dt,want-a.v));if(gap<=.05)a.v=0;p.x+=a.v*a.d*dt;if(p.x*a.d>180){if(A.every(b=>b===a||b.d!==a.d||Math.abs(b.g.position.x+a.d*180)>9))p.x=-a.d*180;else a.v=0;}a.g.visible=Math.abs(p.x-me.position.x)<95;});});}
// תושבי העיר: הולכים על המדרכה ומנופפים כשמתקרבים
function walkers(){const SEG=[[-27,-8,-4.5],[8,22,-4.5],[-21,-7,5.1],[8,27,5.1],[-51,-33,4.6],[55,72,-4.5],[86,98,-4.5],[-98,-76,-4.5],[-97,-58,4.9],[56,92,4.9],[104,131,4.9],[-130,-103,4.9]];if(lite)SEG.length=6;
 SEG.forEach(([a,b,z],i)=>{const v=person(CHARS[(i*3+1)%CHARS.length].skin);v.position.set(a+(b-a)*((i*.37)%1),0,z);scene.add(v);v.traverse(m=>{if(i>5)m.castShadow=false;});const s=.9+(i%4)*.05;v.scale.setScalar(s);let d=i%2?1:-1,lt=0,w=0,wave=0,seen=false;
  anims.push(t=>{const dt=Math.max(0,Math.min(.05,t-lt));lt=t;const far=Math.abs(v.position.x-me.position.x);v.visible=far<70;if(!v.visible)return;const near=Math.hypot(v.position.x-me.position.x,v.position.z-me.position.z)<3.2&&!gateOpen();if(near&&!seen&&!driving){wave=2.4;seen=true;}if(!near&&far>9)seen=false;const L=v.userData.legs,A=v.userData.arms;
   if(wave>0){wave-=dt;const r=Math.atan2(me.position.x-v.position.x,me.position.z-v.position.z);v.rotation.y+=Math.atan2(Math.sin(r-v.rotation.y),Math.cos(r-v.rotation.y))*Math.min(1,dt*8);L[0].rotation.x=L[1].rotation.x=A[0].rotation.x=A[1].rotation.x=0;A[1].rotation.z=2.5+Math.sin(t*10)*.35;if(wave<=0)A[1].rotation.z=.1;return;}
   v.position.x+=d*dt*2.1;if(v.position.x>b)d=-1;if(v.position.x<a)d=1;v.rotation.y=d*Math.PI/2;w+=dt*7;const q=Math.sin(w)*.5;L[0].rotation.x=q;L[1].rotation.x=-q;A[0].rotation.x=-q;A[1].rotation.x=q;});});}
/* ---------- emotes: how friends talk without a chat ---------- */
const EMO=[['👋','שלום'],['🕺','ריקוד'],['❤️','לב'],['😂','צחוק'],['🎉','מסיבה'],['👍','מעולה'],['😮','וואו'],['🏃','בואו אחריי']];
let emoI=-1,emoT=0,emoN=0;
const emoTex={};function bubble(ch){const k=emoTex[ch]||(emoTex[ch]=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fff';g.strokeStyle='#2a0f3d';g.lineWidth=7;g.beginPath();g.arc(64,56,50,0,7);g.fill();g.stroke();g.beginPath();g.moveTo(50,100);g.lineTo(64,124);g.lineTo(78,100);g.fill();g.font='62px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,64,61);return c;})());const s=new THREE.Sprite(new THREE.SpriteMaterial({map:srgb(new THREE.CanvasTexture(k)),toneMapped:false,transparent:true}));s.scale.set(1.5,1.5,1);s.position.y=5;return s;}
let myBub=null;function showEmote(i,ch){if(myBub)me.remove(myBub);myBub=bubble(ch||EMO[i][0]);me.add(myBub);emoT=3;emoI=ch?-1:i;if(!ch)emoN=(emoN+1)%10;}
function doEmote(i){if(gateOpen()||!$('panel').hidden)return;showEmote(i);beep(660+i*40);$('emoRow').hidden=true;}
function poseEmote(av,i,t){const A=av.userData.arms,L=av.userData.legs;if(i===0||i===7){A[1].rotation.x=0;A[1].rotation.z=2.5+Math.sin(t*11)*.35;}else if(i===1){A[0].rotation.z=-1.6-Math.sin(t*9)*.9;A[1].rotation.z=1.6-Math.sin(t*9)*.9;L[0].rotation.x=Math.sin(t*9)*.5;L[1].rotation.x=-Math.sin(t*9)*.5;av.rotation.y=Math.sin(t*4.5)*.8;av.position.y=Math.abs(Math.sin(t*9))*.25;}else if(i===4||i===6){A[0].rotation.z=-2.6;A[1].rotation.z=2.6;av.position.y=Math.abs(Math.sin(t*8))*.35;}else if(i===3){av.rotation.x=Math.sin(t*16)*.08;}else if(i===5){A[1].rotation.x=-1.5;}}
function unpose(av){const A=av.userData.arms;A[0].rotation.set(0,0,-.1);A[1].rotation.set(0,0,.1);av.rotation.set(0,0,0);av.position.y=0;}
let emoL=0;function emoteTick(){const t=performance.now()/1000,dt=Math.min(.1,t-emoL);emoL=t;
 if(emoT>0){emoT-=dt;if(myBub)myBub.position.y=5+Math.sin(t*5)*.1;if(emoI>=0&&!driving&&!seated&&!mermaid&&!isMoving)poseEmote(avatar,emoI,t);else if(emoI>=0&&dance<=0)unpose(avatar);if(emoT<=0){if(myBub)me.remove(myBub);myBub=null;if(emoI>=0&&dance<=0)unpose(avatar);emoI=-1;}}
 ghosts.forEach(o=>{if(!(o.eT>0))return;o.eT-=dt;if(o.bub)o.bub.position.y=5+Math.sin(t*5)*.1;if(o.f==='i')poseEmote(o.av,o.eI,t);else unpose(o.av);if(o.eT<=0){if(o.bub)o.g.remove(o.bub);o.bub=null;unpose(o.av);}});}
function ghostEmote(o,e){if(!/^[0-8][0-9]$/.test(e||'')){o.e='';return;}if(o.e===e)return;o.e=e;o.eI=+e[0];o.eT=3;if(o.bub)o.g.remove(o.bub);o.g.add(o.bub=bubble(EMO[o.eI][0]));}
{const b=el('button','😀',app);b.id='emo';b.setAttribute('aria-label','תנועות ואימוג\'ים');const r=el('div',null,app);r.id='emoRow';r.hidden=true;EMO.forEach(([e,n],i)=>{const q=el('button',e,r);q.setAttribute('aria-label',n);q.title=n;q.onclick=()=>doEmote(i);});b.onclick=()=>{r.hidden=!r.hidden;};addEventListener('keydown',e=>{if(!typing()&&e.key>='1'&&e.key<='8')doEmote(+e.key-1);});}
/* ---------- other players ---------- */
// כל מה שמגיע משחקן אחר נבדק לפני שמשתמשים בו
function cleanSkin(t){let k={};try{k=JSON.parse(t)||{}}catch(e){}const o={},D=CHARS[0].skin;['body','hair','eyes','shirt','pants'].forEach(f=>o[f]=HEX.test(k[f])?k[f]:D[f]);['lip','blush','shade','nails'].forEach(f=>{if(HEX.test(k[f]))o[f]=k[f];});o.style=STY.includes(k.style)?k.style:'short';o.acc=ACCS.includes(k.acc)?k.acc:'none';['block','crop','hoops','neck'].forEach(f=>o[f]=k[f]===true);return o;}
const cleanName=n=>String(n||'').replace(/[^\p{L}\p{N}_]/gu,'').slice(0,14)||'שחקן';
const LIVE=()=>Net&&Net.user&&!gateOpen()&&!MINI[place]&&!['flight','hotelroom'].includes(place)&&(place!=='villa'||!!visit||openV)&&(!Net.isAdmin||entered);
const ghosts=new Map(),MAXG=24;let sentP='',sentT=0;
function tag(text,mine){const c=document.createElement('canvas');c.width=512;c.height=112;const g=c.getContext('2d');g.font='900 58px Rubik,Arial';g.textAlign='center';g.textBaseline='middle';const w=Math.min(500,g.measureText(text).width+60);g.fillStyle=mine?'#c2417fdd':'#2a0f3dcc';g.beginPath();if(g.roundRect)g.roundRect(256-w/2,8,w,96,48);else g.rect(256-w/2,8,w,96);g.fill();g.fillStyle='#fff';g.fillText(text,256,58,470);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:srgb(new THREE.CanvasTexture(c)),toneMapped:false,transparent:true}));s.scale.set(2.9,.635,1);s.position.y=3.85;return s;}
let myTag=null;function nameMe(){if(myTag)me.remove(myTag);myTag=null;if(Net&&Net.user){myTag=tag(cleanName(Net.user.name),true);me.add(myTag);}}
function packPos(){const p=me.position,f=driving?'d'+(S.car||'red'):seated?'s':hop!==null?'j':isMoving?'w':'i';return [p.x.toFixed(1),p.y.toFixed(1),p.z.toFixed(1),me.rotation.y.toFixed(2),f,emoT>0&&emoI>=0?emoI+''+emoN:'',tg?tg.role:''].join(',')+(bfx?','+bfx:'');}
function readPos(t){const a=String(t).split(','),n=a.slice(0,4).map(Number);if(n.length<4||n.some(v=>!Number.isFinite(v)))return null;const lim=(v,m)=>Math.max(-m,Math.min(m,v));return {x:lim(n[0],600),y:lim(n[1],40),z:lim(n[2],600),r:lim(n[3],10),f:String(a[4]||'i'),e:a[5],x8:/^[GSFD]$/.test(a[7]||'')?a[7]:'',g:/^(T|R|X[a-z0-9]{1,4})$/.test(a[6]||'')?a[6]:''};}
function dropGhosts(){ghosts.forEach(o=>o.g.parent&&o.g.parent.remove(o.g));ghosts.clear();showHere();}
function showHere(){const e=$('here');e.hidden=!(Net&&Net.user);e.textContent='👥 '+(ghosts.size+1);e.title='כמה שחקנים נמצאים כאן עכשיו';}
function seeGhost(id,d){const q=d&&readPos(d.p);if(!q)return;let o=ghosts.get(id);
 if(!o){if(ghosts.size>=MAXG)return;o={g:new THREE.Group(),s:null,f:'',walk:0,name:cleanName(d.n)};o.g.add(tag(o.name));o.g.position.set(q.x,q.y,q.z);o.g.rotation.y=q.r;scene.add(o.g);ghosts.set(id,o);showHere();if(place==='city')toast('👋 '+o.name+' כאן!');}
 if(o.s!==d.s){o.s=d.s;friendRecs(o,d.s);hostSeen(id,d.s);if(o.av)o.g.remove(o.av);o.av=person(cleanSkin(d.s));o.av.traverse(m=>m.castShadow=false);o.g.add(o.av);o.f='';}
 if(o.f!==q.f){o.f=q.f;if(o.car)o.g.remove(o.car);o.car=null;const c=q.f[0]==='d'&&['red','blue','mint','limo'].includes(q.f.slice(1))&&q.f.slice(1);if(c)o.g.add(o.car=carMesh(c));o.av.visible=!c;}
 o.tg=q.g;const e0=o.e;ghostEmote(o,q.e);if(o.e&&o.e!==e0&&o.eI===8)gotInvite(id,o);o.to=q;}
function goneGhost(id){const o=ghosts.get(id);if(!o)return;o.g.parent&&o.g.parent.remove(o.g);ghosts.delete(id);showHere();}
function joinRoom(){dropGhosts();if(!Net||!Net.user)return;if(!LIVE()||document.hidden){Net.leave();return;}sentP=packPos();Net.enter(roomName(),{n:Net.user.name,s:packMe(),p:sentP},seeGhost,goneGhost);}
let ghostLast=0;function ghostTick(){const now=performance.now(),dt=Math.min(.1,(now-ghostLast)/1000);ghostLast=now;
 ghosts.forEach(o=>{const a=o.to,g=o.g,far=Math.hypot(a.x-g.position.x,a.z-g.position.z),k=far>14?1:Math.min(1,dt*9);g.position.x+=(a.x-g.position.x)*k;g.position.y+=(a.y-g.position.y)*k;g.position.z+=(a.z-g.position.z)*k;let r=a.r-g.rotation.y;r=Math.atan2(Math.sin(r),Math.cos(r));g.rotation.y+=r*k;
  const L=o.av.userData.legs,A=o.av.userData.arms,go=o.f==='w'||far>.25;if(go)o.walk+=dt*15;const sw=o.f==='s'?0:go?Math.sin(o.walk)*.7:0;L[0].rotation.x=o.f==='s'?-1.4:sw;L[1].rotation.x=o.f==='s'?-1.4:-sw;A[0].rotation.x=o.f==='j'?-2.6:-sw;A[1].rotation.x=o.f==='j'?-2.6:sw;});
 if(LIVE()&&now-sentT>160){const p=packPos();if(p!==sentP){sentP=p;sentT=now;Net.move(p);}}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush();joinRoom();});
addEventListener('pagehide',flush);
/* ---------- together: tag, villa visits, records ---------- */
const earn=(k,n,cap)=>{const d=dayStr(new Date());if(!S.earn||S.earn.d!==d)S.earn={d};const h=S.earn[k]||0;if(h>=cap)return 0;const m=Math.min(n,cap-h);S.earn[k]=h+m;S.money+=m;save();hud();return m;};
const hid=u=>{let h=7;for(const c of String(u))h=(h*31+c.charCodeAt(0))>>>0;return h.toString(36).slice(-4);};
const nowS=()=>performance.now()/1000;
let tg=null;const ring=c=>{const r=new THREE.Mesh(new THREE.TorusGeometry(.95,.13,6,24),gl(c));r.rotation.x=Math.PI/2;r.position.y=.12;return r;};
const TC={T:'#ff3030',R:'#3d8bff'};
function setRing(o,host,role){const c=role?(role==='T'?TC.T:TC.R):'';if(o.ringC===c&&(!c||o.ring.parent===host))return;if(o.ring&&o.ring.parent)o.ring.parent.remove(o.ring);o.ring=null;o.ringC=c;if(c)host.add(o.ring=ring(c));}
const myRing={};
function tagStop(msg){if(!tg)return;tg=null;setRing(myRing,me,'');stat('');if(msg)toast(msg);curKey=null;}
function tagStart(){if(tg){tagStop('יצאת מהתופסת');return;}if(!Net||!Net.user){toast('תופסת משחקים עם חברים מחוברים');return;}if(place!=='city'){toast('תופסת משחקים בעיר');return;}if(job)jobEnd();if(driving){driving=false;syncCar();}if(wheels){wheels=null;syncWheels();}tg={role:'R',lone:nowS(),run:nowS(),cool:0};toast('🏃 תופסת! חברים בעיר יכולים להצטרף דרך כפתור 😀');}
function tagTick(){ghosts.forEach(o=>setRing(o,o.g,o.tg));if(!tg)return;const t=nowS();if(place!=='city'||!LIVE()){tagStop();return;}if(driving){tagStop('בתופסת רצים ברגל');return;}
 const P=[...ghosts].filter(([,o])=>o.tg),my=hid(Net.user.uid),its=P.filter(([,o])=>o.tg==='T'),gives=P.filter(([,o])=>o.tg[0]==='X');
 if(!P.length){tg.role='R';tg.lone=t;stat('🏃 תופסת: מחכים לחברים שיצטרפו');setRing(myRing,me,'R');return;}
 if(tg.role==='R'&&t>tg.cool&&gives.some(([,o])=>o.tg==='X'+my)){tg.role='T';tg.cool=t+4.5;toast('😱 תפסו אותך! עכשיו תורך לתפוס');beep(300);}
 else if(tg.role==='R'){if(its.length||gives.length)tg.lone=t;else if(t-tg.lone>2.5&&P.every(([id])=>my<hid(id))){tg.role='T';tg.cool=t+3;toast('🏃 התור שלך לתפוס!');}}
 else if(tg.role==='T'){if(its.some(([id])=>hid(id)<my)&&t>tg.cool){tg.role='R';tg.cool=t+2;}else if(t>tg.cool){const v=P.find(([,o])=>o.tg==='R'&&Math.hypot(o.g.position.x-me.position.x,o.g.position.z-me.position.z)<1.9);if(v){tg.role='X'+hid(v[0]);tg.to=v[0];tg.xt=t;toast('🎉 תפסת את '+v[1].name+'!');beep(900);count('tag');earn('tag',1,10);}}}
 else{const o=ghosts.get(tg.to);if(o&&o.tg==='T'){tg.role='R';tg.cool=t+3;tg.run=tg.lone=t;}else if(t-tg.xt>2.5){tg.role='T';tg.cool=t+1;}}
 if(tg.role==='R'&&its.length){if(t-tg.run>30){tg.run=t;if(earn('tag',1,10))toast('🪙 +1, ברחת 30 שניות!');}}else tg.run=t;
 setRing(myRing,me,tg.role);const it=its[0];stat(tg.role==='T'?(t<tg.cool?'🔴 מתחילים לתפוס עוד רגע...':'🔴 התור שלך לתפוס! לרוץ אחרי חברים'):it?'🔵 לברוח מ'+it[1].name+'!':'🏃 תופסת');}
/* villa visits */
let visit=null,openV=false,invite=null;
const FK=()=>Object.keys(FURN);
const roomName=()=>place==='home'?'h-'+homeAt:place==='villa'&&visit?'v-'+visit.id.slice(0,17):place==='villa'&&openV?'v-'+Net.user.uid.slice(0,17):place;
function packMe(){const o={...S.skin};if(S.rec)o.r=S.rec;if(JSON.stringify(o).length>430)delete o.r;if(place==='villa'&&openV){delete o.r;const L=S.furn.filter(f=>f.fl===floor).slice(0,30).map(f=>FK().indexOf(f.t).toString(36)+Math.round(f.x)+'_'+Math.round(f.z));do{o.v=floor+'|'+L.join('|');}while(JSON.stringify(o).length>500&&L.pop()!==undefined);}const t=JSON.stringify(o);return t.length>500?JSON.stringify(S.skin).slice(0,500):t;}
function readVilla(t){const m=String(t).split('|'),fl=Math.max(0,Math.min(99,parseInt(m[0])||0)),F=[];m.slice(1,31).forEach(q=>{const a=/^([0-9a-z])(-?\d{1,2})_(-?\d{1,2})$/.exec(q);const k=a&&FK()[parseInt(a[1],36)];if(k)F.push({t:k,x:Math.max(-12,Math.min(12,+a[2])),z:Math.max(-8,Math.min(18,+a[3])),fl});});return {fl,F};}
function inviteAll(){if(!Net||!Net.user){toast('צריך להיות מחוברים כדי להזמין');return;}if(!LIVE()||MINI[place]){toast('מזמינים מהעיר, כשיש חברים ליד');return;}if(!ghosts.size){toast('אין כאן חברים כרגע. מזמינים כשהם לידך');return;}tagStop();showEmote(8);beep(700);toast('🏡 ההזמנה נשלחה! עוד רגע הולכים לוילה');const from=place;setTimeout(()=>{if(place===from&&!gateOpen()){openV=true;goto('villa');count('guest');}},3200);}
function gotInvite(id,o){if(place==='villa'||MINI[place])return;invite={id,name:o.name,until:nowS()+60};toast('🏡 הזמנה לוילה של '+o.name+'! לוחצים על הכפתור');beep(700);curKey=null;}
function acceptInvite(){const i=invite;invite=null;visit={id:i.id,name:i.name,fl:0,F:[],key:''};goto('villa');toast('ברוכים הבאים לוילה של '+i.name+' 🏡');}
function hostSeen(id,s){if(!visit||place!=='villa'||id!==visit.id)return;let v='';try{v=JSON.parse(s).v}catch(e){}if(typeof v!=='string'||v===visit.key)return;const q=readVilla(v),same=q.fl===visit.fl,p=me.position.clone();visit.key=v;visit.fl=q.fl;visit.F=q.F;setTimeout(()=>{if(!visit||place!=='villa')return;goto('villa');if(same)me.position.copy(p);},0);}
const villaOwn=P.villa;P.villa=()=>{if(!visit){villaOwn();return;}const k=[S.furn,S.art,S.streak,floor];S.furn=visit.F;S.art=[];S.streak=visit.fl+1;floor=visit.fl;try{villaOwn();}finally{[S.furn,S.art,S.streak,floor]=k;}spots=spots.filter(s=>!/רהיט|לקומה/.test(s.label));sign(scene,'הוילה של '+visit.name,0,5.5,-8.6,'#c2417f',6);};
/* records */
const TIMED=['obby1','obby2','obby3','obby4','obby5','obby6','maze','maze2','race'];let miniT=0;
const secTxt=n=>n.toFixed(1)+' שנ׳';
function record(k){if(!TIMED.includes(k)||!miniT)return;const n=Math.round((nowS()-miniT)*10)/10;miniT=0;S.rec=S.rec||{};const o=S.rec[k];if(!o||n<o){S.rec[k]=n;save();setTimeout(()=>toast('⏱️ שיא חדש! '+secTxt(n)),500);}else setTimeout(()=>toast('⏱️ '+secTxt(n)+'. השיא שלך: '+secTxt(o)),500);}
function friendRecs(o,s){let r;try{r=JSON.parse(s).r}catch(e){}if(!r||typeof r!=='object')return;const q={};TIMED.forEach(k=>{if(typeof r[k]==='number'&&r[k]>=3&&r[k]<3600)q[k]=r[k];});if(!Object.keys(q).length)return;S.fr=S.fr||{};const t=JSON.stringify(q);if(JSON.stringify(S.fr[o.name])===t)return;delete S.fr[o.name];S.fr[o.name]=q;const n=Object.keys(S.fr);if(n.length>30)delete S.fr[n[0]];save();}
function records(){const p=panel('🏆 לוח השיאים');el('p','הזמנים שלך ושל חברים שפגשת. הכי מהיר למעלה!',p);let any=false;TIMED.forEach(k=>{if(!MINI[k])return;const L=Object.entries(S.fr||{}).filter(a=>a[1][k]).map(a=>[a[0],a[1][k]]);if(S.rec&&S.rec[k])L.push([(Net&&Net.user?cleanName(Net.user.name):'השיא שלי')+' ⭐',S.rec[k]]);if(!L.length)return;any=true;el('h3',MINI[k][0],p);L.sort((a,b)=>a[1]-b[1]).slice(0,5).forEach(([n,s],i)=>el('p',['🥇','🥈','🥉','4.','5.'][i]+' '+n+' · '+secTxt(s),p));});if(!any)el('p','עוד אין שיאים. מסיימים מסלול, מבוך או מרוץ בעולם המשחקים, והזמן נרשם כאן.',p);if(place!=='games')btn(el('div',null,p,'row'),'🎮 לעולם המשחקים',()=>goto('games','city'),'go');}
/* ---------- city jobs and hidden stars ---------- */
let job=null,jobArrow=null;const beds=[];
const JOBS={pizza:['🍕 שליחויות','להביא 3 פיצות בזמן',4],taxi:['🚕 מונית','להסיע 2 נוסעים ליעד',5],garden:['🌻 גינון','להשקות 5 ערוגות פרחים',4]};
function jobPanel(){const p=panel('💼 עבודות בעיר');const d=dayStr(new Date()),n=S.earn&&S.earn.d===d&&S.earn.job||0;el('p',n>=20?'עבדת מספיק להיום. מחר יהיו עוד עבודות!':'בוחרים עבודה, הולכים אחרי החץ ומרוויחים מונים. הרווחת היום '+n+' מתוך 20.',p);const r=el('div',null,p,'row');if(job)btn(r,'⏹ להפסיק את העבודה',()=>{close();jobEnd();});else if(n<20)Object.entries(JOBS).forEach(([k,[t,x,c]])=>btn(r,t+': '+x+' ('+moneyTxt(c)+')',()=>{close();jobStart(k);},'go'));}
const PLACES=['cinema','mall','school','airport','hotel','gym','luna','palace','cafe','salon','fashion','theater','safari','garden','studio','games','snow'];
function jobStart(k){if(place!=='city'){toast('העבודות מחכות בעיר');return;}tagStop();jobEnd();const pk=pickN(jobSpots().filter(a=>{const r=far2(a,me.position);return r<(me.position.z<40?80:175)&&r>9;}));let T=[];
 if(k==='pizza')T=pk.slice(0,3).map(a=>({x:a.x,z:a.z,t:'🍕 פיצה ל'+a.n}));
 if(k==='taxi')for(let i=0;i<2;i++){const a=pk[i*2],b=pk[i*2+1];if(!b)break;T.push({x:a.x,z:a.rz,t:'🙋 לאסוף נוסע',who:i,zz:a.zz},{x:b.x,z:b.rz,t:'🚕 לנסוע אל: '+b.n});}
 if(k==='garden')T=beds.filter(b=>(b[1]<40)===(me.position.z<40)).sort((a,b)=>Math.hypot(a[0]-me.position.x,a[1]-me.position.z)-Math.hypot(b[0]-me.position.x,b[1]-me.position.z)).slice(0,5).map(([x,z])=>({x,z,t:'💧 להשקות פרחים'}));
 if(!T.length)return;const dist=T.reduce((s,q,i)=>s+1.35*far2(q,i?T[i-1]:me.position),0);job={k,T,i:0,end:nowS()+25+dist/(k==='taxi'?9:6)+T.length*5,o:new THREE.Group()};scene.add(job.o);if(k==='taxi'){if(!S.car)S.car='red';driving=true;syncCar();curKey=null;}jobArrow=new THREE.Group();const c=mesh(jobArrow,new THREE.ConeGeometry(.32,.9,4),gl('#ffc21a'),0,0,.3);c.rotation.x=Math.PI/2;me.parent.add(jobArrow);jobMark();toast(JOBS[k][0]+': יוצאים לדרך!');}
function jobMark(){const o=job.o,q=job.T[job.i];while(o.children.length)o.remove(o.children[0]);o.position.set(q.x,0,q.z);const b=mesh(o,new THREE.CylinderGeometry(1.1,1.1,9,18,1,true),new THREE.MeshBasicMaterial({color:col('#ffd45e'),transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false}),0,4.5,0);b.castShadow=false;const r=mesh(o,new THREE.TorusGeometry(1.3,.12,6,24),gl('#ffc21a'),0,.12,0);r.rotation.x=Math.PI/2;if(q.who!=null){const v=person(CHARS[(q.who*4+2)%CHARS.length].skin);v.position.z=q.zz-q.z;v.rotation.y=q.zz<0?0:Math.PI;v.userData.arms[1].rotation.z=2.6;o.add(v);}}
function jobEnd(msg){if(!job)return;if(job.o.parent)job.o.parent.remove(job.o);if(jobArrow&&jobArrow.parent)jobArrow.parent.remove(jobArrow);job=jobArrow=null;stat('');if(msg)toast(msg);}
function jobTick(){if(!job)return;if(place!=='city'){jobEnd();return;}const q=job.T[job.i],p=me.position,t=nowS(),d=Math.hypot(q.x-p.x,q.z-p.z),left=job.end-t;if(left<0){jobEnd('⏰ הזמן נגמר. אפשר לנסות שוב!');return;}if(job.k==='taxi'&&!driving){jobEnd('העבודה הופסקה, יצאת מהמכונית');return;}
 if(jobArrow){jobArrow.position.set(p.x,p.y+4.9+Math.sin(t*5)*.12,p.z);jobArrow.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);}
 const txt=q.t+' · '+Math.round(d)+' מ׳ · ⏱ '+Math.ceil(left);if(job.txt!==txt)stat(job.txt=txt);
 if(d<(driving?3.4:2.2)){beep(780);if(++job.i>=job.T.length){const k=job.k,m=earn('job',JOBS[k][2],20);count('job');jobEnd('🎉 עבודה מצוינת! הרווחת '+moneyTxt(m));}else{toast('✅ יופי! הלאה');jobMark();}}}
const STARS=[[-121,-15.8],[-88,-16],[-48.5,-15.5],[-23.5,-16],[28.5,-16],[61.5,-15.8],[87.5,-15.5],[119,-15.6],[-103,18.6],[108,18.8]];
function hideStars(){STARS.forEach(([x,z],i)=>{if((S.star||[]).includes(i))return;const g=new THREE.Group(),s=new THREE.Shape();for(let k=0;k<10;k++){const a=k*Math.PI/5,r=k%2?.3:.7;s[k?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r);}const q=new THREE.ExtrudeGeometry(s,{depth:.2,bevelEnabled:false});q.translate(0,0,-.1);mesh(g,q,gl('#ffe14a'),0,0,0);g.position.set(x,1.6,z);scene.add(g);let got=false;anims.push(t=>{g.rotation.y=t*2;if(got||Math.hypot(me.position.x-x,me.position.z-z)>1.9)return;got=true;scene.remove(g);S.star=(S.star||[]).concat(i);S.money+=2;beep(1100);if(S.star.length>=STARS.length){S.money+=20;if(!S.owned.includes('halo'))S.owned.push('halo');toast('🌟 מצאת את כל הכוכבים! קיבלת הילה זוהרת ו־20 מונים');}else toast('⭐ כוכב נסתר! '+S.star.length+' מתוך '+STARS.length);save();hud();});});}
/* ---------- more furniture and accessories ---------- */
Object.assign(FURN,{bean:['פוף',2],books:['ספרייה',3],fish:['אקווריום',6],piano:['פסנתר',8],arcade:['מכונת משחק',7],disco:['כדור דיסקו',5],tent:['אוהל קטן',4]});
const furnOld=furnMesh;furnMesh=function(t){if(!['bean','books','fish','piano','arcade','disco','tent'].includes(t))return furnOld(t);const g=new THREE.Group();
 if(t==='bean'){ball(g,.9,'#ff7eb6',0,.5,0).scale.set(1,.65,1);ball(g,.6,'#ff9ecb',0,.95,-.35).scale.y=.8;}
 if(t==='books'){box(g,2.2,2.8,.6,'#8a5a33',0,1.4,0);for(let r=0;r<3;r++){box(g,2,.7,.1,'#5a3a24',0,.6+r*.85,.27);for(let i=0;i<9;i++)box(g,.16,.45+(i*7%3)*.07,.3,RB[(i+r*2)%RB.length],-.8+i*.2,.52+r*.85,.3);}}
 if(t==='fish'){box(g,2.2,.9,.9,'#3a3a52',0,.45,0);box(g,2.1,1.2,.8,std({color:'#6fd8ff',transparent:true,opacity:.45,roughness:.1}),0,1.5,0);box(g,2.2,.12,.9,'#3a3a52',0,2.15,0);[['#ff8a1a',-.5,1.4],['#ffd45e',.3,1.7],['#ff5fae',.6,1.3]].forEach(([c,x,y])=>{ball(g,.15,c,x,y,0).scale.set(1.4,1,.6);cone(g,.11,.2,c,x-.24,y,0).rotation.z=-Math.PI/2;});[-.7,.1,.8].forEach(x=>cyl(g,.03,.05,.5,'#3fbf5f',x,1.2,-.2));}
 if(t==='piano'){box(g,2.6,1.5,.8,gloss('#1c1626'),0,.9,-.2);box(g,2.5,.12,.6,'#ffffff',0,1.05,.45);for(let i=0;i<10;i++)if(i%7!==2&&i%7!==6)box(g,.1,.06,.34,'#16121e',-1.05+i*.235,1.13,.33);box(g,2.6,.15,.7,gloss('#1c1626'),0,.94,.45);[-1.2,1.2].forEach(x=>box(g,.14,.9,.14,'#1c1626',x,.45,.65));cyl(g,.4,.4,.14,'#c2417f',0,.62,1.5);cyl(g,.07,.2,.6,'#1c1626',0,.3,1.5);}
 if(t==='arcade'){box(g,1.3,2.9,1,'#8a6bff',0,1.45,0);mesh(g,new THREE.PlaneGeometry(1.05,.8),emo('👾','#14103a'),0,2,.52);box(g,1.3,.15,.6,'#ff5fae',0,1.35,.65);ball(g,.11,'#ff3030',-.3,1.6,.7);[.1,.35].forEach(x=>cyl(g,.08,.08,.08,'#ffd45e',x,1.46,.7));box(g,1.34,.35,1.04,gl('#ffd45e'),0,2.8,0);}
 if(t==='disco'){cyl(g,.03,.03,1,'#8a8a94',0,3.5,0);const b=mesh(g,new THREE.SphereGeometry(.55,12,8),new THREE.MeshStandardMaterial({color:'#e8ecff',metalness:.9,roughness:.15,flatShading:true}),0,2.7,0);RB.slice(0,6).forEach((c,i)=>{const m=mesh(g,new THREE.CircleGeometry(.35,12),gl(c),Math.cos(i*1.05)*1.3,.06,Math.sin(i*1.05)*1.3);m.rotation.x=-Math.PI/2;});}
 if(t==='tent'){const c=mesh(g,new THREE.ConeGeometry(1.4,2.5,6),'#8fd8ff',0,1.25,0);c.rotation.y=Math.PI/6;const d=mesh(g,new THREE.CircleGeometry(.6,3),gl('#4a3a6a'),0,.65,1.02);d.rotation.set(-.46,0,Math.PI/2);ball(g,.15,'#ffd45e',0,2.55,0);}
 return g;};
Object.assign(ACC,{pack:['תיק גב',3],cape:['גלימת גיבורים',6],wings:['כנפי מלאך',10]});ACCS.push('pack','cape','wings','halo');
function backWear(g,k){const a=k.acc,y=k.block?1.75:1.7;
 if(a==='pack'){box(g,.75,.85,.35,'#ff6b4d',0,y,-.48);box(g,.55,.35,.14,'#ffd45e',0,y-.18,-.7);}
 if(a==='cape'){const c=box(g,1.05,1.75,.07,'#e8213c',0,y-.35,-.5);c.rotation.x=.16;box(g,1.1,.14,.5,'#ffd45e',0,y+.48,-.18);}
 if(a==='wings')[-1,1].forEach(s=>{for(let i=0;i<4;i++){const f=ball(g,.5,'#ffffff',s*(.5+i*.22),y+.35-i*.2,-.5);f.scale.set(1.15-i*.14,.36,.16);f.rotation.z=s*(.75-i*.32);}});
 if(a==='halo'){const h=mesh(g,new THREE.TorusGeometry(.42,.07,8,22),gl('#ffe14a'),0,k.block?3.55:3.45,0);h.rotation.x=Math.PI/2-.15;}}
const cityMore=P.city;P.city=()=>{cityMore();hideStars();};
EMO.push(['🏡','הזמנה לוילה']);
{const r=$('emoRow');[['🏃 תופסת',tagStart],['🏡 להזמין לוילה',inviteAll],['🏆 שיאים',records],['💼 עבודות',jobPanel]].forEach(([t,f])=>{const b=btn(r,t,()=>{r.hidden=true;f();});b.className='wide';});}
/* ---------- neighbourhood: a house for every player, designed from the inside ---------- */
Object.assign(NAMES,{hood:'השכונה',home:'הבית'});
Object.assign(FURN,{chair:['כיסא',1],kitchen:['מטבח',5],fridge:['מקרר',4],bath:['אמבטיה',4],closet:['ארון',3],desk:['שולחן מחשב',4],mirror:['מראה',2],swing:['נדנדה',5],plush:['דובי ענק',3],castle:['ארמון צעצוע',5]});
const furnOld2=furnMesh;furnMesh=function(t){const g=new THREE.Group(),W='#ffffff';
 if(t==='chair'){box(g,.9,.14,.9,'#ffb057',0,.6,0);box(g,.9,1,.12,'#ffb057',0,1.1,-.4);[-.35,.35].forEach(x=>[-.35,.35].forEach(z=>box(g,.1,.6,.1,'#8a5a33',x,.3,z)));}
 else if(t==='kitchen'){box(g,3.6,1.1,1,W,0,.55,0);box(g,3.7,.1,1.1,gloss('#4a4a58'),0,1.15,0);[-1.2,0,1.2].forEach(x=>box(g,1,.8,.06,'#5ee0c8',x,.55,.52));box(g,.9,.06,.6,'#9fb0bc',-1,1.2,0);cyl(g,.05,.05,.5,gloss('#d8d8e0'),-1,1.45,-.3);[.7,1.3].forEach(x=>cyl(g,.22,.22,.05,'#1a1a22',x,1.22,0));box(g,3.6,.9,.6,'#ff8fd0',0,2.7,-.2);cyl(g,.25,.22,.35,'#e8413c',.7,1.4,0);}
 else if(t==='fridge'){rbox(g,1.3,2.7,1.1,'#bfeaff',0,1.35,0,.12);box(g,1.2,.05,.05,'#6a8a9a',0,1.75,.56);[1,2.1].forEach(y=>box(g,.08,.5,.1,'#ffffff',-.45,y,.6));[['#ff5fae',.2,2.2],['#ffd45e',.35,1.2]].forEach(([c,x,y])=>box(g,.18,.18,.04,c,x,y,.58));}
 else if(t==='bath'){rbox(g,2.8,.9,1.5,W,0,.5,0,.2);box(g,2.4,.06,1.1,gl('#7fd8ff'),0,.94,0);[[-.7,.1],[-.3,-.2],[.2,.15],[.6,-.1]].forEach(([x,z],i)=>ball(g,.18+.04*(i%2),W,x,1.02,z));cyl(g,.05,.05,.7,gloss('#ffd45e'),1.2,1.2,0);ball(g,.2,'#ffd45e',-.1,1.1,.3);ball(g,.12,'#ffd45e',-.1,1.34,.36);}
 else if(t==='closet'){box(g,2.2,2.9,.9,'#c98a5a',0,1.45,0);[-.53,.53].forEach(x=>{box(g,.98,2.6,.06,'#e0a870',x,1.45,.47);ball(g,.07,'#ffd45e',x*.2,1.45,.54);});}
 else if(t==='desk'){box(g,2.4,.12,1.1,'#e0c8ff',0,1.1,0);[-1.05,1.05].forEach(x=>box(g,.14,1.1,1,'#8a6bff',x,.55,0));box(g,1.3,.8,.08,'#1a1a28',0,1.75,-.2);mesh(g,new THREE.PlaneGeometry(1.2,.7),gl('#7fe4ff'),0,1.75,-.15);box(g,.1,.3,.1,'#1a1a28',0,1.28,-.25);box(g,.9,.05,.3,W,0,1.19,.25);}
 else if(t==='mirror'){const m=mesh(g,new THREE.CylinderGeometry(.75,.75,.1,24),gloss('#ffd45e'),0,1.7,0);m.rotation.x=Math.PI/2;m.scale.z=1.4;const q=mesh(g,new THREE.CircleGeometry(.64,24),gl('#dff4ff'),0,1.7,.07);q.scale.y=1.4;box(g,1,.12,.6,'#c89a30',0,.06,0);box(g,.12,.8,.12,'#c89a30',0,.45,0);}
 else if(t==='swing'){[-1.3,1.3].forEach(x=>{[-1,1].forEach(s=>{const b=box(g,.14,3.1,.14,'#ff5fae',x,1.5,s*.5);b.rotation.x=-s*.33;});});box(g,2.8,.16,.16,'#8a6bff',0,2.95,0);[-.5,.5].forEach(x=>cyl(g,.03,.03,2.1,'#d8d8e0',x,1.9,0));box(g,1.3,.12,.6,'#ffd45e',0,.85,0);}
 else if(t==='plush'){const b='#c98d5b';ball(g,.85,b,0,.8,0);ball(g,.62,b,0,1.95,0);[-.42,.42].forEach(x=>{ball(g,.2,b,x,2.42,0);ball(g,.3,b,x*1.9,1.05,.3);ball(g,.32,b,x*1.2,.25,.65);ball(g,.07,'#1a1a22',x*.5,2.05,.55);});ball(g,.24,'#f0d0a8',0,1.82,.5);ball(g,.08,'#1a1a22',0,1.9,.72);box(g,.5,.2,.1,'#ff5fae',0,1.42,.6);}
 else if(t==='castle'){box(g,1.8,1.2,1.2,'#ffb0d4',0,.6,0);[-.9,.9].forEach(x=>[-.6,.6].forEach(z=>{cyl(g,.3,.3,1.9,'#e0c8ff',x,.95,z);cone(g,.4,.7,'#8a6bff',x,2.25,z);}));box(g,.6,.8,.1,'#6b3fa0',0,.4,.62);}
 else return furnOld2(t);return g;};
const PAL=['#ff8fc0','#ffd45e','#7fd8ff','#8fe0a0','#c8a8ff','#ff9a6a','#ffffff','#e85a5a','#5ec8b8','#6f8fe8','#b8e070','#4a4458'];
const SHAPES=['🏡 בקתה','🏢 וילה מודרנית','🏰 טירה','🍄 פטרייה'],FLOORS=[['עץ','wood','#b8804a'],['עץ בהיר','wood','#e0bc8a'],['אריחים','tile','#e8eef4'],['אריחים ורודים','tile','#ffc8dc'],['דשא','grass','#6ec850'],['שטיח סגול','plaster','#b8a0e8']];
const LOTS=48,HX=10.4,HZ=7.2;
const lotPos=i=>{const s=Math.floor(i/24),r=i%24,x=-121+(r>>1)*22,n=r%2===0;return {x,z:s*48+(n?-12:12),n};};
function homeDef(){const h=[...String(Net&&Net.user?Net.user.uid:'x')].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);return {w:h%7,r:(h>>>3)%12,d:(h>>>6)%12,s:(h>>>9)%4,iw:6,fl:0,open:1,items:[['bed',-8.5,-5,0],['rug',0,0,0],['sofa',0,-3,0],['table',5,0,0],['lamp',-6,-6,0],['plant',9.3,-6,0]]};}
const yardDef=()=>[['tree',-3.6,-3,0],['flowers',3.4,3,0],['bench',0,-3.2,0]];
const myHome=()=>{const h=S.home||(S.home=homeDef());if(!h.yard){h.yard=yardDef();h.fs=0;h.fc=6;}return h;};
const YK=()=>Object.keys(YARD),PK=()=>Object.keys(PETS),packL=(L,K)=>L.map(f=>K.indexOf(f[0]).toString(36)+[Math.round(f[1]*10),Math.round(f[2]*10),f[3]].join('_')).join('|');
const packHome=h=>[1,h.w,h.r,h.d,h.s,h.iw,h.fl,h.open?1:0,h.fs||0,h.fc||0,PK().indexOf(S.pet)+1].join('.')+'|'+packL(h.items,FK())+'~'+packL(h.yard||[],YK());
// עיצוב שמגיע משחקן אחר: כל ערך נבדק ונכנס לטווח מותר
function readHome(t){const [A,B]=String(t).slice(0,2500).split('~'),m=A.split('|'),a=m[0].split('.').map(v=>parseInt(v)||0),q=(v,n)=>Math.max(0,Math.min(n-1,v||0)),list=(L,K,X,Z)=>{const o=[];L.slice(0,60).forEach(e=>{const k=/^([0-9a-z])(-?\d{1,3})_(-?\d{1,3})_([0-3])$/.exec(e),f=k&&K[parseInt(k[1],36)];if(f)o.push([f,Math.max(-X,Math.min(X,k[2]/10)),Math.max(-Z,Math.min(Z,k[3]/10)),+k[4]]);});return o;};
 return {w:q(a[1],12),r:q(a[2],12),d:q(a[3],12),s:q(a[4],4),iw:q(a[5],12),fl:q(a[6],FLOORS.length),open:a[7]===1,fs:q(a[8],4),fc:q(a[9],12),pet:PK()[a[10]-1]||null,items:list(m.slice(1),FK(),HX,HZ),yard:B?list(B.split('|'),YK(),YX,YZ).slice(0,25):[]};}
let homesMap=new Map(),housesOff=null,homeAt=null,homeG=null,held=null,homeT=0,hoodG=new Map();
const me0=()=>Net&&Net.user?Net.user.uid:'me';
const mineHere=()=>place==='home'&&homeAt===me0();
function saveHome(now){myHome();save();const mine=homesMap.get(me0());if(mine){mine.h=JSON.parse(JSON.stringify(myHome()));mine.key=packHome(myHome());}clearTimeout(homeT);if(!Net||!Net.user||!cloudOn)return;homeT=setTimeout(()=>Net.putHouse(packHome(myHome()),LOTS).catch(e=>{if(e.code==='full')toast('כל המגרשים בשכונה תפוסים כרגע');else console.warn('house',e);}),now?0:1500);}
function watchHood(){if(housesOff||!Net||!Net.user)return;let first=true;housesOff=Net.watchHouses(all=>{if(all===null){homesMap=new Map();housesOff=null;if(place==='hood')drawHood();return;}const m=new Map(),used=new Set();Object.entries(all).forEach(([id,v])=>{const l=+(v&&v.l);if(!Number.isInteger(l)||l<0||l>=LOTS||used.has(l)||typeof v.d!=='string')return;used.add(l);const old=homesMap.get(id);m.set(id,old&&old.key===v.d&&old.l===l?old:{id,l,n:cleanName(v.n),key:v.d,h:readHome(v.d)});});homesMap=m;
  if(first){first=false;const q=m.get(me0());if(!q||q.key!==packHome(myHome()))saveHome(true);}if(place==='hood')drawHood();
  if(place==='home'&&!mineHere()){const o=homesMap.get(homeAt);if(!o){toast('הבית כבר לא כאן');goto('hood','home');}else if(homeG&&homeG.userData.key!==o.key){if(homeG.userData.sk!==skinKey(o.h)&&homeG.userData.sk.split('.').slice(4).join()!==skinKey(o.h).split('.').slice(4).join()){const p=me.position.clone();goto('home');me.position.copy(p);}else drawItems(o.h,o.key);}}});}
function unwatchHood(){if(housesOff)housesOff();housesOff=null;homesMap=new Map();}
/* outside */
function houseShape(h){const g=new THREE.Group(),w=PAL[h.w],r=PAL[h.r],d=PAL[h.d],W='#ffffff',Y='#ffe3a0';
 if(h.s===0){box(g,8,4,6,w,0,2,0);box(g,8.3,.4,6.3,W,0,.2,0);const q=prism(g,7.6,3,9,r,0,4,0);q.rotation.y=Math.PI/2;box(g,1,2.4,1,'#b8604a',2.6,6.2,-1);bdoor(g,d,W,1.8,2.6);[-2.7,2.7].forEach(x=>{bwin(g,x,2.2,3.05,1.5,1.5,Y);bwin(g,x,2.2,-3.05,1.5,1.5,Y,true);});}
 if(h.s===1){box(g,8.6,3.4,6,w,0,1.7,0);box(g,9,.3,6.5,r,0,3.5,0);box(g,5.6,3,5,w,-1.3,5.1,-.3);box(g,6.2,.3,5.6,r,-1.3,6.7,-.3);bdoor(g,d,W,1.8,2.6);[-2.9,2.9].forEach(x=>{bwin(g,x,1.9,3.05,1.9,1.9,Y);bwin(g,x,1.9,-3.05,1.9,1.6,Y,true);});bwin(g,-1.3,5.1,2.25,3.6,1.7,'#bfeaff');box(g,2.6,.7,.1,glass,2.9,4,3);}
 if(h.s===2){box(g,7,4.2,5.4,w,0,2.1,0);for(let i=0;i<6;i++)[-2.6,2.6].forEach(z=>box(g,.7,.7,.4,w,-3+i*1.2,4.5,z));[-3.6,3.6].forEach(x=>[-2.5,2.5].forEach(z=>{post(g,.95,5.6,w,x,2.8,z);spire(g,1.25,2.2,r,x,5.6,z,12);}));bdoor(g,d,W,1.8,2.6,2.75);[-1.9,1.9].forEach(x=>{bwin(g,x,2.9,2.75,.9,1.4,Y);bwin(g,x,2.9,-2.75,.9,1.4,Y,true);});}
 if(h.s===3){mesh(g,new THREE.CylinderGeometry(2.9,3.3,4,20),w,0,2,0);const c=mesh(g,new THREE.SphereGeometry(4.8,24,10,0,Math.PI*2,0,Math.PI/2),r,0,3.7,0);c.scale.y=.75;cyl(g,4.75,4.4,.3,W,0,3.65,0);for(let i=0;i<9;i++){const a=i*2.4,k=.35+i%3*.28,y=3.7+Math.cos(k)*3.6;sph(g,.5,W,Math.sin(a)*Math.sin(k)*4.75,y,Math.cos(a)*Math.sin(k)*4.75).scale.set(1,.5,1);}bdoor(g,d,W,1.7,2.5,3.05);[-1,1].forEach(s=>{const b=new THREE.Group();b.rotation.y=s*.85;g.add(b);bwin(b,0,2.2,3.1,1.1,1.2,Y);});bwin(g,0,2.2,-3.15,1.2,1.2,Y,true);}
 [-3.4,-2.2,2.2,3.4].forEach((x,i)=>{rbox(g,1,.7,.7,'#3fae4a',x,.35,3.9,.12);sph(g,.16,PAL[(h.r+i)%5],x,.8,4);});return g;}
function drawHood(){const seen=new Set();homesMap.forEach(o=>{const p=lotPos(o.l),ht=heartsOf(o.id),champ=champion()===o.id,sk=[skinKey(o.h),o.n,ht,champ].join(),yk=[packL(o.h.yard,YK()),o.h.fs,o.h.fc,o.h.pet].join('~');seen.add(o.l);let e=hoodG.get(o.l);if(e&&e.k===sk){if(e.yk!==yk)drawYard(e,o,p,yk);return;}if(e){scene.remove(e.g);scene.remove(e.y);}const g=bgroup(p.x,p.z);g.add(houseShape(o.h));if(champ){const c=gloss('#ffd45e');cyl(g,.5,.6,.5,'#6b3fa0',-2,.25,4.5);cyl(g,.1,.25,.5,c,-2,.75,4.5);mesh(g,new THREE.CylinderGeometry(.55,.3,.8,14),c,-2,1.35,4.5);[-.6,.6].forEach(d=>mesh(g,new THREE.TorusGeometry(.22,.06,6,12),c,-2+d,1.4,4.5));}bake(g);if(!p.n)g.rotation.y=Math.PI;const s=sign(scene,(o.id===me0()?'⭐ ':'')+(champ?'🏆 ':'')+'הבית של '+o.n+(ht?' ❤️'+ht:''),0,0,0,o.id===me0()?'#c2417f':'#3a2458',6.4);if(s&&s.isObject3D){scene.remove(s);g.add(s);s.position.set(0,8.6,1);}if(e&&e.pet)scene.remove(e.pet);e={g,k:sk};hoodG.set(o.l,e);drawYard(e,o,p,yk);});
 hoodG.forEach((e,l)=>{if(!seen.has(l)){scene.remove(e.g);scene.remove(e.y);if(e.pet)scene.remove(e.pet);hoodG.delete(l);}});
 solids=solids.filter(s=>!s.h);spots=spots.filter(s=>!s.h);pads=pads.filter(s=>!s.h);pools=pools.filter(s=>!s.h);homesMap.forEach(o=>{const p=lotPos(o.l),f=p.n?1:-1,b=[p.x-4.8,p.x+4.8,p.z-3.7,p.z+3.7];b.h=1;solids.push(b);const mine=o.id===me0();spots.push({x:p.x,z:p.z+f*4.9,r:2.4,h:1,go:true,label:mine?'🏠 להיכנס לבית שלי':o.h.open?'🔔 לדפוק אצל '+o.n:'🔒 '+o.n+': בלי אורחים כרגע',fn:()=>enterHome(o.id)});if(mine)spots.push({x:p.x,z:p.z+f*4.9,r:3.2,h:1,label:'🎨 לעצב מבחוץ',fn:outPanel});else{const gave=myHeart(o.id);spots.push({x:p.x,z:p.z+f*4.9,r:3.2,h:1,label:gave?'❤️ נתת לב':'🤍 לתת לב לבית',fn:()=>giveHeart(o)});}yardSpots(o,p,mine);});curKey=null;
 const m=homesMap.get(me0());if(hoodArrow){hoodArrow.visible=!!m;if(m){const p=lotPos(m.l);hoodArrow.position.set(p.x,11,p.z);}if(m&&hoodGo)toMyLot();}}
let hoodArrow=null,hoodGo=false;const skinKey=h=>[h.w,h.r,h.d,h.s,h.iw,h.fl].join('.');
function toMyLot(){const m=homesMap.get(me0());if(!m)return;const p=lotPos(m.l),f=p.n?1:-1;me.position.set(p.x,0,p.z+f*6.4);me.rotation.y=p.n?Math.PI:0;yaw=p.n?0:Math.PI;if(hoodGo==='yard')me.position.x=p.x+YO;hoodGo=false;camSnap=true;}
P.hood=()=>{sky();scene.fog=new THREE.Fog(col('#d9788a'),70,190);hoodG=new Map();bounds=[-138,138,-19,67];const g=bgroup(0,0),W='#ffffff';
 box(scene,360,.3,170,tex('grass','#7cc653',72,34),0,-.16,24);
 [0,48].forEach(z=>{box(scene,278,.06,6,tex('road','#4a4a55',56,1.5),0,.03,z);[-4.2,4.2].forEach(d=>box(scene,278,.12,2,tex('tile','#eadfd2',84,1),0,.05,z+d));for(let x=-132;x<138;x+=6)box(g,2.4,.03,.22,W,x,.08,z);});
 box(scene,6,.06,42,tex('road','#4a4a55',1.5,10),-131,.025,24);
 for(let i=0;i<LOTS;i++){const p=lotPos(i),f=p.n?1:-1;box(g,2.2,.08,2.4,'#f0dcc0',p.x,.05,p.z+f*5);box(g,.14,1.1,.14,'#8a5a33',p.x+2.2,.55,p.z+f*5.6);rbox(g,.5,.45,.7,PAL[i%6],p.x+2.2,1.25,p.z+f*5.6,.06);}
 const cz=24;cyl(g,7,7,.1,tex('tile','#f2e2d4',7,7),0,.05,cz);[[-4,0],[4,0]].forEach(([x])=>{box(g,2,.12,.7,'#a8703c',x,.5,cz-3);box(g,2,.5,.1,'#a8703c',x,.95,cz-2.66);[-.8,.8].forEach(d=>box(g,.12,.5,.6,'#3a3a46',x+d,.25,cz-3));spot(x,cz-3,1.2,'🪑 לשבת',()=>sit(x,cz-3));});
 const sl=box(g,1.5,.18,5,'#ffd45e',12,1.55,cz);sl.rotation.x=.62;box(g,1.7,.2,1.4,'#8a6bff',12,2.95,cz-2.6);[-.7,.7].forEach(d=>{post(g,.1,3,'#ff5fae',12+d,1.5,cz-3.1);post(g,.1,3,'#ff5fae',12+d,1.5,cz-2.1);});for(let i=0;i<6;i++)box(g,1.3,.1,.14,'#ff5fae',12,.4+i*.45,cz-3.3);solids.push([11.1,12.9,cz-3.5,cz+2.2]);
 const sand=cyl(g,3,3,.16,'#f0d898',20,.08,cz);cone(g,.7,1,'#e0c070',20.6,.6,cz-.5);ball(g,.5,'#ff5fae',19,.55,cz+.8);
 [-118,-100,-82,-64,-46,-28,34,52,70,88,106,124].forEach((x,i)=>blockTree(x,cz+(i%2?4:-4),1+(i%3)*.15));[-127,-83,-39,5,49,93,132].forEach(x=>[-5.6,53.6].forEach(z=>{post(g,.1,4,'#2c2c38',x,2,z);sph(g,.26,gl('#ffe2a0'),x,4.1,z);}));
 [-1,1].forEach(s=>{rbox(g,1,6,1,'#ff5fae',-135,3,s*4,.1);rbox(g,1.3,.5,1.3,'#ffd45e',-135,6.1,s*4,.1);solids.push([-135.7,-134.3,s*4-.7,s*4+.7]);});rbox(g,1,1,9,'#8a6bff',-135,6.8,0,.1);bake(g);sign(scene,'השכונה',-135,8.3,0,'#c2417f',6);
 box(scene,1.2,.06,2.4,'#ffd45e',-136.5,.1,0);const out=()=>goto('city','hood');spot(-136.5,0,2,'חזרה לעיר',out,true);autos.push({x:-136.5,z:0,f:out});
 hoodArrow=new THREE.Group();scene.add(hoodArrow);const a=mesh(hoodArrow,new THREE.ConeGeometry(.9,1.8,4),gl('#ffc21a'),0,0,0);a.rotation.x=Math.PI;hoodArrow.visible=false;anims.push(t=>{hoodG.forEach(e=>{const q=e.g.position,near=Math.abs(q.x-me.position.x)<(lite?60:95);e.g.visible=near&&!(cam.position.y<9.5&&Math.abs(cam.position.x-q.x)<6.6&&Math.abs(cam.position.z-q.z)<6.2);e.y.visible=near;if(e.pet){e.pet.visible=near;const u=t*.35+q.x,x=q.x+YO+Math.sin(u)*3.4,z=q.z+Math.sin(u*1.7)*2.6;e.pet.rotation.y=Math.atan2(x-e.pet.position.x,z-e.pet.position.z);e.pet.position.set(x,Math.abs(Math.sin(t*6+q.x))*.14,z);}});if(hoodArrow)a.position.y=Math.sin(t*3)*.4;});
 if(!homesMap.size&&(!Net||!Net.user))homesMap.set('me',{id:'me',l:0,n:'שלי',key:'',h:myHome()});drawHood();watchHood();};
function hoodSpawn(from){if(from==='home'&&homeAt&&homesMap.get(homeAt)){const p=lotPos(homesMap.get(homeAt).l),f=p.n?1:-1;me.position.set(p.x,0,p.z+f*7.2);yaw=p.n?0:Math.PI;}else{me.position.set(-128,0,0);yaw=-Math.PI/2;}homeAt=null;camSnap=true;}
/* inside */
function walkIn(id){const o=homesMap.get(id);homeAt=id;goto('home','hood');toast(id===me0()?'ברוכים הבאים הביתה! 🏠':'ביקור אצל '+o.n+' 👋');if(id!==me0())count('visit');}
function enterHome(id){if(id===me0()){walkIn(id);return;}knock(id);}
function goHome(){if(MINI[place])stat('');homeAt=me0();watchHood();goto('home','hood');}
const homeNow=()=>mineHere()||!homesMap.get(homeAt)?myHome():homesMap.get(homeAt).h;
P.home=()=>{if(!homeAt)homeAt=me0();held=null;const h=homeNow(),c=PAL[h.iw],f=FLOORS[h.fl];scene.background=col('#bfe6ff');bounds=[-11.2,11.2,-7.8,8.6];
 box(scene,24,.2,18,tex(f[1],f[2],6,5),0,-.1,0);wall(24,4.4,.3,c,0,2.2,-8.6,0,-1);wall(.3,4.4,17.2,c,-12,2.2,0,-1,0);wall(.3,4.4,17.2,c,12,2.2,0,1,0);wall(24,4.4,.3,c,0,2.2,9,0,1);
 [-7,0,7].forEach(x=>{box(scene,3.2,2,.1,'#ffffff',x,2.5,-8.42);mesh(scene,new THREE.PlaneGeometry(2.9,1.7),gl('#a8e0fa'),x,2.5,-8.36);box(scene,.1,1.7,.08,'#ffffff',x,2.5,-8.33);});box(scene,23.6,.25,.12,'#ffffff',0,.12,-8.4);[-6,6].forEach(x=>lamp(x,3.6,0,'#ffe0b0',.45,13));
 const o=homesMap.get(homeAt);sign(scene,mineHere()?'הבית שלי':'הבית של '+(o?o.n:''),0,5.2,-8.4,'#c2417f',5);
 homeG=new THREE.Group();scene.add(homeG);drawItems(h,o?o.key:'');
 box(scene,2.4,.06,1.2,'#ffd45e',0,.03,8);const out=()=>goto('hood','home');spot(0,8,1.8,'🚪 לצאת לשכונה',out,true);
 if(mineHere()){spot(0,0,99,'🛋️ להוסיף רהיט',addPanel);spot(0,0,99,'🎨 צבעים ורצפה',inPanel);spot(0,0,99,partyOf(me0())?'⏹ לסיים את המסיבה':'🎉 לעשות מסיבה',partyToggle);}fx=null;};
function drawItems(h,key){while(homeG.children.length)homeG.remove(homeG.children[0]);homeG.userData={key,sk:skinKey(h)};h.items.forEach((f,i)=>{if(held&&held.at==='home'&&held.i===i)return;const m=furnMesh(f[0]);bake(m);m.position.set(f[1],0,f[2]);m.rotation.y=f[3]*Math.PI/2;homeG.add(m);});curKey=null;}
const inYard=()=>{if(place!=='hood')return false;const m=homesMap.get(me0());if(!m)return false;const p=lotPos(m.l);return Math.abs(me.position.x-p.x-YO)<YX+1.6&&Math.abs(me.position.z-p.z)<YZ+1.8;};
const edit=()=>{if(place==='home')return {L:myHome().items,x:0,z:0,X:HX,Z:HZ,cat:FURN,inv:S.inv,mesh:furnMesh,max:50,redraw:()=>drawItems(S.home,'')};const p=lotPos(homesMap.get(me0()).l);S.yinv=S.yinv||{};return {L:myHome().yard,x:p.x+YO,z:p.z,X:YX,Z:YZ,cat:YARD,inv:S.yinv,mesh:yardMesh,max:25,redraw:()=>{const m=homesMap.get(me0());m.h=JSON.parse(JSON.stringify(myHome()));m.h.pet=null;drawHood();}};};
function nearItem(E){let b=-1,bd=2.6;E.L.forEach((f,i)=>{const d=Math.hypot(E.x+f[1]-me.position.x,E.z+f[2]-me.position.z);if(d<bd){bd=d;b=i;}});return b;}
function hold(i){const E=edit(),f=E.L[i];held={i,m:E.mesh(f[0]),E,at:place};bake(held.m);scene.add(held.m);held.m.rotation.y=f[3]*Math.PI/2;E.redraw();toast('הולכים למקום הרצוי ולוחצים "להניח"');}
function holdTick(){if(!held)return;if(place!==held.at){held=null;return;}const E=held.E,a=me.rotation.y,x=Math.max(-E.X,Math.min(E.X,me.position.x-E.x+Math.sin(a)*2)),z=Math.max(-E.Z,Math.min(E.Z,me.position.z-E.z+Math.cos(a)*2));held.m.position.set(E.x+x,.15,E.z+z);}
function drop(){const E=held.E,f=E.L[held.i];f[1]=Math.round((held.m.position.x-E.x)*10)/10;f[2]=Math.round((held.m.position.z-E.z)*10)/10;scene.remove(held.m);held=null;E.redraw();saveHome();beep(600);}
function homeActs(list){const yard=inYard();if(held){const E=held.E,f=E.L[held.i];list.length=0;list.push(['✅ להניח כאן',drop],['🔄 לסובב',()=>{f[3]=(f[3]+1)%4;held.m.rotation.y=f[3]*Math.PI/2;}],['📦 למחסן',()=>{scene.remove(held.m);E.L.splice(held.i,1);E.inv[f[0]]=(E.inv[f[0]]||0)+1;held=null;E.redraw();saveHome();toast(E.cat[f[0]][0]+' במחסן');}]);return;}if(!mineHere()&&!yard)return;if(yard)list.unshift(['🌳 להוסיף לחצר',addPanel],['🎨 גדר וחצר',yardPanel]);const E=edit(),i=nearItem(E);if(i>=0)list.unshift(['✋ להזיז: '+E.cat[E.L[i][0]][0],()=>{const k=nearItem(edit());if(k>=0)hold(k);}]);}
function addPanel(){const E=edit(),h=E.L,y=place==='hood',full=()=>{if(h.length<E.max)return false;toast('אין יותר מקום! שימו משהו במחסן');return true;},p=panel(y?'🌳 דברים לחצר':'🛋️ רהיטים לבית');el('p','יש '+h.length+' מתוך '+E.max+'. יש לך '+moneyTxt(S.money)+'.',p);const put=k=>{h.push([k,0,0,0]);close();hold(h.length-1);saveHome();};
 const have=Object.keys(E.inv).filter(k=>E.inv[k]>0&&E.cat[k]);if(have.length){el('h3','📦 במחסן שלי',p);const r=el('div',null,p,'row');have.forEach(k=>btn(r,E.cat[k][0]+' ('+E.inv[k]+')',()=>{if(full())return;E.inv[k]--;put(k);},'go'));}
 el('h3','🛒 לקנות ולהניח',p);const r=el('div',null,p,'row');Object.entries(E.cat).forEach(([k,[n,c]])=>btn(r,n+', '+moneyTxt(c),()=>{if(!full()&&pay(c))put(k);}));}
function swatches(p,t,k,redo){el('h3',t,p);const r=el('div',null,p,'row');PAL.forEach((c,i)=>{const b=btn(r,'',()=>{myHome()[k]=i;saveHome();redo();},'sw'+(myHome()[k]===i?' on':''));b.style.background=c;b.setAttribute('aria-label',t+' '+(i+1));});}
function inPanel(){const again=()=>{const q=me.position.clone();goto('home');me.position.copy(q);inPanel();},p=panel('🎨 עיצוב הבית מבפנים');swatches(p,'צבע הקירות','iw',again);el('h3','רצפה',p);const r=el('div',null,p,'row');FLOORS.forEach(([n],i)=>btn(r,n,()=>{myHome().fl=i;saveHome();again();},myHome().fl===i?'on':''));openRow(p,inPanel);}
function openRow(p,redo){el('h3','מי יכול להיכנס?',p);const r=el('div',null,p,'row');[[1,'🔔 מבקשים ממני אישור'],[0,'🔒 בלי אורחים']].forEach(([v,n])=>btn(r,n,()=>{myHome().open=v;saveHome();redo();},!!myHome().open===!!v?'on':''));}
function outPanel(){const again=()=>{if(place==='hood')drawHood();outPanel();},p=panel('🎨 עיצוב הבית מבחוץ');el('h3','צורת הבית',p);const r=el('div',null,p,'row');SHAPES.forEach((n,i)=>btn(r,n,()=>{myHome().s=i;saveHome();again();},myHome().s===i?'on':''));swatches(p,'צבע הקירות','w',again);swatches(p,'צבע הגג','r',again);swatches(p,'צבע הדלת','d',again);openRow(p,again);}
function homePanel(){const p=panel('🏠 הבית שלי');const r=el('div',null,p,'row');btn(r,'🏠 להיכנס לבית שלי',goHome,'go');btn(r,'🏘️ לטייל בשכונה',()=>{hoodGo=true;goto('hood','city');});btn(r,'🎨 לעצב מבחוץ',()=>{hoodGo=true;if(place!=='hood')goto('hood','city');else toMyLot();outPanel();});btn(r,'🌳 לחצר שלי',()=>{hoodGo='yard';if(place!=='hood')goto('hood','city');else toMyLot();});btn(r,'⭐ הבית היפה',starPanel);btn(r,'🎁 לשלוח מתנה',giftPanel);regulars(p);}
const cityHood=P.city;P.city=()=>{cityHood();const z=70.4,X0=-100;[X0-2.7,X0+2.7].forEach(x=>{rbox(scene,.8,4.6,.8,'#ff5fae',x,2.3,z,.1);spire(scene,.8,1,'#ffd45e',x,4.6,z,8);solids.push([x-.6,x+.6,z-.6,z+.9]);});rbox(scene,6.4,.8,.7,'#8a6bff',X0,4.3,z,.1);sign(scene,'🏠 הבתים שלנו',X0,6.4,z,'#c2417f',6);box(scene,2.8,.1,1.2,'#e8b84a',X0,.14,69.5);const f=()=>goto('hood','city');spot(X0,69.5,1.9,'כניסה: השכונה',f,true);autos.push({x:X0,z:69.5,f});DOORS.hood=[X0,66.4];};
{const b=el('button','🏠 בית',$('hud'));b.id='bHome';$('hud').insertBefore(b,$('bMap'));b.onclick=()=>{if(!gateOpen())homePanel();};}
/* ---------- settings and player management ---------- */
let players=null,entered=false,watching=false,acct=null;
const isBoss=()=>!!(Net&&Net.isAdmin&&Net.isAdmin());
const setBase=skyMenu;skyMenu=()=>{setBase();const p=$('panel');p.querySelector('h2').textContent='⚙️ הגדרות';if(isBoss()){const n=(players||[]).filter(a=>!a.st&&a.uid!==Net.user.uid).length,d=document.createElement('div');d.className='row';btn(d,'👑 ניהול שחקנים'+(n?' ('+n+' ממתינים)':''),adminPanel,'go');p.insertBefore(d,p.children[1]);}if(Net&&Net.user){el('h3','החשבון שלי: '+Net.user.name,p);el('p','גרסת המשחק: '+(window.GAME_VERSION||''),p);btn(el('div',null,p,'row'),'להחליף משתמש',switchUser);}};
async function switchUser(){flush();cloudOn=false;await Net.signOut();location.reload();}
function bossBadge(){const n=isBoss()&&players?players.filter(a=>!a.st&&a.uid!==Net.user.uid).length:0;$('bSky').textContent='⚙️ הגדרות'+(n?' 🔴'+n:'');}
let adminOpen=false,sure='';
function adminPanel(){const p=panel('👑 ניהול שחקנים');p.dataset.admin='1';sure='';drawAdmin();}
function drawAdmin(){const p=$('panel');if(p.hidden||!p.querySelector('h2')||p.querySelector('h2').textContent!=='👑 ניהול שחקנים')return;const top=p.scrollTop;while(p.children.length>1)p.lastChild.remove();
 if(!players){el('p','אין גישה לרשימת השחקנים. צריך להדביק את הכללים החדשים ב־Firebase.',p);return;}
 const L=players.filter(a=>a.uid!==Net.user.uid).sort((a,b)=>a.name.localeCompare(b.name,'he')),act=async(a,v,msg)=>{try{await Net.setStatus(a.uid,v);toast(msg);}catch(e){console.warn(e);toast('הפעולה לא הצליחה. בדקו את החיבור ונסו שוב');}};
 const sec=(t,list,empty,f)=>{el('h3',t+' ('+list.length+')',p);if(!list.length)el('p',empty,p);list.forEach(a=>{const r=el('div',null,p,'row pl');el('b',a.name,r);f(a,r);});};
 const ban=(a,r)=>btn(r,sure===a.uid?'⚠️ לחסום? ללחוץ שוב':'🚫 לחסום',()=>{if(sure!==a.uid){sure=a.uid;drawAdmin();return;}sure='';act(a,'blocked',a.name+' בחסימה');});
 sec('⏳ ממתינים לאישור',L.filter(a=>!a.st),'אין שחקנים שממתינים.',(a,r)=>{btn(r,'✅ לאשר',()=>act(a,'ok',a.name+' באישור! אפשר לשחק'),'go');ban(a,r);});
 sec('🎮 שחקנים מאושרים',L.filter(a=>a.st==='ok'),'עוד לא אישרת אף אחד.',ban);
 sec('🚫 חסומים',L.filter(a=>a.st==='blocked'),'אין חסומים.',(a,r)=>btn(r,'↩️ לבטל חסימה',()=>act(a,'ok','החסימה של '+a.name+' בוטלה')));p.scrollTop=top;}
function watchBoss(){if(!isBoss()||players)return;const known=new Set();let first=true;Net.watchPlayers(L=>{players=L;const w=L.filter(a=>!a.st&&a.uid!==Net.user.uid),fresh=w.filter(a=>!known.has(a.uid));w.forEach(a=>known.add(a.uid));if(fresh.length&&!gateOpen())toast('👑 '+(fresh.length===1?fresh[0].name+' מחכה לאישור שלך':fresh.length+' שחקנים מחכים לאישור שלך'));first=false;bossBadge();drawAdmin();},e=>{console.warn('admin',e&&e.code);players=null;bossBadge();});}
const allowed=()=>isBoss()||acct==='ok';
// מחכים לתשובת השרת על מצב החשבון, וממשיכים להאזין: אישור פותח את המשחק וחסימה סוגרת אותו מיד
function checkAccount(){if(watching)return Promise.resolve();watching=true;return new Promise((ok,no)=>{const t=setTimeout(()=>{if(acct===undefined||!got){watching=false;stop&&stop();no(Object.assign(new Error('network'),{code:'network'}));}},15000);let got=false,stop=null;stop=Net.watchStatus(v=>{acct=v;if(!got){got=true;clearTimeout(t);ok();return;}if(entered&&!allowed()){entered=false;clearTimeout(saveT);saveT=0;clearTimeout(homeT);cloudOn=false;Net.leave();unwatchHood();dropGhosts();close();waitScreen();}else if(!entered){if(allowed())enter();else waitScreen();}});});}
function waitScreen(){if(acct==='blocked')view('אין כניסה למשחק','המנהל חסם את המשתמש '+Net.user.name+'. אם זו טעות, אפשר לבקש מהמנהל לבטל את החסימה.');else{view('כמעט שם, '+Net.user.name+'!','ההרשמה הצליחה. עכשיו מחכים שהמנהל יאשר אותך.');el('div','⏳',gbox,'wait');el('p','אפשר להשאיר את המסך פתוח, המשחק ייפתח לבד. אפשר גם לסגור ולחזור אחר כך.',gbox,'small');}btn(gbox,'להחליף משתמש',async()=>{await Net.signOut();location.reload();},'link');}
/* ---------- yards ---------- */
const YO=11,YX=4.6,YZ=3.9;
const YARD={tree:['עץ',2],flowers:['ערוגת פרחים',1],bench:['ספסל',2],pool:['בריכה',8],tramp:['טרמפולינה',6],slide:['מגלשה',5],fountain:['מזרקה',6],bbq:['מנגל',3],kennel:['מלונה',3],lights:['שרשרת אורות',3],parasol:['כיסא ושמשייה',3],veg:['ערוגת ירקות',2],gnome:['גמד גינה',2],ball:['כדורגל',1]};
const FENCES=['לבנה','עץ','שיחים','בלי גדר'];
function yardMesh(t){const g=new THREE.Group(),W='#ffffff';
 if(t==='tree')blockish(g,0,0,.9);
 if(t==='flowers'){rbox(g,2,.35,1.1,'#a8703c',0,.18,0);for(let i=0;i<8;i++){const x=-.75+(i%4)*.5,z=i<4?-.25:.25;post(g,.03,.5,'#2f9e4a',x,.5,z);sph(g,.17,PAL[i%5],x,.8,z);}}
 if(t==='bench'){box(g,2,.12,.7,'#a8703c',0,.5,0);box(g,2,.5,.1,'#a8703c',0,.95,-.32);[-.8,.8].forEach(d=>box(g,.12,.5,.6,'#3a3a46',d,.25,0));}
 if(t==='pool'){rbox(g,4.2,.3,3,W,0,.12,0,.1);box(g,3.6,.08,2.4,gl('#36c5e8'),0,.27,0);const r=mesh(g,new THREE.TorusGeometry(.42,.17,8,16),'#ff5fae',.8,.4,.3);r.rotation.x=Math.PI/2;[-.25,.25].forEach(d=>post(g,.05,1,'#d0d0d8',-1.9,.6,d));}
 if(t==='tramp'){const r=mesh(g,new THREE.TorusGeometry(1.25,.16,8,24),'#8a6bff',0,.55,0);r.rotation.x=Math.PI/2;cyl(g,1.2,1.2,.08,'#2a2a38',0,.55,0);cyl(g,.35,.35,.1,gl('#ffd45e'),0,.56,0);for(let i=0;i<6;i++)post(g,.06,.55,'#c8ccd8',Math.cos(i*1.05)*1.2,.27,Math.sin(i*1.05)*1.2);}
 if(t==='slide'){const s=box(g,1,.14,3.2,'#ffd45e',0,1.05,.5);s.rotation.x=.66;[-.5,.5].forEach(d=>{const q=box(g,.1,.35,3.2,'#ff9d3d',d,1.15,.5);q.rotation.x=.66;post(g,.07,2.1,'#ff5fae',d,1.05,-1.1);post(g,.07,2.1,'#ff5fae',d,1.05,-1.6);});box(g,1.1,.12,.7,'#8a6bff',0,2.05,-1.3);for(let i=0;i<4;i++)box(g,.9,.08,.1,'#ff5fae',0,.4+i*.42,-1.65);}
 if(t==='fountain'){mesh(g,new THREE.CylinderGeometry(1.1,1.25,.5,12),'#e8e0d8',0,.25,0);cyl(g,.95,.95,.06,gl('#4fd0f0'),0,.5,0);cyl(g,.15,.25,1,'#e8e0d8',0,.9,0);cyl(g,.55,.2,.2,'#e8e0d8',0,1.45,0);cyl(g,.48,.48,.05,gl('#bff0ff'),0,1.56,0);sph(g,.16,gloss('#ffd45e'),0,1.75,0);}
 if(t==='bbq'){rbox(g,1.5,.5,.9,'#3a3a46',0,1,0,.15);[-.55,.55].forEach(x=>[-.3,.3].forEach(z=>post(g,.05,.8,'#8a8a94',x,.4,z)));box(g,1.3,.05,.7,'#8a8a94',0,1.28,0);[[-.3,'#a8502a'],[.1,'#c96b2a'],[.45,'#a8502a']].forEach(([x,c])=>{const s=post(g,.09,.5,c,x,1.36,0);s.rotation.x=Math.PI/2;});}
 if(t==='kennel'){box(g,1.5,1.1,1.5,'#e85a5a',0,.55,0);const r=prism(g,1.9,.8,1.8,'#6f8fe8',0,1.1,0);cyl(g,.38,.38,.06,'#2a1640',0,.5,.76).rotation.x=Math.PI/2;box(g,.76,.5,.06,'#2a1640',0,.25,.76);const b=cyl(g,.3,.35,.16,'#ffd45e',1.1,.08,.6);}
 if(t==='lights'){[-1.9,1.9].forEach(x=>post(g,.07,2.9,'#8a5a33',x,1.45,0));for(let i=0;i<9;i++)sph(g,.14,gl(PAL[i%6]),-1.8+i*.45,2.75-Math.sin(i/8*Math.PI)*.6,0);}
 if(t==='parasol'){post(g,.06,2.6,W,0,1.3,0);spire(g,1.5,.6,'#ff5fae',0,2.5,0,8);rbox(g,.8,.25,1.9,'#5ee0c8',.9,.4,0,.08);const b=rbox(g,.8,.2,.8,'#5ee0c8',.9,.75,-1,.08);b.rotation.x=.8;}
 if(t==='veg'){box(g,2.4,.3,1.4,'#8a5a33',0,.15,0);box(g,2.2,.1,1.2,'#5a3a24',0,.3,0);for(let i=0;i<8;i++){const x=-.8+(i%4)*.53,z=i<4?-.3:.3;if(i%2){sph(g,.22,'#4cc45a',x,.48,z);}else{sph(g,.15,'#ff8a1a',x,.4,z);spire(g,.1,.35,'#3fae4a',x,.48,z,5);}}}
 if(t==='gnome'){spire(g,.42,1,'#3d8bff',0,0,0,12);sph(g,.28,'#ffd9bd',0,1,0);spire(g,.3,.75,'#e8413c',0,1.1,0,12);sph(g,.22,W,0,.82,.16);sph(g,.07,'#ffb0a0',0,1,.28);}
 if(t==='ball'){sph(g,.4,W,0,.4,0);[[0,.79,0],[.34,.5,.2],[-.3,.5,.25],[0,.3,.39],[.1,.5,-.38]].forEach(([x,y,z])=>sph(g,.11,'#1a1a22',x,y,z));}
 return g;}
function fence(g,s,c){if(s===3)return;const X=5.5,Z=4.8,seg=(x,z,w,d)=>{const n=Math.max(1,Math.round(Math.max(w,d)/1.1));if(s===2){rbox(g,w||.8,1,d||.8,c===6?'#3fae4a':PAL[c],x,.5,z,.15);return;}const k=s===1?'#a8703c':PAL[c];for(let i=0;i<=n;i++)box(g,s?.16:w?.5:.1,s?1:.95,s?.16:d?.5:.1,k,x-w/2+w*i/n,.5,z-d/2+d*i/n);[.35,.7].forEach(y=>box(g,w||.09,s?.2:.1,d||.09,k,x,y,z));};
 seg(0,-Z,X*2,0);seg(-X,0,0,Z*2);seg(X,0,0,Z*2);seg(-3.6,Z,3.8,0);seg(3.6,Z,3.8,0);}
function drawYard(e,o,p,yk){if(e.y)scene.remove(e.y);if(e.pet){scene.remove(e.pet);e.pet=null;}e.yk=yk;const g=e.y=bgroup(p.x+YO,p.z),f=new THREE.Group();fence(f,o.h.fs||0,o.h.fc||0);if(!p.n)f.rotation.y=Math.PI;g.add(f);box(g,10.8,.05,9.4,'#8fd868',0,.02,0).castShadow=false;const mine=o.id===me0();(o.h.yard||[]).forEach((q,i)=>{if(mine&&held&&held.at==='hood'&&held.i===i)return;const m=yardMesh(q[0]);m.position.set(q[1],0,q[2]);m.rotation.y=q[3]*Math.PI/2;g.add(m);});bake(g);if(o.h.pet&&!mine){e.pet=petMesh(o.h.pet);bake(e.pet);e.pet.position.set(p.x+YO,0,p.z);scene.add(e.pet);}}
function yardSpots(o,p){(o.h.yard||[]).forEach(([t,x,z,r])=>{const X=p.x+YO+x,Z=p.z+z;if(t==='tramp'){const q=[X,Z];q.h=1;pads.push(q);}if(t==='bench')spots.push({x:X,z:Z,r:1.3,h:1,label:'🪑 לשבת',fn:()=>sit(X,Z)});});}
function yardPanel(){const again=()=>{const m=homesMap.get(me0());if(m){m.h=JSON.parse(JSON.stringify(myHome()));drawHood();}yardPanel();},p=panel('🎨 גדר וחצר');el('h3','סוג הגדר',p);const r=el('div',null,p,'row');FENCES.forEach((n,i)=>btn(r,n,()=>{myHome().fs=i;saveHome();again();},myHome().fs===i?'on':''));swatches(p,'צבע הגדר','fc',again);el('p','חיית המחמד שבחרת מסתובבת בחצר, וכל מי שעובר רואה אותה.',p);}
/* ---------- messages that need an answer ---------- */
const askBox=el('div',null,app);askBox.id='knock';askBox.hidden=true;const askQ=[];
function ask(key,text,buttons,secs=60){if(askQ.some(a=>a.key===key))return;askQ.push({key,text,buttons,until:nowS()+secs});showAsk();beep(700);}
function unask(key){const i=askQ.findIndex(a=>a.key===key);if(i>=0){askQ.splice(i,1);showAsk();}}
function showAsk(){askBox.innerHTML='';askBox.hidden=!askQ.length;if(!askQ.length)return;const a=askQ[0];el('b',a.text,askBox);const r=el('div',null,askBox,'row');a.buttons.forEach(([t,f],i)=>btn(r,t,()=>{unask(a.key);f();},i?'':'go'));}
const fail=e=>{console.warn('net',e&&(e.code||e.message));toast('זה לא הצליח. בדקו את החיבור ונסו שוב');};
/* ---------- knocking: nobody enters a house without the owner's permission ---------- */
let knockOn=null,passOff=null,guests={};
function stopKnock(del){if(passOff)passOff();passOff=null;if(knockOn){const p='visits/'+knockOn.id+'/'+Net.user.uid;if(del&&knockOn.s!=='fr'){Net.put(p,null).catch(()=>{});Net.dropOnExit(p,false);}}knockOn=null;}
async function knock(id){const o=homesMap.get(id);if(!o)return;if(!Net||!Net.user){toast('צריך להיות מחוברים כדי לבקר');return;}if(partyOf(id)){stopKnock(true);walkIn(id);toast('🎉 יש עכשיו מסיבה אצל '+o.n+', אז הדלת פתוחה לכולם');return;}const path='visits/'+id+'/'+Net.user.uid;
 if(knockOn&&knockOn.id===id&&!knockOn.in&&knockOn.s!=='fr'){toast('כבר דפקת. מחכים לתשובה של '+o.n);return;}stopKnock(true);const k=knockOn={id,s:'',n:o.n};
 try{const v=await Net.read(path);if(knockOn!==k)return;if(v&&v.s==='fr')k.s='fr';else{if(!o.h.open){knockOn=null;toast('🔒 '+o.n+' לא מקבל אורחים כרגע');return;}Net.dropOnExit(path);await Net.put(path,{n:Net.user.name,s:'ask',t:Net.now()});if(knockOn!==k)return;toast('🔔 דפקת בדלת. מחכים לאישור של '+o.n);setTimeout(()=>{if(knockOn===k&&k.s==='ask'){stopKnock(true);toast('אין תשובה מ'+o.n+'. אולי הבית ריק עכשיו');}},60000);}}catch(e){if(knockOn===k)stopKnock(true);fail(e);return;}
 passOff=Net.watch(path,v=>{if(knockOn!==k)return;const s=v&&v.s;if(s===k.s&&s!=='fr')return;const was=k.s;k.s=s||'';if(s==='ok'||s==='fr'){if(s==='fr'&&was!=='fr')Net.dropOnExit(path,false);if(k.in||(place==='home'&&homeAt===id)){k.in=true;return;}if(MINI[place]){toast(o.n+' אישר כניסה, אבל יצאת למשחק');stopKnock(true);return;}k.in=true;walkIn(id);toast(was==='ask'?'✅ '+o.n+' אישר לך להיכנס!':'⭐ '+o.n+' אישר לך להיכנס תמיד');}else if(s==='no'){toast('🙂 '+o.n+': לא עכשיו, אולי אחר כך');stopKnock(true);}else if(!s&&(was==='ok'||was==='fr')){stopKnock(false);if(place==='home'&&homeAt===id){toast('הביקור הסתיים. להתראות! 👋');goto('hood','home');}}});}
function watchDoor(){Net.watch('visits/'+Net.user.uid,all=>{const G=all||{},me1=Net.user.uid;Object.entries(G).forEach(([id,v])=>{if(!v||v.s!=='ask'){unask('k'+id);return;}if(guests[id]&&guests[id].s==='ask'&&guests[id].t===v.t)return;if(Net.now()-v.t>90000)return;const n=cleanName(v.n),say=(s,m)=>()=>Net.put('visits/'+me1+'/'+id+'/s',s).then(()=>m&&toast(m)).catch(fail);ask('k'+id,'🔔 '+n+' דופק בדלת ורוצה להיכנס לבית שלך',[['✅ לאשר',say('ok',n+' נכנס לבקר')],['❌ לא עכשיו',say('no')],['⭐ לאשר תמיד',say('fr',n+' יכול להיכנס תמיד')]]);});Object.keys(guests).forEach(id=>{if(!G[id])unask('k'+id);});guests=G;});}
function regulars(p){const L=Object.entries(guests).filter(a=>a[1].s==='fr'||a[1].s==='ok');if(!L.length)return;el('h3','👥 מי יכול להיכנס לבית שלי',p);L.forEach(([id,v])=>{const r=el('div',null,p,'row pl');el('b',cleanName(v.n)+(v.s==='fr'?' · תמיד':' · בביקור'),r);btn(r,'לבטל',()=>Net.put('visits/'+Net.user.uid+'/'+id,null).then(homePanel).catch(fail));});}
/* ---------- parties ---------- */
let parties={},fx=null,partyCall=null;
const partyOf=id=>{const p=parties[id];return !!(p&&Net&&Net.now()-p.t<1740000);};
const partyHere=()=>place==='home'&&partyOf(homeAt);
function partyToggle(){const me1=me0(),path='party/'+me1;if(!Net||!Net.user){toast('מסיבה עושים עם חברים מחוברים');return;}if(partyOf(me1)){Net.put(path,null).catch(fail);return;}Net.dropOnExit(path);Net.put(path,{n:Net.user.name,t:Net.now()}).then(()=>{toast('🎉 המסיבה התחילה! כל החברים קיבלו הזמנה');count('party');}).catch(fail);}
function watchParties(){let first=true;Net.watch('party',all=>{const old=parties;parties=all||{};Object.entries(parties).forEach(([id,v])=>{if(id===Net.user.uid||!partyOf(id)||(old[id]&&old[id].t===v.t))return;const n=cleanName(v.n);ask('p'+id,'🎉 מסיבה בבית של '+n+'! כולם מוזמנים',[['לבוא למסיבה!',()=>{if(partyOf(id)&&homesMap.get(id)){stopKnock(true);walkIn(id);}else toast('המסיבה כבר נגמרה');}],['אולי אחר כך',()=>{}]],120);});
  Object.keys(old).forEach(id=>{if(parties[id])return;unask('p'+id);if(place==='home'&&homeAt===id&&id!==Net.user.uid&&!(knockOn&&knockOn.id===id&&(knockOn.s==='ok'||knockOn.s==='fr'))){toast('המסיבה נגמרה. היה כיף! 🎈');goto('hood','home');}});
  if(mineHere()){spots.forEach(s=>{if(s.fn===partyToggle)s.label=partyOf(me0())?'⏹ לסיים את המסיבה':'🎉 לעשות מסיבה';});curKey=null;}first=false;});}
const BEAT=[0,7,12,7,9,7,5,4,0,7,12,16,14,12,9,7];let beatN=-1;
function partyTick(){if(!partyHere()){if(fx){scene.remove(fx);fx=null;}return;}const t=nowS();if(!fx||fx.parent!==scene){fx=new THREE.Group();scene.add(fx);for(let i=0;i<12;i++){const m=mesh(fx,new THREE.PlaneGeometry(1.5,1.5),new THREE.MeshBasicMaterial({color:col(PAL[i%6]),transparent:true,opacity:.8}),-2.4+(i%4)*1.6,.09,-1+Math.floor(i/4)*1.6);m.rotation.x=-Math.PI/2;}for(let i=0;i<4;i++){const m=mesh(fx,new THREE.ConeGeometry(1.3,5,14,1,true),new THREE.MeshBasicMaterial({color:col(PAL[i]),transparent:true,opacity:.25,side:THREE.DoubleSide,depthWrite:false}),-7.5+i*5,2.6,-1);m.castShadow=false;}for(let i=0;i<8;i++){const x=i<4?-10.8:10.8,z=-6+(i%4)*3.6;sph(fx,.42,PAL[i%6],x,3.2+(i%2)*.5,z).scale.y=1.2;post(fx,.02,2.6,'#ffffff',x,1.5,z);}}
 const n=Math.floor(Net.now()/230);fx.children.forEach((m,i)=>{if(i<12)m.material.opacity=(i*5+n)%4?.25:.95;else if(i<16)m.rotation.z=Math.sin(t*1.8+i*1.5)*.5;});if(n!==beatN){beatN=n;if(S.bgm!==false&&!document.hidden&&!gateOpen()){tone(262*Math.pow(2,BEAT[n%16]/12),.2);if(n%4===0)tone(65,.18);}}}
/* ---------- hearts: the prettiest house of the week ---------- */
let hearts={},lastHearts={};const weekNo=()=>Math.floor((Net.now()/86400000-3)/7);
const nHearts=(H,id)=>Object.keys(H[id]||{}).length,heartsOf=id=>nHearts(hearts,id),myHeart=id=>!!(Net&&Net.user&&hearts[id]&&hearts[id][Net.user.uid]);
const champion=()=>{const L=Object.keys(lastHearts).filter(id=>homesMap.has(id)).sort((a,b)=>nHearts(lastHearts,b)-nHearts(lastHearts,a)||(a<b?-1:1));return L[0]||null;};
function watchHearts(){const w=weekNo();Net.watch('hearts/'+w,v=>{const mine=Net.user.uid,b=nHearts(hearts,mine);hearts=v||{};if(heartsSeen&&nHearts(hearts,mine)>b)toast('❤️ מישהו נתן לב לבית שלך!');heartsSeen=true;if(place==='hood')drawHood();});Net.read('hearts/'+(w-1)).then(v=>{lastHearts=v||{};if(place==='hood')drawHood();setTimeout(()=>{if(champion()===me0()&&S.champ!==w){S.champ=w;S.money+=15;save();hud();toast('🏆 הבית שלך הוא הבית היפה של השבוע! קיבלת 15 מונים וגביע');}},2500);}).catch(()=>{});}
let heartsSeen=false;
function giveHeart(o){if(!Net||!Net.user)return;const on=!myHeart(o.id);Net.put('hearts/'+weekNo()+'/'+o.id+'/'+Net.user.uid,on?true:null).then(()=>{if(on){showEmote(2);beep(900);}toast(on?'❤️ נתת לב לבית של '+o.n:'הלב הוסר');}).catch(fail);}
function starPanel(){const p=panel('⭐ הבית היפה של השבוע');el('p','נותנים לב לבתים יפים בשכונה. בכל יום ראשון מי שקיבל הכי הרבה לבבות זוכה בגביע ליד הדלת ו־15 מונים.',p);const c=champion();if(c)el('h3','🏆 הזוכה של השבוע שעבר: '+homesMap.get(c).n,p);el('h3','השבוע',p);const L=[...homesMap.values()].filter(o=>heartsOf(o.id)).sort((a,b)=>heartsOf(b.id)-heartsOf(a.id)).slice(0,5);if(!L.length)el('p','עוד אין לבבות השבוע. מטיילים בשכונה ונותנים לב ליד הבית!',p);L.forEach((o,i)=>el('p',['🥇','🥈','🥉','4.','5.'][i]+' '+o.n+' · ❤️ '+heartsOf(o.id),p));btn(el('div',null,p,'row'),'🏘️ לטייל בשכונה',()=>goto('hood','city'),'go');}
/* ---------- gifts ---------- */
const giftName=(k,a)=>k==='coins'?moneyTxt(a):(FURN[k]||YARD[k]||['מתנה'])[0];
function giftPanel(){const p=panel('🎁 למי לשלוח מתנה?');const L=[...homesMap.values()].filter(o=>o.id!==me0());if(!L.length){el('p','עוד אין שכנים בשכונה.',p);return;}const r=el('div',null,p,'row');L.sort((a,b)=>a.n.localeCompare(b.n,'he')).forEach(o=>btn(r,o.n,()=>giftTo(o)));}
function giftTo(o){const p=panel('🎁 מתנה ל'+o.n);el('p','יש לך '+moneyTxt(S.money)+'.',p);const d=dayStr(new Date());if(!S.gave||S.gave.d!==d)S.gave={d,n:0};
 const send=async(k,a,cost)=>{if(k==='coins'&&S.gave.n+a>20){toast('אפשר לשלוח עד 20 מונים ביום');return;}if(!pay(cost))return;close();for(let i=0;i<5;i++){try{await Net.put('gifts/'+o.id+'/'+Net.user.uid+'/'+i,{n:Net.user.name,k,a});if(k==='coins')S.gave.n+=a;count('gift');toast('🎁 שלחת ל'+o.n+': '+giftName(k,a));return;}catch(e){if(e.code==='network'){toast('אין חיבור ברור לשרת. אולי המתנה נשלחה, כדאי לבדוק עם '+o.n);return;}}}S.money+=cost;save();hud();toast(o.n+' עוד לא פתח את המתנות הקודמות שלך. המונים חזרו אליך');};
 el('h3','🪙 מונים',p);let r=el('div',null,p,'row');[1,5,10].forEach(a=>btn(r,moneyTxt(a),()=>send('coins',a,a)));[['🛋️ לבית',FURN],['🌳 לחצר',YARD]].forEach(([t,C])=>{el('h3',t,p);r=el('div',null,p,'row');Object.entries(C).forEach(([k,[n,c]])=>btn(r,n+', '+moneyTxt(c),()=>send(k,1,c)));});}
function watchGifts(){Net.watch('gifts/'+Net.user.uid,all=>{Object.entries(all||{}).forEach(([from,L])=>Object.entries(L||{}).forEach(([i,v])=>{if(!v)return;const k=String(v.k),a=k==='coins'?Math.max(1,Math.min(20,v.a|0)):1,n=cleanName(v.n),path='gifts/'+Net.user.uid+'/'+from+'/'+i,known=k==='coins'||FURN[k]||YARD[k];ask('g'+from+i,'🎁 '+n+' שלח לך מתנה!',[['לפתוח!',async()=>{try{await Net.put(path,null);}catch(e){fail(e);return;}if(!known)return;if(k==='coins')S.money+=a;else if(FURN[k])S.inv[k]=(S.inv[k]||0)+1;else{S.yinv=S.yinv||{};S.yinv[k]=(S.yinv[k]||0)+1;}save();hud();beep(1040);toast('🎉 קיבלת '+giftName(k,a)+(k==='coins'?'!':'! זה מחכה במחסן '+(FURN[k]?'של הבית':'של החצר')));}]],86400);}));});}
/* ---------- races where everybody starts together ---------- */
Object.assign(NAMES,{arena:'מסלול מכשולים ביחד',rally:'מרוץ מכוניות ביחד'});
let races={},RC=null;const RLEN=75;
const raceNow=()=>Net&&Net.user?Net.now():Date.now();
function callRace(){const k=place;if(!Net||!Net.user){toast('מרוץ עושים עם חברים מחוברים');return;}const r=races[k];if(r&&raceNow()<r.t+RLEN*1000){toast('המרוץ הקודם עוד לא נגמר. עוד רגע!');return;}Net.put('race/'+k,{n:Net.user.name,t:Net.now()+20000}).catch(fail);}
function racePanel(){const p=panel('🏁 מרוץ ביחד');el('p','כולם מתחילים באותו רגע! לוחצים "להתחיל מרוץ", וכל החברים במשחק מקבלים הזמנה.',p);const r=el('div',null,p,'row');btn(r,'🏃 מסלול מכשולים',()=>goto('arena','city'),'go');btn(r,'🏎️ מרוץ מכוניות',()=>goto('rally','city'),'go');}
function watchRaces(){Net.watch('race',all=>{const old=races;races=all||{};['arena','rally'].forEach(k=>{const r=races[k];if(!r||(old[k]&&old[k].t===r.t))return;if(r.t<=Net.now())return;if(place===k){lineUp();toast('🏁 מתחילים בעוד 20 שניות!');beep(700);}else ask('r'+k,'🏁 '+cleanName(r.n)+' מתחיל '+NAMES[k],[['להצטרף!',()=>{if(Net.now()<r.t+4000)goto(k,'city');else toast('המרוץ כבר התחיל');}],['לא עכשיו',()=>{}]],18);});});}
const slot=()=>{const h=parseInt(hid(me0()),36)%7;return -4.5+h*1.5;};
function lineUp(){if(!RC)return;RC.done=false;RC.next=1;RC.laps=0;RC.ready=RC.r?RC.r.t:0;me.position.set(RC.k==='arena'?slot():slot()*.9,0,RC.k==='arena'?3:23+slot()*.5);if(RC.k==='arena'){yaw=0;me.rotation.y=Math.PI;}else{yaw=-Math.PI/2;me.rotation.y=Math.PI/2;me.position.x=-1;}camSnap=true;}
function raceTick(){if(place!=='arena'&&place!=='rally'){RC=null;return;}if(!RC)return;const k=place,now=raceNow(),r=races[k],p=me.position;RC.r=r;const live=r&&now<r.t+RLEN*1000,left=live?(r.t-now)/1000:0;
 const open=!live||left<=0;if(RC.gate)RC.gate.visible=!open;solids.forEach(s=>{if(s.gate)s[0]=open?999:-20;});
 if(live&&RC.ready!==r.t&&left>-4){RC.r=r;lineUp();}
 if(live&&left>0){if(k==='rally'){p.x=-1;p.z=23+slot()*.5;}const n=Math.ceil(left);if(n!==RC.beep){RC.beep=n;if(n<=3)beep(520);}stat('🏁 מתחילים בעוד '+n);RC.lz=p.z;return;}
 if(live&&RC.beep){RC.beep=0;beep(1040);toast('🚀 צאו לדרך!');}
 const T=now/1000;if(k==='arena'){RC.balls.forEach((b,i)=>{b.position.x=Math.sin(T*(1.5+i*.25)+i*2)*5.6;b.rotation.z=-b.position.x;if(Math.hypot(b.position.x-p.x,b.position.z-p.z)<1.75&&p.y<1.5){p.z+=5;if(hop===null)hop=5;beep(250);toast('בום! 😅');}});RC.doors.forEach((d,i)=>{const c=Math.sin(T*1.3+i*2)*4;d.g.position.x=c;if(Math.abs(p.z-d.z)<.7&&Math.abs(p.x-c)>1.5)p.z=RC.lz>=d.z?d.z+.75:d.z-.75;});RC.bars.forEach(z=>{if(Math.abs(p.z-z)<.45&&p.y<.65)p.z=RC.lz>=z?z+.5:z-.5;});if(p.z<-74&&p.z>-82&&p.y<.3)p.z=RC.lz+(p.z-RC.lz)*.45;RC.lz=p.z;if(p.z<-112&&!RC.done)finish(r,live,T);}
 else{const g=RC.marks[RC.next];if(RC.lit!==RC.next){RC.lit=RC.next;RC.marks.forEach((o,i)=>o.m.material=toon(i===RC.next?'#ffd45e':'#ffffff'));}if(!RC.done&&Math.hypot(p.x-g.x,p.z-g.z)<6.5){RC.next=(RC.next+1)%8;beep(700);if(RC.next===1&&++RC.laps>=2)finish(r,live,T);}}
 if(!live){stat('לוחצים "להתחיל מרוץ" כדי להזמין את כולם');return;}const L=Object.values(r.r||{}).filter(v=>v&&typeof v.s==='number').sort((a,b)=>a.s-b.s);const mine=RC.ready===r.t;stat((RC.done||!mine?'':'⏱ '+(-left).toFixed(0)+(k==='rally'?' · הקפה '+(RC.laps+1)+'/2':''))+L.slice(0,4).map((v,i)=>' '+['🥇','🥈','🥉','4.'][i]+' '+cleanName(v.n)+' '+v.s.toFixed(1)).join(' ')||'המרוץ בעיצומו, עוד מעט יתחיל חדש');}
function finish(r,live){RC.done=true;if(!live||RC.ready!==r.t){toast('🏁 הגעת לסוף! עכשיו להתחיל מרוץ עם חברים');return;}const s=Math.round((raceNow()-r.t)/100)/10,rank=Object.keys(r.r||{}).length+1;if(s<5||s>RLEN)return;Net.put('race/'+place+'/r/'+Net.user.uid,{n:Net.user.name,s}).catch(fail);const m=earn('race',[3,2,1][rank-1]||1,15);count('race');showEmote(4);beep(1040);toast((rank===1?'🥇 מקום ראשון!':'🏁 סיימת במקום '+rank+'!')+' '+secTxt(s)+(m?' · +'+moneyTxt(m):''));}
const leave=(x,z)=>{box(scene,2.6,.08,1.3,'#ffd45e',x,.06,z);const f=()=>goto('city');spot(x,z,1.9,'חזרה לעיר',f,true);autos.push({x,z,f});};
P.arena=()=>{scene.background=col('#a9e4ff');scene.fog=new THREE.Fog(col('#a9e4ff'),50,120);const g=bgroup(0,0),W='#ffffff';bounds=[-7,7,-119,13];box(scene,70,.3,170,tex('grass','#7cc653',16,38),0,-.3,-52);box(g,15,.24,134,'#ffe9c8',0,-.12,-53);[-7.6,7.6].forEach(x=>{for(let i=0;i<34;i++)box(g,.5,.8,3.8,PAL[i%6],x,.4,12-i*4);});
 const wall2=(z,a,c)=>a.forEach(([x1,x2])=>{rbox(g,x2-x1,2.2,.8,c,(x1+x2)/2,1.1,z,.1);solids.push([x1-.3,x2+.3,z-.8,z+.8]);});wall2(-10,[[-7,1],[4.4,7]],'#ff8fc0');wall2(-18,[[-7,-4.4],[-1,7]],'#7fd8ff');wall2(-26,[[-7,-1.6],[1.8,7]],'#ffd45e');wall2(-90,[[-7,3],[6.2,7]],'#c8a8ff');wall2(-97,[[-7,-6.2],[-3,7]],'#8fe0a0');
 const bars=[-34,-40,-46];bars.forEach((z,i)=>{box(g,14,.16,.16,i%2?W:'#e8413c',0,.62,z);[-6.8,0,6.8].forEach(x=>box(g,.16,.7,.16,W,x,.35,z));});
 box(g,14.4,.04,8,'#8a5a3a',0,.02,-78);for(let i=0;i<14;i++)cyl(g,.5+i%3*.2,.5,.03,'#6a4028',-6+(i*2.9%12),.05,-75+-(i*1.7%6.5));sign(scene,'בוץ! לאט...',0,3.4,-74,'#8a5a3a',4);sign(scene,'לקפוץ!',0,3.4,-34,'#c2417f',4);
 const balls=[-54,-61,-68].map((z,i)=>{const b=new THREE.Group();scene.add(b);b.position.set(0,1.1,z);sph(b,1.1,PAL[i],0,0,0);mesh(b,new THREE.TorusGeometry(1.06,.12,6,20),W,0,0,0);return b;});
 const doors=[-104].map(z=>{const d=new THREE.Group();scene.add(d);d.position.z=z;[-8.9,8.9].forEach(x=>rbox(d,14,2.4,.6,'#ff6b9a',x,1.2,0,.1));return {g:d,z};});
 for(let i=0;i<14;i++)for(let j=0;j<2;j++){box(g,1,.03,1,(i+j)%2?'#1a1a22':W,-6.5+i,.02,-112-j);box(g,1,.03,1,(i+j)%2?'#1a1a22':W,-6.5+i,.02,-.2-j);}[[0,'זינוק','#2f9e4a'],[-113,'סוף!','#c2417f']].forEach(([z,t,c])=>{[-7,7].forEach(x=>post(g,.25,5,c,x,2.5,z));box(g,14.4,1,.4,c,0,5,z);sign(scene,t,0,6.6,z,c,6);});
 bake(g);const gate=box(scene,14,1,.25,'#ff3030',0,.9,.9);gate.visible=false;const s=[999,20,.6,1.2];s.gate=1;solids.push(s);leave(-5,11);spot(0,0,999,'🏁 להתחיל מרוץ',callRace);spot(0,-116,5,'↩️ לקו הזינוק',()=>{RC.done=false;lineUp();RC.ready=0;});RC={k:'arena',gate,balls,doors,bars,lz:3,ready:0,next:1,laps:0,done:false};};
P.rally=()=>{scene.background=col('#a9e4ff');box(scene,110,.3,90,tex('grass','#5a9a48',26,22),0,-.15,0);bounds=[-42,42,-32,32];const road=mesh(scene,new THREE.RingGeometry(18,28,64),tex('road','#3a3a42',8,8),0,.04,0);road.rotation.x=-Math.PI/2;road.scale.x=1.4;const g=bgroup(0,0);cyl(g,9,9,.5,gl('#4fd0f0'),0,.1,0);[[-14,0],[14,0],[0,-12],[0,12]].forEach(([x,z])=>blockish(g,x,z,1.3));[-38,38].forEach(x=>[-28,28].forEach(z=>blockish(g,x,z,1.5)));for(let i=0;i<10;i++)for(let j=0;j<2;j++)box(g,.9,.03,1,(i+j)%2?'#1a1a22':'#ffffff',1+j*.9,.09,18.5+i);bake(g);
 const marks=[...Array(8)].map((_,i)=>{const a=i*Math.PI/4,x=Math.sin(a)*32,z=Math.cos(a)*23,m=mesh(scene,new THREE.TorusGeometry(3.2,.3,8,24,Math.PI),'#ffffff',x,0,z);m.rotation.y=a+Math.PI/2;return {x,z,m};});if(!S.car){S.car='red';save();}driving=true;leave(0,0);spot(0,0,999,'🏁 להתחיל מרוץ',callRace);RC={k:'rally',marks,lz:0,ready:0,next:1,laps:0,done:false};};
/* ---------- everything that listens to friends ---------- */
let socialOn=false;
function socialStart(){if(socialOn||!Net||!Net.watch)return;socialOn=true;watchDoor();watchParties();watchHearts();watchGifts();watchRaces();}
function socialTick(){if(askQ.length&&nowS()>askQ[0].until){askQ.shift();showAsk();}askBox.style.visibility=gateOpen()?'hidden':'';partyTick();raceTick();if(knockOn&&knockOn.in&&(place!=='home'||homeAt!==knockOn.id))stopKnock(true);if(Net&&Net.user&&parties[me0()]&&!mineHere()&&!partyLeft){partyLeft=true;Net.put('party/'+me0(),null).catch(()=>{}).then(()=>partyLeft=false);}}
let partyLeft=false;
{const r=$('emoRow');[['🏁 מרוץ ביחד',racePanel],['🎁 מתנה',giftPanel]].forEach(([t,f])=>{const b=btn(r,t,()=>{r.hidden=true;f();});b.className='wide';});}
/* ---------- the big city: river, streets and twelve districts south of the old street ---------- */
const BX=75,BZ=80,BTOP=62,EDGE=176,SOUTH=474;
const DIST=[['colors','שכונת הצבעים','🏘️','#ffd0e4'],['park','הפארק הגדול','🦆','#8fd868'],['down','מגדלי העיר','🏙️','#d4dae6'],['market','כיכר השוק','🎈','#ffe2b0'],
 ['stadium','האצטדיון','⚽','#a8e08a'],['oldtown','העיר העתיקה','🕰️','#ead8b4'],['jump','פארק הקפיצות','🤸','#d8c4ff'],['zoo','גן החיות','🦒','#c4dc90'],
 ['forest','היער הקסום','🍄','#6fbf6a'],['lagoon','הלגונה','🏖️','#f6e0a4'],['candy','עיר הממתקים','🍭','#ffc8e6'],['dino','פארק הדינוזאורים','🦕','#b4cc80'],
 ['flip','השכונה ההפוכה','🙃','#e0ccff'],['giants','ארץ הענקים','🦶','#ffe6b8'],['aliens','תחנת החייזרים','👽','#8f8ab8'],['socks','ממלכת הגרביים','🧦','#bfe6ff'],
 ['disco','דיסקו הפרות','🐄','#6a4a9a'],['eyes','גן העיניים','👀','#9ad8a8'],['pasta','ארץ הספגטי','🍝','#ffd0b0'],['doors','הדלתות המסתוריות','🚪','#c8b8f0']].map(([k,n,e,c],i)=>({k,n,e,c,i,x:-112.5+(i%4)*BX,z:BTOP+BZ/2+(i>>2)*BZ}));
const ROWS=DIST.length/4,ROWN=[...Array(ROWS+1).keys()];
const stopOf=d=>[d.x-10,d.z-BZ/2+6.2];
let talls=[],big=null,seedN=1;const rndB=()=>{seedN=(seedN*16807)%2147483647;return seedN/2147483647;};
// קיר עם חלונות: תמונה אחת חוזרת, ובלילה החלונות נדלקים
let winT=null;const facades=[];
function facade(c){const k='win'+c;if(mats[k])return mats[k];if(!winT)winT=[['#ffffff','#7fb4dc','#dcecf8'],['#000000','#ffcf7a','#ffe2a8']].map(([a,b,l],i)=>{const q=document.createElement('canvas');q.width=q.height=128;const g=q.getContext('2d');g.fillStyle=a;g.fillRect(0,0,128,128);if(!i){g.fillStyle='#e6e2ee';g.fillRect(22,22,84,92);}g.fillStyle=b;g.fillRect(30,30,68,74);if(!i){g.fillStyle=l;g.beginPath();g.moveTo(30,104);g.lineTo(72,30);g.lineTo(98,30);g.lineTo(56,104);g.fill();}const t=srgb(new THREE.CanvasTexture(q));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t;});
 const m=mats[k]=new THREE.MeshStandardMaterial({color:col(c),map:winT[0],emissiveMap:winT[1],emissive:new THREE.Color('#ffffff'),emissiveIntensity:0,roughness:.55});facades.push(m);return m;}
function wbox(g,w,h,d,c,x,y,z){const q=new THREE.BoxGeometry(w,h,d),u=q.attributes.uv,N=v=>Math.max(1,Math.round(v));for(let f=0;f<6;f++)for(let i=f*4;i<f*4+4;i++){if(f===2||f===3)u.setXY(i,.02,.02);else u.setXY(i,u.getX(i)*N((f<2?d:w)/2.6),u.getY(i)*N(h/3));}return mesh(g,q,facade(c),x,y,z);}
const disc=(g,r,c,x,y,z)=>{const m=mesh(g,new THREE.CircleGeometry(r,28),c,x,y,z);m.rotation.x=-Math.PI/2;m.castShadow=false;return m;};
const flat=(g,w,d,c,x,y,z)=>{const m=mesh(g,new THREE.PlaneGeometry(w,d),c,x,y,z);m.rotation.x=-Math.PI/2;m.castShadow=false;return m;};
// מצלמה: לא נכנסת לתוך מגדלים
function camClip(){const a=look,b=cam.position;let k=1;for(const q of talls){let lo=0,hi=1;const ax=[[a.x,b.x,q[0],q[1]],[a.y,b.y,0,q[4]],[a.z,b.z,q[2],q[3]]];let ok=true;for(const [p,e,mn,mx] of ax){const d=e-p;if(Math.abs(d)<1e-6){if(p<mn||p>mx){ok=false;break;}continue;}let t1=(mn-p)/d,t2=(mx-p)/d;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi){ok=false;break;}}if(ok&&lo>.02&&lo<k)k=lo;}if(k<1)b.lerpVectors(a,b.clone(),Math.max(.16,k*.94));}
const roundRect=(hx,hz,r)=>{const p=new THREE.Path();p.moveTo(-hx+r,-hz);p.lineTo(hx-r,-hz);p.absarc(hx-r,-hz+r,r,-Math.PI/2,0,false);p.lineTo(hx,hz-r);p.absarc(hx-r,hz-r,r,0,Math.PI/2,false);p.lineTo(-hx+r,hz);p.absarc(-hx+r,hz-r,r,Math.PI/2,Math.PI,false);p.lineTo(-hx,-hz+r);p.absarc(-hx+r,-hz+r,r,Math.PI,Math.PI*1.5,false);const len=Math.round(p.getLength());return p.getSpacedPoints(len).slice(0,-1);};
function bigCity(){talls=[];bounds=[-EDGE,EDGE,-21,SOUTH];const g=bgroup(0,0),W='#ffffff',road=tex('road','#3a3a42',60,1.6),roadZ=tex('road','#3a3a42',1.6,72),walk=tex('tile','#d8cfc8',1,1);walk.map.repeat.set(1,1);
 // מה שנבנה קודם הוא הרחוב הישן. מסתירים אותו כשמתרחקים ממנו
 const old=scene.children.filter(o=>o!==me&&o!==pet&&!o.isLight&&o!==sun.target&&!(o.material&&o.material.isShaderMaterial)&&o!==g);let hid=false;const was=new Map();
 const ground=tex('grass','#6cb64e',100,72);box(scene,420,.4,254,ground,0,-.2,177);{const q=tex('grass','#8a62c8',100,68);box(scene,420,.4,212,q,0,-.2,410);};[-1,1].forEach(s=>box(scene,62,.4,56,tex('grass','#4f8a3e',15,14),s*181,-.2,2));
 // נהר וגשרים
 const wat=std({color:'#3f9fd0',roughness:.1,metalness:.5});flat(scene,460,24,wat,0,-.3,40);[30.2,49.8].forEach(z=>{for(const [a,b] of [[-210,-155],[-145,-5],[5,145],[155,210]]){box(g,b-a,.5,.5,'#c8beb4',(a+b)/2,.12,z);for(let x=a+3;x<b;x+=6)post(g,.07,1,'#8a7a6a',x,.7,z);box(g,b-a,.1,.1,'#8a7a6a',(a+b)/2,1.15,z);}});
 for(const [a,b] of [[-260,-154.7],[-145.3,-4.7],[4.7,145.3],[154.7,260]])solids.push([a,b,29.6,50.4]);
 [-150,0,150].forEach((x,i)=>{box(g,9.4,.5,21,'#b8aca0',x,-.19,40);box(g,7.6,.06,22,road,x,.07,40);[-4.5,4.5].forEach(d=>{box(g,.4,1,21,W,x+d,.6,40);for(let k=0;k<3;k++){const z=33+k*7;post(g,.13,3.6,'#5b35b0',x+d,1.9,z);sph(g,.3,gl('#ffe2a0'),x+d,3.9,z);}mesh(g,new THREE.TorusGeometry(9,.22,6,20,Math.PI),['#ff5fae','#ffd45e','#5ee0c8'][i],x+d,.5,40).rotation.y=Math.PI/2;});});
 for(let i=0;i<5;i++){const b=new THREE.Group();scene.add(b);box(b,2.6,.6,1.3,['#e85a5a','#ffd45e','#8a6bff','#5ee0c8','#ff8fc0'][i],0,.1,0);post(b,.06,2.6,'#8a5a33',0,1.5,0);const s=mesh(b,new THREE.ConeGeometry(.9,2,3),W,.2,1.9,0);s.scale.z=.1;bake(b);const d=i%2?1:-1;anims.push(t=>b.position.set(d*(((t*2.2+i*71)%360)-180),-.1+Math.sin(t*2+i)*.06,i%2?46.3:33.2));}
 // כבישים
 const R1='#f3e9c0';flat(g,2*EDGE+20,7,road,0,.012,0).position.x=0;[-1,1].forEach(s=>{for(let i=0;i<8;i++)box(g,2,.02,.22,R1,s*(142+i*5),.05,0);});
 ROWN.forEach(r=>{const z=BTOP+r*BZ;flat(g,308,8,road,0,.03,z);for(let x=-146;x<150;x+=6)if(((x+150)%75+75)%75>7&&((x+150)%75+75)%75<69)flat(g,2.4,.24,R1,x,.06,z);});
 [-150,-75,0,75,150].forEach((x,i)=>{const z0=i%2?58:50;flat(g,8,SOUTH-8-z0,roadZ,x,.045,(SOUTH-8+z0)/2);for(let z=z0+4;z<SOUTH-12;z+=6)if((z-BTOP+BZ)%BZ>7&&(z-BTOP+BZ)%BZ<73)flat(g,.24,2.4,R1,x,.07,z);});[-1,1].forEach(s=>flat(g,8,36,roadZ,s*150,.045,14));
 [-75,0,75].forEach(x=>ROWN.slice(0,-1).forEach(r=>{const z=BTOP+r*BZ;for(let i=0;i<6;i++){flat(g,1.8,.55,W,x-5.4,.08,z-3+i*1.2);flat(g,.55,1.8,W,x-3+i*1.2,.08,z+5.4);}}));
 // מנהרות שהמכוניות נעלמות בהן
 [-1,1].forEach(s=>{const X=s*183;mesh(g,new THREE.SphereGeometry(13,16,10,0,Math.PI*2,0,Math.PI/2),'#5aa845',X+s*6,-.5,0).scale.set(1,.8,1.3);box(g,3,6.4,10.4,'#9a8f88',X-s*6,3.2,0);box(g,.3,4.8,7.6,gl('#15121e'),X-s*7.6,2.4,0);});
 // שדרת עצים מסביב
 for(let z=-14;z<SOUTH-4;z+=15)if(z<26||z>54)[-1,1].forEach(s=>{(z>305?oddTree:blockish)(g,s*(163+(z*7%6)),z,1.2+(z%4)*.1);});for(let x=-140;x<150;x+=17)oddTree(g,x,SOUTH-3,1.3);
 bake(g);anims.push(()=>{const far=me.position.z>218;if(far){old.forEach(o=>{if(!hid)was.set(o,o.visible);o.visible=false;});hid=true;}else if(hid){hid=false;was.forEach((v,o)=>o.visible=v);}const e=night?.9:0;facades.forEach(m=>{if(m.emissiveIntensity!==e)m.emissiveIntensity=e;});});
 // תחנת אוטובוס ברחוב הישן
 spot(-37,-4.6,2.2,'🚌 אוטובוס העיר',busPanel);
 big={d:DIST.map(()=>null),walk};anims.push(()=>{let made=false;DIST.forEach((d,i)=>{const r=Math.hypot(me.position.x-d.x,me.position.z-d.z);if(!big.d[i]){if(r<185&&!made){made=true;buildDistrict(d);}return;}const v=r<178;if(big.d[i].visible!==v)big.d[i].visible=v;});});
 cityLoops();weirdWorld();}
function buildDistrict(d){seedN=d.i*7919+17;const g=bgroup(d.x,d.z),st=new THREE.Group(),W='#ffffff';g.add(st);big.d[d.i]=g;
 const A={g,st,d,solid(x,z,w,h,tall){const q=[d.x+x-w/2-.5,d.x+x+w/2+.5,d.z+z-h/2-.5,d.z+z+h/2+.5];solids.push(q);if(tall)talls.push([d.x+x-w/2-.2,d.x+x+w/2+.2,d.z+z-h/2-.2,d.z+z+h/2+.2,tall]);},
  spot(x,z,r,l,f){spot(d.x+x,d.z+z,r,l,f);},anim(f){anims.push(t=>{if(g.visible)f(t);});},
  ride(pts,dur,l,x,z,o){const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(d.x+p[0],p[1],d.z+p[2])));box(st,2.6,.1,1.6,'#ffd45e',x,.16,z);A.spot(x,z,2.4,l,()=>{if(driving){toast('קודם יוצאים מהמכונית');return;}ride=Object.assign({curve,t:0,dur},o);curKey=null;});return curve;},
  tree(x,z,s=1){blockish(st,x,z,s);A.solid(x,z,.1,.1);},bench(x,z){box(st,2,.12,.7,'#a8703c',x,.55,z);box(st,2,.5,.1,'#a8703c',x,1,z-.34);[-.8,.8].forEach(k=>box(st,.12,.5,.6,'#3a3a46',x+k,.3,z));A.spot(x,z,1.3,'🪑 לשבת',()=>sit(d.x+x,d.z+z));},
  bed(x,z){mesh(st,new THREE.CylinderGeometry(1,1.05,.3,10),'#b87a4a',x,.25,z);for(let f=0;f<6;f++){const a=f*1.05;post(st,.03,.4,'#2f9e4a',x+Math.cos(a)*.55,.5,z+Math.sin(a)*.55);sph(st,.18,PAL[(f+d.i)%6],x+Math.cos(a)*.55,.76,z+Math.sin(a)*.55);}beds.push([d.x+x,d.z+z]);}};
 const tile=(w,h,c,x,y,z)=>{const m=tex('tile',c,w/4,h/4);return flat(st,w,h,m,x,y,z);};
 tile(66,71,'#d8cfc8',0,.09,0);flat(st,60,65,d.k==='oldtown'||d.k==='market'?tex('tile',d.c,15,16):d.k==='lagoon'||d.k==='dino'||d.k==='candy'||d.k==='down'||d.k==='colors'||d.i>11?toon(d.c):tex('grass',d.c,15,16),0,.12,0);
 // תחנה, שלט, פנסים ועצים על המדרכה
 const bx=-10,bz=-35.5+1.9;[[-1.8,.6],[1.8,.6]].forEach(([a,b])=>post(st,.07,2.7,'#3a3a46',bx+a,1.4,bz+b));box(st,4.2,.15,1.6,'#ffc21a',bx,2.8,bz);box(st,2.6,.12,.5,'#a8703c',bx,.6,bz+.4);box(st,.8,.8,.1,'#2b6fd0',bx+2.6,2.4,bz);post(st,.06,2.4,'#3a3a46',bx+2.6,1.2,bz);
 A.spot(bx,bz,2.4,'🚌 אוטובוס העיר',busPanel);sign(g,d.e+' '+d.n,0,5.4,-32.5,'#5b35b0',8);[-3.9,3.9].forEach(x=>{post(st,.2,4.6,'#8a6bff',x,2.3,-32.5);sph(st,.35,gloss('#ffd45e'),x,4.8,-32.5);});
 [-31.6,31.6].forEach(x=>{for(let z=-24;z<=30;z+=18){post(st,.09,4,'#2c2c38',x,2,z);sph(st,.27,gl('#ffe2a0'),x,4.15,z);}for(let z=-15;z<=30;z+=18)(d.i>11?oddTree:blockish)(st,x,z,.75);});[-24,20,28].forEach(x=>{post(st,.09,4,'#2c2c38',x,2,-34);sph(st,.27,gl('#ffe2a0'),x,4.15,-34);});[-20,-4,12,26].forEach(x=>(d.i>11?oddTree:blockish)(st,x,34,.75));
 MAKEB[d.k](A);bake(st);
 for(let i=0;i<3;i++){const x=(rndB()-.5)*56,z=(rndB()-.5)*58,X=d.x+x,Z=d.z+z;if(!solids.some(s=>X>s[0]-.8&&X<s[1]+.8&&Z>s[2]-.8&&Z<s[3]+.8))coinAt(X,1.3,Z);}}
function houseBig(A,x,z,rot,c,roof,w=9,h=6,d=7){const q=new THREE.Group();q.position.set(x,.1,z);q.rotation.y=rot;A.st.add(q);box(q,w,h,d,c,0,h/2,0);prism(q,w+1,2.8,d+1,roof,0,h,0);box(q,1.7,2.8,.16,'#7a4a2a',0,1.4,d/2+.05);sph(q,.1,gloss('#ffd45e'),.5,1.4,d/2+.2);[-2.9,2.9].forEach(X=>bwin(q,X,1.9,d/2+.03));[-2.6,0,2.6].forEach(X=>bwin(q,X,4.6,d/2+.03,1.2,1.3));box(q,1,2,1,'#b8604a',2.6,h+1.9,-1);const sw=Math.abs(Math.sin(rot))>.5;A.solid(x,z,sw?d:w,sw?w:d,h+2);}
const KNOCK=['שלום! איזה כיף שבאת 😊','מי שם? אה, זה חבר! 👋','אני אופה עוגיות, תחזרו עוד מעט 🍪','ששש... התינוק ישן 😴','ראיתם את החתול שלי? 🐱','בהצלחה במרוץ היום! 🏁','שמעתם? יש כוכבים נסתרים בעיר ⭐'];
const MAKEB={
 colors(A){const C=[['#ff8fc0','#8a3b9a'],['#ffd45e','#e8703a'],['#7fd8ff','#2b6fd0'],['#8fe0a0','#2f7d3a'],['#c8a8ff','#5b35b0'],['#ff9a6a','#a8302a']];
  [-21,-7,21].forEach((x,i)=>houseBig(A,x,-17,Math.PI,...C[i]));[-21,-7,7,21].forEach((x,i)=>{houseBig(A,x,4,0,...C[(i+3)%6]);houseBig(A,x,24,Math.PI,...C[(i+1)%6]);});
  flat(A.st,58,5,tex('tile','#fff0f6',15,1.3),0,.14,13.7);[-21,-7,7,21].forEach((x,i)=>{A.spot(x,9.4,1.7,'🚪 לדפוק בדלת',()=>{toast(KNOCK[Math.random()*KNOCK.length|0]);beep(620);});A.bed(x+4.8,10.4);});A.bench(0,15);A.bench(-14,15);
  const W='#ffffff';for(let i=0;i<8;i++){const x=-24+i*7;post(A.st,.06,3.4,'#8a5a33',x,1.7,-10.3);}for(let i=0;i<48;i++)sph(A.st,.15,gl(PAL[i%6]),-24+i*1.02,3.3-Math.sin((i%7)/7*Math.PI)*.5,-10.3);},
 park(A){const {st,g,d}=A;const lake=gl('#4fc3ea');const L=mesh(st,new THREE.CircleGeometry(1,40),lake,2,.16,4);L.rotation.x=-Math.PI/2;L.scale.set(17,13,1);const sh=mesh(st,new THREE.RingGeometry(1,1.07,40),'#e8d8a8',2,.17,4);sh.rotation.x=-Math.PI/2;sh.scale.set(17,13,1);
  pools.push([d.x-11,d.x+15,d.z-5,d.z+13]);
  const swan=()=>{const b=new THREE.Group();ball(b,1.1,'#ffffff',0,.5,0).scale.set(.9,.55,1.4);cyl(b,.17,.22,1.5,'#ffffff',0,1.5,1.1).rotation.x=.2;ball(b,.32,'#ffffff',0,2.3,1.35);cone(b,.13,.45,'#ff9d3d',0,2.25,1.75).rotation.x=Math.PI/2;return bake(b);};const pts=[];for(let i=0;i<=20;i++){const a=i*Math.PI/10+Math.PI/2;pts.push([2+Math.cos(a)*13,.5,4+Math.sin(a)*9.4]);}const cur=A.ride([[2,0,19],...pts,[2,0,19]],26,'🦢 לשוט בסירת ברבור',2,19.4,{swan:1});
  const mine=swan();g.add(mine);A.anim(t=>{const on=ride&&ride.swan;if(on){mine.position.set(me.position.x-d.x,0,me.position.z-d.z);mine.rotation.y=me.rotation.y;}else{mine.position.set(5.5,.1+Math.sin(t)*.05,15);mine.rotation.y=-1.2;}});
  for(let i=0;i<7;i++){const k=new THREE.Group();ball(k,.42,i%3?'#ffffff':'#8a6a3a',0,.3,0).scale.z=1.5;ball(k,.25,i%3?'#ffffff':'#2f8a4a',0,.8,.5);cone(k,.1,.26,'#ff9d3d',0,.78,.82).rotation.x=Math.PI/2;bake(k);g.add(k);A.anim(t=>{const a=t*(.12+i*.02)*(i%2?1:-1)+i*1.3,rx=6+i,rz=4+i*.7;const x=2+Math.cos(a)*rx,z=4+Math.sin(a)*rz;k.rotation.y=Math.atan2(x-k.position.x,z-k.position.z);k.position.set(x,.12,z);});}
  for(let i=0;i<22;i++){const a=i*.29,x=Math.cos(a)*(24+rndB()*3)*(a<6?1:0),z=3+Math.sin(a)*(21+rndB()*6);if(a<6&&Math.abs(z)<30&&(z>-22||Math.abs(x)>7)&&!(Math.abs(x-2)<4&&z>14))A.tree(x,z,1+rndB()*.5);}
  A.bench(-9,-12);A.bench(13,-12);A.bench(-8,20.5);A.bench(12,20.5);A.bed(-4,-13);A.bed(8,-13);A.bed(-14,-14);
  /* מגרש משחקים */ box(st,8,.1,8,'#ffcf8a',-21,.14,-22);[-2.6,2.6].forEach(x=>post(st,.13,4,'#ff5fae',-22+x,2,-23));box(st,5.6,.18,.18,'#ff5fae',-22,4,-23);[-1.3,1.3].forEach((x,i)=>{const s=new THREE.Group();s.position.set(-22+x,3.9,-23);g.add(s);[-.4,.4].forEach(q=>post(s,.03,3,'#dddddd',q,-1.5,0));box(s,1,.12,.5,'#3d8bff',0,-3,0);bake(s);A.anim(t=>s.rotation.x=Math.sin(t*1.8+i*1.5)*.5);});},
 down(A){const {st,g}=A,T=[[-21,-20,11,34,11,'#8fb4e0'],[18,-20,12,44,11,'#c8a8e8'],[-21,0,11,52,12,'#f0a8b8'],[21,1,11,30,12,'#8fd0c0'],[-20,22,13,26,11,'#f0c890'],[20,22,13,38,11,'#a8b8f0']];
  T.forEach(([x,z,w,h,d,c],i)=>{wbox(st,w,h,d,c,x,h/2+.1,z);box(st,w+.6,.5,d+.6,'#ffffff',x,h+.2,z);if(i%2){wbox(st,w*.6,7,d*.6,c,x,h+3.8,z);post(st,.15,7,'#8a8a94',x,h+10.5,z);sph(st,.4,gl('#ff3030'),x,h+14.2,z);}else{cyl(st,2,2.2,2.4,'#8a5a33',x+2,h+1.6,z);cone(st,2.4,1.4,'#a8302a',x+2,h+3.5,z);}box(st,4,3.4,.3,gl('#2a3a5a'),x,1.8,z-d/2-.1);box(st,5,.3,2,PAL[i],x,3.8,z-d/2-1);A.solid(x,z,w,d,h);});
  /* מגדל התצפית */ cyl(st,1.9,3.2,50,'#f4f0fa',0,25,2);for(let y=6;y<48;y+=7)cyl(st,2.9-y*.022,2.95-y*.022,.9,['#ff5fae','#8a6bff','#5ee0c8'][(y/7|0)%3],0,y,2);cyl(st,7,4,2.6,'#8a6bff',0,51,2);cyl(st,7.2,7.2,.5,'#ffd45e',0,52.4,2);cone(st,2,9,'#ff5fae',0,58,2);sph(st,.7,gl('#ffe14a'),0,63,2);A.solid(0,2,5,5,50);
  const p=[[0,0,9],[0,1,8.6],[0,25,8.4],[0,50,8.4],[0,53,8]];for(let i=0;i<=16;i++){const a=Math.PI/2+i*Math.PI/8;p.push([Math.cos(a)*5.8,53,2+Math.sin(a)*5.8]);}p.push([0,50,8.4],[0,25,8.4],[0,1,8.6],[0,0,9.6]);const lc=A.ride(p,34,'🛗 מעלית לתצפית על כל העיר',0,10.4,{walk:1});
  const cab=new THREE.Group();g.add(cab);box(cab,3,.16,2.6,'#ffd45e',0,0,0);box(cab,3,.2,2.6,'#ff5fae',0,4.4,0);[[-1.4,-1.2],[1.4,-1.2],[-1.4,1.2],[1.4,1.2]].forEach(([x,z])=>post(cab,.07,4.4,'#ffffff',x,2.2,z));box(cab,3,.9,.1,'#ff5fae',0,.5,1.25);bake(cab);cab.userData.keep=1;cab.position.set(0,.05,8.7);
  A.anim(()=>{if(ride&&ride.curve===lc){const q=me.position;if(Math.abs(q.x-lc.points[0].x)<.8&&q.z-lc.points[0].z>-1.1)cab.position.y=Math.max(.05,Math.min(50.5,q.y-.05));}else if(cab.position.y>.05)cab.position.y=Math.max(.05,cab.position.y-.3);});
  [[-8,-12],[8,-12],[-8,14],[8,14]].forEach(([x,z])=>A.bed(x,z));A.bench(-6,20);A.bench(6,20);cyl(st,3,3.2,.7,'#e8e0d8',0,.4,-17);disc(st,2.7,gl('#4fd0f0'),0,.78,-17);A.solid(0,-17,5,5);for(let i=0;i<10;i++){const b=sph(g,.2,gl('#d8f6ff'),0,1,-17);A.anim(t=>{const u=(t*.7+i/10)%1,a=i*2.4;b.position.set(Math.cos(a)*u*2,1+u*5-u*u*5,-17+Math.sin(a)*u*2);});}},
 market(A){const {st,g,d}=A,S1=[['🍉 אבטיח','#3fae4a'],['🍦 גלידה','#ff8fc0'],['🥨 בייגלה','#c98d2b'],['🍓 תותים','#e8413c'],['🧃 מיץ','#ff9d3d'],['🍪 עוגיות','#8a5a33'],['🌽 תירס','#ffd45e'],['🍕 פיצה','#e85a5a']];
  S1.forEach(([n,c],i)=>{const x=-21+(i%4)*14,z=i<4?-20:20;box(st,5,1.2,2.2,'#a8703c',x,.7,z);[-2.4,2.4].forEach(k=>[-1,1].forEach(q=>post(st,.08,3.2,'#ffffff',x+k,1.6,z+q)));for(let k=0;k<6;k++)box(st,.92,.2,3.2,k%2?'#ffffff':c,x-2.3+k*.92,3.3,z);for(let k=0;k<10;k++)sph(st,.26,c,x-2+(k%5)*1,1.45,z-.4+(k>4?.7:0));sign(g,n,x,4.6,z,'#c2417f',4);A.solid(x,z,5,2.2);A.spot(x,z+(i<4?2.6:-2.6),2.3,'לקנות '+n+', '+moneyTxt(1),()=>{if(pay(1)){showEmote(0,n.split(' ')[0]);toast('בתיאבון!');beep(880);}});});
  /* כדור פורח */ const bal=new THREE.Group();g.add(bal);const sp=new THREE.SphereGeometry(4.6,16,14),b=mesh(bal,sp,'#ff5fae',0,10,0);b.scale.y=1.12;for(let i=0;i<8;i++){const a=i*Math.PI/4,m=mesh(bal,new THREE.TorusGeometry(4.64,.35,6,24,Math.PI),i%2?'#ffd45e':'#8a6bff',0,10,0);m.rotation.set(0,a,Math.PI/2);m.scale.x=1.12;}cyl(bal,1.5,1.1,1,'#ffd45e',0,5,0);[[-.9,-.9],[.9,-.9],[-.9,.9],[.9,.9]].forEach(([x,z])=>post(bal,.05,4,'#8a5a33',x,2.9,z));[[0,-1.1,2.3,.15],[0,1.1,2.3,.15],[-1.1,0,.15,2.3],[1.1,0,.15,2.3]].forEach(([x,z,w,h])=>box(bal,w,1,h,'#a8703c',x,.5,z));box(bal,2.3,.15,2.3,'#8a5a33',0,.05,0);bake(bal);bal.userData.keep=1;
  const X=d.x,Z=d.z,tour=[[0,0,3],[0,6,0],[-4,26,10],[-20,42,60],[-60,46,130],[-130,46,150],[-210,44,110],[-225,42,40],[-190,40,-30],[-110,40,-62],[-40,38,-50],[0,30,-20],[0,10,0],[0,0,3.4]];const cv=A.ride(tour,70,'🎈 טיסה בכדור פורח מעל העיר',0,3.6,{balloon:1});
  scene.add(bal);anims.push(t=>{if(ride&&ride.balloon){bal.visible=true;bal.position.set(me.position.x,me.position.y-.3,me.position.z);}else{bal.visible=g.visible;bal.position.set(X,.3+Math.sin(t)*.12,Z);}});A.solid(0,0,2,2);
  cyl(st,4.2,4.4,.16,'#c2417f',0,.16,0);[[-12,-6],[12,-6],[-12,7],[12,7]].forEach(([x,z],i)=>{cyl(st,1.2,1.2,.14,'#ffffff',x,1,z);post(st,.12,1,'#8a8a94',x,.5,z);post(st,.07,3.4,'#ffffff',x,1.7,z);spire(st,2.3,1,PAL[i],x,3,z,8);A.spot(x,z+1.6,1.3,'🪑 לשבת',()=>sit(d.x+x,d.z+z+1.6));});A.bed(-24,0);A.bed(24,0);A.bed(-6,12);},
 stadium(A){const {st,g,d}=A,W='#ffffff';flat(st,34,46,tex('grass','#4cb84a',9,12),0,.15,2);const ln=(w,h,x,z)=>flat(st,w,h,gl(W),x,.18,z);ln(34,.2,0,-21);ln(34,.2,0,25);ln(.2,46,-17,2);ln(.2,46,17,2);ln(34,.2,0,2);const c=mesh(st,new THREE.RingGeometry(4,4.2,32),gl(W),0,.18,2);c.rotation.x=-Math.PI/2;
  [[-21,1],[25,-1]].forEach(([z,s])=>{[-4,4].forEach(x=>post(st,.13,3.2,W,x,1.6,z));box(st,8.2,.22,.22,W,0,3.2,z);const net=mesh(g,new THREE.PlaneGeometry(8,3.2,8,4),new THREE.MeshBasicMaterial({color:'#ffffff',wireframe:true}),0,1.6,z-s*1.4);});
  [-1,1].forEach(s=>{for(let r=0;r<4;r++){box(st,2,.8+r*.9,42,['#8a6bff','#ff5fae','#5ee0c8','#ffd45e'][r],s*(21+r*2),(.8+r*.9)/2+.1,2);for(let k=0;k<13;k++)if(rndB()>.45){const q=sph(st,.42,PAL[(k+r)%6],s*(21+r*2),1.5+r*.9,-16+k*3);sph(st,.27,'#ffd9bd',s*(21+r*2),2.1+r*.9,-16+k*3);}}A.solid(s*24,2,8,42);});
  [[-17.5,-23],[17.5,-23],[-17.5,28],[17.5,28]].forEach(([x,z])=>{post(st,.25,13,'#c8ccd8',x,6.5,z);box(st,3,1.6,.4,gl('#fffbe0'),x,13,z);});
  const B=new THREE.Group();g.add(B);yardBall(B);B.position.set(0,.8,2);let vx=0,vz=0,lt=0,sc=0,wait=0;const board=()=>{if(big.board)g.remove(big.board);g.add(big.board=sign(g,'גולים: '+sc,0,8,-26,'#2a1640',7));};board();
  A.anim(t=>{const dt=Math.max(0,Math.min(.05,t-lt));lt=t;const P=B.position,f=q=>{const dx=P.x-(q.x-d.x),dz=P.z-(q.z-d.z),r=Math.hypot(dx,dz);if(r<1.5&&q.y<2){const k=17/(r||1);vx=dx*k;vz=dz*k;}};if(t<wait)return;f(me.position);ghosts.forEach(o=>f(o.g.position));P.x+=vx*dt;P.z+=vz*dt;const fr=Math.exp(-dt*.9);vx*=fr;vz*=fr;const v=Math.hypot(vx,vz);P.y=.8+Math.abs(Math.sin(t*9))*Math.min(.8,v*.05);B.rotation.x+=vz*dt;B.rotation.z-=vx*dt;if(Math.abs(P.x)>16.2){P.x=Math.sign(P.x)*16.2;vx*=-.8;}const e=P.z<2?-20.4:24.4;if(Math.abs(P.z-2)>22.4){if(Math.abs(P.x)<3.7){sc++;board();const m=earn('goal',1,10);toast('⚽ גוווול!!!'+(m?' +'+moneyTxt(m):''));showEmote(4);beep(1040);P.set(0,.8,2);vx=vz=0;wait=t+1;}else{P.z=e;vz*=-.8;}}});
  A.spot(0,2,6,'⚽ להחזיר את הכדור לאמצע',()=>{B.position.set(0,.8,2);vx=vz=0;});A.bed(-27,-27);A.bed(27,-27);A.bed(10,30);},
 oldtown(A){const {st,g,d}=A,C=['#f0d0a0','#e8b890','#f4e0c0','#dcb488','#f0c8a8'];[[-22,-20,Math.PI],[-9,-20,Math.PI],[9,-20,Math.PI],[22,-20,Math.PI],[-24,-4,Math.PI/2],[24,-4,-Math.PI/2],[-24,11,Math.PI/2],[24,11,-Math.PI/2],[-20,26,Math.PI],[0,26,Math.PI],[20,26,Math.PI]].forEach(([x,z,r],i)=>houseBig(A,x,z,r,C[i%5],['#b8503a','#a8603a','#c86a4a'][i%3],9,5.4+(i%3),7));
  [[-22,-23.8],[9,-23.8]].forEach(([x,z])=>{for(let i=0;i<3;i++)sph(st,.5,'#3fae4a',x-2+i*2,1,z-.4);});
  /* מגדל השעון */ box(st,5,20,5,'#e8cfa0',0,10,3);box(st,6,.8,6,'#a8703c',0,13.6,3);box(st,6,.8,6,'#a8703c',0,20,3);spire(st,4.6,6,'#b8503a',0,20.4,3,4).rotation.y=Math.PI/4;sph(st,.5,gloss('#ffd45e'),0,26.8,3);box(st,2.2,3.6,.2,'#6a4a2a',0,1.9,5.55);A.solid(0,3,5,5,24);const hands=[];[[0,2.56,0],[0,-2.56,Math.PI],[2.56,0,Math.PI/2],[-2.56,0,-Math.PI/2]].forEach(([x,z,r])=>{const f=new THREE.Group();f.position.set(x,16.8,3+z);f.rotation.y=r;g.add(f);const m=mesh(f,new THREE.CircleGeometry(2,24),gl('#fffbe8'),0,0,0);for(let i=0;i<12;i++){const a=i*Math.PI/6;box(f,.14,.34,.05,'#2a1640',Math.sin(a)*1.65,Math.cos(a)*1.65,.03);}bake(f);const h=new THREE.Group(),n=new THREE.Group();f.add(h,n);box(h,.2,1.1,.06,'#2a1640',0,.5,.08);box(n,.13,1.6,.06,'#c2417f',0,.75,.12);hands.push([h,n]);});A.anim(()=>{const q=new Date(),mn=q.getMinutes()+q.getSeconds()/60;hands.forEach(([h,n])=>{h.rotation.z=-(q.getHours()%12+mn/60)*Math.PI/6;n.rotation.z=-mn*Math.PI/30;});});A.spot(0,7.4,2.2,'🕰️ לצלצל בפעמון',()=>{[0,500,1000].forEach(k=>setTimeout(()=>tone(392,1.4),k));toast('🔔 דינג דונג! השעה '+new Date().toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit'}));});
  cyl(st,1.5,1.6,1.1,'#b8a890',-11,.6,8);disc(st,1.2,gl('#2f7fb0'),-11,1.17,8);[-1.3,1.3].forEach(x=>post(st,.1,3,'#8a5a33',-11+x,1.5,8));prism(st,3.6,1.1,2.4,'#b8503a',-11,3,8);A.solid(-11,8,2.6,2.6);A.spot(-11,10.6,2,'🪙 להביע משאלה בבאר',()=>{toast('פלופ! המשאלה בדרך ✨');beep(300);});[[10,6],[13,12],[-12,-7],[11,-8]].forEach(([x,z],i)=>{cyl(st,1,1,.12,'#ffffff',x,1,z);post(st,.1,1,'#3a3a46',x,.5,z);A.spot(x,z+1.5,1.2,'☕ לשבת בבית קפה',()=>sit(d.x+x,d.z+z+1.5));});A.bed(7,0);A.bed(-7,0);A.bed(0,12);},
 jump(A){const {st,g,d}=A,C=['#ff5fae','#5ee0c8','#ffd45e','#8a6bff','#ff9d3d','#3d8bff'];for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=-18+i*7,z=-18+j*7,c=C[(i+j*2)%6];cyl(st,2.5,2.7,.3,'#3b1650',x,.25,z);cyl(st,1.9,1.9,.14,std({color:c,emissive:c,emissiveIntensity:.3}),x,.42,z);pads.push([d.x+x,d.z+z]);if((i+j)%3===0)coinAt(d.x+x,6.3,d.z+z);}
  /* בריכת כדורים */ rbox(st,15,1,.5,'#ff5fae',-10,.5,14,.1);rbox(st,15,1,.5,'#ff5fae',-10,.5,28,.1);rbox(st,.5,1,14,'#8a6bff',-17.5,.5,21,.1);for(let i=0;i<190;i++)mesh(st,new THREE.SphereGeometry(.5,6,5),C[i%6],-17+rndB()*14,.3+rndB()*.35,14.6+rndB()*12.8).castShadow=false;
  /* מגלשות */ [[14,'#ffd45e'],[21,'#5ee0c8']].forEach(([x,c])=>{box(st,4,.3,4,'#8a6bff',x,9,-20);[-1.8,1.8].forEach(a=>[-1.8,1.8].forEach(b=>post(st,.16,9,'#ffffff',x+a,4.5,-20+b)));const cv=A.ride([[x,0,-26],[x,4,-24],[x,9.2,-21],[x,9.2,-18.5],[x+1.5,6.5,-11],[x-1.5,4,-3],[x+1,2,4],[x,.7,10],[x,0,14]],7,'🛝 לטפס ולהתגלש',x,-27);const loc=cv.points.slice(3).map(p=>new THREE.Vector3(p.x-d.x,p.y-.35,p.z-d.z));mesh(st,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loc),50,.9,8,false),c,0,0,0).scale.y=1;});
  [[8,22],[18,22],[13,28]].forEach(([x,z],i)=>{const b=new THREE.Group();b.position.set(x,0,z);g.add(b);sph(b,2,C[i],0,2,0);mesh(b,new THREE.TorusGeometry(2,.25,8,24),'#ffffff',0,2,0);bake(b);A.solid(x,z,2.2,2.2);A.anim(t=>{b.position.y=Math.abs(Math.sin(t*1.6+i))*.8;b.rotation.y=t*.5;});});A.bench(-25,-27);A.bed(26,-5);A.bed(26,5);A.bed(-26,5);},
 zoo(A){const {st,g,d}=A;const pick=SAF.filter(a=>!a.o.fly);[0,1,2,3,4,5].forEach(i=>{const a=pick[(i*3)%pick.length],x=-20+(i%3)*20,z=i<3?-14:16,v=beast(a);for(let k=0;k<=7;k++){const q=-7+k*2;[-6.5,6.5].forEach(w=>post(st,.12,1.5,'#a8703c',x+q,.75,z+w));if(k<7)[-7,7].forEach(w=>post(st,.12,1.5,'#a8703c',x+w,.75,z-6.5+k*2.1));}[.6,1.2].forEach(y=>{[-6.5,6.5].forEach(w=>box(st,14,.14,.1,'#c98d5b',x,y,z+w));[-7,7].forEach(w=>box(st,.1,.14,13,'#c98d5b',x+w,y,z));});flat(st,13.8,12.8,toon(['#d8c078','#a8d878'][i%2]),x,.15,z);A.solid(x,z,14,13);blockish(st,x-5,z-4,.8);box(st,2.4,.4,1,'#8a6a4a',x+4,.3,z+4);g.add(v);let h=0;A.anim(t=>{h=Math.max(0,h-.02);const s=Math.sin(t*.35+i*2);v.position.set(x+s*3.2,Math.abs(Math.sin(t*9))*h,z+Math.cos(t*.25+i)*2);v.rotation.y=Math.cos(t*.35+i*2)>0?0:Math.PI;});sign(g,a.n,x,5.6,z-6.5,'#6a4a1a',4);const Z=i<3?z+8.2:z-8.2;A.spot(x,Z,3,'🥕 להאכיל: '+a.n,()=>{h=1.2;beep(700);showEmote(0,'🥕');toast(a.f);});});
  flat(st,58,5,tex('tile','#f0e0c0',15,1.3),0,.14,1);A.bench(-10,1);A.bench(10,1);A.bed(0,-4);A.bed(-28,1);A.bed(28,1);},
 forest(A){const {st,g,d}=A;for(let i=0,k=0;i<46&&k<300;k++){const x=(rndB()-.5)*56,z=-25+rndB()*55;if(Math.abs(x)<4&&z<6||Math.hypot(x,z-8)<9||Math.hypot(x+17,z+12)<6)continue;i++;A.tree(x,z,1.2+rndB()*1.1);}
  const mush=(x,z,s,c)=>{cyl(st,.35*s,.5*s,1.8*s,'#fff4e0',x,.9*s,z);const m=mesh(st,new THREE.SphereGeometry(1.3*s,16,8,0,Math.PI*2,0,Math.PI/2),c,x,1.7*s,z);for(let i=0;i<5;i++)sph(st,.2*s,gl('#fffbe0'),x+Math.cos(i*1.26)*.8*s,2.6*s,z+Math.sin(i*1.26)*.8*s);};[[-5,2,1.6,'#e8413c'],[6,3,2.2,'#8a6bff'],[-7,13,2.4,'#ff5fae'],[7,14,1.5,'#3fc8d8'],[0,18,2,'#ffb02a'],[-3,-10,1,'#e8413c'],[3,-15,1.2,'#8a6bff'],[-3,-21,1,'#3fc8d8']].forEach(([x,z,s,c])=>{mush(x,z,s,c);A.solid(x,z,s*.6,s*.6);});
  /* מדורה */ for(let i=0;i<8;i++)sph(st,.35,'#8a8a94',Math.cos(i*.785)*1.3,.25,8+Math.sin(i*.785)*1.3);const fl=[0,1,2].map(i=>cone(g,.6-i*.15,1.6-i*.3,gl(['#ff6b2a','#ffb02a','#fff0a0'][i]),0,.9,8));A.anim(t=>fl.forEach((f,i)=>{f.scale.y=1+Math.sin(t*9+i)*.2;f.position.x=Math.sin(t*7+i)*.08;}));[0,1,2,3].forEach(i=>{const a=i*Math.PI/2+.78,x=Math.cos(a)*3.6,z=8+Math.sin(a)*3.6;const l=cyl(st,.4,.4,2,'#7a5236',x,.45,z);l.rotation.set(Math.PI/2,0,a+Math.PI/2,'YXZ');A.spot(x,z,1.3,'🔥 לשבת ליד המדורה',()=>sit(d.x+x,d.z+z));});
  /* בית עץ */ cyl(st,1.3,1.7,7,'#7a5236',-17,3.5,-12);box(st,6,.3,6,'#a8703c',-17,7,-12);box(st,4.4,3,4.4,'#c98d5b',-17,8.6,-12);prism(st,5.4,2,5.4,'#8a3b9a',-17,10.1,-12);A.solid(-17,-12,2.4,2.4);sph(st,3,'#2f8a3a',-20,12,-14);sph(st,2.4,'#3fae4a',-14,12,-14);
  const N=lite?20:60,fm=new THREE.InstancedMesh(new THREE.SphereGeometry(.1,5,4),new THREE.MeshBasicMaterial({color:'#fff6a0'}),N),M=new THREE.Matrix4();fm.frustumCulled=false;g.add(fm);A.anim(t=>{for(let i=0;i<N;i++){M.makeTranslation(Math.sin(i*12.9)*26+Math.sin(t*.5+i)*1.5,1.5+(i%7)*.5+Math.sin(t+i*2)*.5,Math.cos(i*7.7)*26+Math.cos(t*.4+i)*1.5);fm.setMatrixAt(i,M);}fm.instanceMatrix.needsUpdate=true;});A.bed(3.5,-26);A.bed(-3.8,-27);A.bed(10,8);},
 lagoon(A){const {st,g,d}=A;rbox(st,46,.14,27,'#ffffff',0,.1,13.5);flat(st,44,25,gl('#39c8e0'),0,.19,13.5);pools.push([d.x-22,d.x+22,d.z+1,d.z+26]);
  [[-20,'#e8413c'],[-10,'#ffd45e'],[10,'#8a6bff'],[20,'#3fbf5f']].forEach(([x,c])=>{post(st,.08,3.4,'#ffffff',x,1.7,-8);spire(st,2.4,1,c,x,3,-8,8);rbox(st,1,.3,2.4,c,x+1.7,.4,-7,.08);A.spot(x+1.7,-7,1.4,'🏖️ לנוח על מיטת שיזוף',()=>sit(d.x+x+1.7,d.z-7));});[-26,26].forEach(x=>[-20,0,14].forEach(z=>{for(let i=0;i<5;i++)cyl(st,.2,.24,1,'#8a6238',x,.5+i,z);for(let i=0;i<8;i++){const a=i*Math.PI/4,l=sph(st,1,i%2?'#2f9e4a':'#4cc45a',x+Math.cos(a)*1.2,5.1,z+Math.sin(a)*1.2);l.scale.set(1.5,.1,.35);l.rotation.y=-a;}A.solid(x,z,.2,.2);}));
  /* מגדלור */ for(let i=0;i<6;i++)cyl(st,2.2-i*.18,2.38-i*.18,3,i%2?'#ffffff':'#e8413c',-20,1.5+i*3,-20);cyl(st,1.7,1.7,.4,'#3a3a46',-20,18.2,-20);cyl(st,1,1,1.8,gl('#fff6b0'),-20,19.2,-20);cone(st,1.5,1.6,'#e8413c',-20,21,-20);A.solid(-20,-20,4,4,19);const beam=mesh(g,new THREE.ConeGeometry(2.6,24,12,1,true),new THREE.MeshBasicMaterial({color:'#fff6c0',transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false}),-20,19.2,-20);beam.geometry.rotateZ(Math.PI/2);beam.geometry.translate(12,0,0);A.anim(t=>beam.rotation.y=t*.7);
  /* ארמון חול */ [[-2,0],[2,0],[0,-2]].forEach(([x,z])=>{cyl(st,1,1.2,2.6,'#e0bc70',8+x*1.3,1.3,-19+z);spire(st,1.2,1.3,'#d0a850',8+x*1.3,2.6,-19+z,8);});box(st,5,1.6,1.4,'#e8c880',8,.8,-19);A.solid(8,-19.6,7,4);
  [['#ff5fae',-12,8],['#ffd45e',6,18],['#8a6bff',14,7],['#3fbf5f',-5,20]].forEach(([c,x,z],i)=>{const r=mesh(g,new THREE.TorusGeometry(1,.38,8,20),c,x,.35,z);r.rotation.x=Math.PI/2;A.anim(t=>r.position.set(x+Math.sin(t*.5+i)*2,.35+Math.sin(t*2+i)*.06,z+Math.cos(t*.4+i)));});
  const dl=animal('dolphin','#6fa8d8');g.add(dl);A.anim(t=>{const u=(t*.18)%1,a=u*Math.PI*8;dl.position.set(-16+u*32,Math.sin(a)*2.2-.6,13);dl.rotation.z=Math.cos(a)*.6;});A.ride([[24,0,-3],[24,3,0],[24,6,6],[20,5,10],[16,3,8],[12,1.6,12],[6,.4,14],[6,0,-1]],8,'💦 מגלשת מים',24,-4);mesh(st,new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[24,5.6,6],[20,4.6,10],[16,2.6,8],[12,1.2,12],[8,.2,14]].map(p=>new THREE.Vector3(...p))),40,.9,8,false),'#ff9d3d',0,0,0);post(st,.2,5.4,'#ffffff',24,2.7,6);A.bed(-4,-26);A.bed(20,-26);A.bed(-28,-28);},
 candy(A){const {st,g,d}=A,P5=['#ff8fc0','#8fe0d0','#ffe08a','#c8a8ff','#ffb08a'];
  const lolly=(x,z,s,c)=>{post(st,.14*s,4*s,'#ffffff',x,2*s,z);const m=mesh(st,new THREE.CylinderGeometry(1.3*s,1.3*s,.4*s,20),c,x,4.6*s,z);m.rotation.x=Math.PI/2;[.9,.5].forEach(r=>mesh(st,new THREE.TorusGeometry(r*s,.1*s,6,20),'#ffffff',x,4.6*s,z+.22*s));A.solid(x,z,.2,.2);};[[-26,-26],[-14,-27],[14,-27],[26,-26],[-27,2],[27,2],[-27,28],[27,28],[-9,29],[9,29]].forEach(([x,z],i)=>lolly(x,z,1+(i%3)*.25,P5[i%5]));
  const cane=(x,z,s)=>{for(let i=0;i<8;i++)cyl(st,.28,.28,.6,i%2?'#ffffff':'#e8213c',x,.4+i*.6,z);const t=mesh(st,new THREE.TorusGeometry(.9,.28,8,14,Math.PI),'#e8213c',x+s*.9,4.9,z);A.solid(x,z,.2,.2);};cane(-5.4,-24,1);cane(5.4,-24,-1);
  /* בתי ממתקים */ const cup=(x,z,c)=>{mesh(st,new THREE.CylinderGeometry(4.6,3.5,4.6,16),'#c98d5b',x,2.4,z);for(let i=0;i<4;i++)mesh(st,new THREE.SphereGeometry(4.9-i*1.15,18,10),c,x,5.3+i*1.5,z).scale.y=.42;sph(st,.9,'#e8213c',x,11,z);for(let i=0;i<22;i++){const a=i*2.4,r=1.4+(i%5)*.7;sph(st,.2,PAL[i%6],x+Math.cos(a)*r,9.7-r*1.02,z+Math.sin(a)*r);}box(st,1.9,2.9,.3,'#7a3b1c',x,1.55,z-4.1);bwin(st,x-2.2,2.3,z-3.7,1,1.1,'#ffdf9a',1);bwin(st,x+2.2,2.3,z-3.7,1,1.1,'#ffdf9a',1);A.solid(x,z,8,8,9);A.spot(x,z-5.6,2,'🧁 לטעום קאפקייק',()=>{showEmote(0,'🧁');toast('ממממ... מתוק!');beep(900);});};cup(-17,-12,'#ff8fc0');cup(17,-12,'#8fe0d0');cup(-17,15,'#c8a8ff');
  box(st,12,6,9,'#b8743c',16,3.1,16);prism(st,13.6,5,10.4,'#8a4a24',16,6,16);for(let i=0;i<12;i++){sph(st,.45,PAL[i%6],9.6+i*1.17,6,10.7);}box(st,2.2,3.4,.3,'#fff0f6',16,1.8,11.4);[-3.6,3.6].forEach(x=>bwin(st,16+x,2.9,11.45,1.7,1.7,'#ffdf9a',1,'#ff8fc0'));A.solid(16,16,12,9,9);sign(g,'בית עוגיות זנגוויל',16,12.6,12,'#c2417f',6);
  /* נהר שוקולד ומזרקה */ cyl(st,4.6,4.8,.8,'#fff0e0',0,.5,4);disc(st,4.2,gl('#7a3f1c'),0,.93,4);cyl(st,.5,.8,3,'#7a3f1c',0,2,4);cyl(st,2.2,.6,.5,'#8a4a24',0,3.3,4);disc(st,2.1,gl('#9a5a2c'),0,3.57,4);A.solid(0,4,8.4,8.4);for(let i=0;i<14;i++){const b=sph(g,.2,gl('#7a3f1c'),0,1,4);A.anim(t=>{const u=(t*.6+i/14)%1,a=i*1.8;b.position.set(Math.cos(a)*(2+u),3.5-u*u*2.8,4+Math.sin(a)*(2+u));});}A.spot(0,11,2.4,'🍫 לטבול תות בשוקולד',()=>{showEmote(0,'🍓');toast('יאמי! 🍫');beep(980);});
  for(let i=0;i<16;i++){const x=(rndB()-.5)*54,z=-22+rndB()*48;if(!solids.some(s=>d.x+x>s[0]-1&&d.x+x<s[1]+1&&d.z+z>s[2]-1&&d.z+z<s[3]+1)){const m=mesh(st,new THREE.SphereGeometry(.7,12,6,0,Math.PI*2,0,Math.PI/2),P5[i%5],x,.12,z);}}A.bed(-10,-27);A.bed(10,-21);A.bed(0,24);},
 dino(A){const {st,g,d}=A;
  /* הר געש */ mesh(st,new THREE.CylinderGeometry(3,11,13,14),'#7a5a4a',0,6.6,5);mesh(st,new THREE.CylinderGeometry(2.6,2.6,.3,14),gl('#ff6b1a'),0,13.05,5);for(let i=0;i<5;i++){const a=i*1.3;const l=box(st,.9,13.5,.3,gl('#ff8a2a'),Math.cos(a)*6.9,6.7,5+Math.sin(a)*6.9);l.rotation.set(0,-a+Math.PI/2,0);l.rotateX(-.55);}A.solid(0,5,17,17,11);for(let i=0;i<9;i++){const s=sph(g,1,new THREE.MeshBasicMaterial({color:'#8a8088',transparent:true,opacity:.6}),0,14,5);A.anim(t=>{const u=(t*.14+i/9)%1;s.position.set(Math.sin(i*3)*u*4,13.5+u*12,5+Math.cos(i*5)*u*3);s.scale.setScalar(.7+u*2.4);s.material.opacity=.6*(1-u);});}
  const long=(c)=>{const q=new THREE.Group();sph(q,2.2,c,0,3.9,0).scale.set(1,.9,1.6);[-1.1,1.1].forEach(x=>[-1.8,1.8].forEach(z=>cyl(q,.55,.6,3,c,x,1.5,z)));for(let i=0;i<6;i++)sph(q,.9-i*.13,c,0,3.9-i*.35,-3.2-i*.95);const n=new THREE.Group();n.position.set(0,4.6,2.6);for(let i=0;i<8;i++)sph(n,.8-i*.045,c,0,i*.85,i*.34);const h=sph(n,.75,c,0,7,3.2);h.scale.z=1.5;[-.45,.45].forEach(x=>{sph(n,.17,'#ffffff',x,7.35,3.5);sph(n,.1,'#1a1a22',x*1.15,7.38,3.62);});bake(n);const b=new THREE.Group();[...q.children].forEach(c=>b.add(c));bake(b);q.add(b,n);q.userData.n=n;return q;};
  const rex=c=>{const q=new THREE.Group(),b=new THREE.Group();sph(b,1.6,c,0,4,0).scale.set(.85,1.15,1.2);[-.8,.8].forEach(x=>{cyl(b,.6,.4,2.4,c,x,1.9,0);box(b,.8,.4,1.5,c,x,.3,.35);});for(let i=0;i<6;i++)sph(b,1-i*.15,c,0,3.5-i*.18,-1.6-i*.85);[-.9,.9].forEach(x=>{const a=cyl(b,.14,.12,.8,c,x,4.4,1.6);a.rotation.x=1;});bake(b);const n=new THREE.Group();n.position.set(0,5.4,1);sph(n,.95,c,0,.2,.1);box(n,1.5,1,2.3,c,0,1,1.3);const j=box(n,1.3,.35,2,c,0,.25,1.3);for(let i=0;i<6;i++)[-.6,.6].forEach(x=>cone(n,.1,.3,'#ffffff',x,.48,.6+i*.3).rotation.x=Math.PI);[-.6,.6].forEach(x=>{sph(n,.2,'#ffffff',x,1.5,1);sph(n,.11,'#1a1a22',x*1.15,1.52,1.12);});bake(n);q.add(b,n);q.userData.n=n;return q;};
  const tri=c=>{const q=new THREE.Group(),b=new THREE.Group();sph(b,1.8,c,0,2.3,0).scale.set(.95,.85,1.45);[-.9,.9].forEach(x=>[-1.4,1.4].forEach(z=>cyl(b,.42,.45,1.8,c,x,.9,z)));for(let i=0;i<4;i++)sph(b,.6-i*.13,c,0,2-i*.2,-2.6-i*.6);bake(b);const n=new THREE.Group();n.position.set(0,2.6,2.4);const f=mesh(n,new THREE.CylinderGeometry(1.8,1.8,.25,16),'#ff9d3d',0,.7,0);f.rotation.x=Math.PI/2-.3;sph(n,.95,c,0,0,.7).scale.z=1.3;[[-.6,.8,1],[.6,.8,1],[0,.2,2]].forEach(([x,y,z])=>{const h=cone(n,.16,1.2,'#fff4e0',x,y,z+.2);h.rotation.x=1;});[-.6,.6].forEach(x=>{sph(n,.17,'#ffffff',x,.35,1.3);sph(n,.09,'#1a1a22',x*1.1,.36,1.44);});bake(n);q.add(b,n);q.userData.n=n;return q;};
  [[long('#5fb86a'),-20,-14,.6,'ברכיוזאורוס','ארוך צוואר, אכל עלים מצמרות העצים'],[rex('#c8703a'),19,-15,-.5,'טירנוזאורוס','הטי רקס היה טורף ענק עם ידיים קטנטנות'],[tri('#6f8fe8'),-20,10,1,'טריצרטופס','שלוש קרניים וצווארון גדול להגנה'],[tri('#c86ab0'),20,10,-1.2,'טריצרטופס ורוד','הוא היה צמחוני ואהב שיחים'],[long('#8a6bff'),14,25,-1.9,'דיפלודוקוס','הזנב שלו היה ארוך כמו שוט'],[rex('#3fa8a0'),-15,26,2.2,'אלוזאורוס','רץ מהר על שתי רגליים']].forEach(([m,x,z,r,n,f],i)=>{m.position.set(x,.1,z);m.rotation.y=r;g.add(m);let roar=0;A.solid(x,z,3.6,4.4);A.anim(t=>{roar=Math.max(0,roar-.012);const q=m.userData.n;q.rotation.x=Math.sin(t*.8+i)*.1-roar*.5;q.rotation.y=Math.sin(t*.5+i*2)*.25;m.position.y=.1+Math.abs(Math.sin(t*14))*roar*.25;});A.spot(x,z+(z>20?-4.6:4.8),3.2,'🦖 '+n,()=>{roar=1;tone(70,1);setTimeout(()=>tone(55,1),250);toast(n+': '+f);});});
  for(let i=0;i<9;i++){const a=i*.7+.3,x=Math.cos(a)*27,z=2+Math.sin(a)*26;if(z<-22&&Math.abs(x)<8)continue;cyl(st,.35,.5,6,'#8a6238',x,3,z);for(let k=0;k<7;k++){const b=k*.9,l=sph(st,1.5,'#3fa84a',x+Math.cos(b)*1.5,6.1,z+Math.sin(b)*1.5);l.scale.set(1.4,.14,.5);l.rotation.y=-b;}A.solid(x,z,.3,.3);}
  [[-6,-22],[7,-20]].forEach(([x,z])=>{cyl(st,1.5,1.2,.6,'#a8803a',x,.35,z);[0,1,2].forEach(k=>{const e=sph(st,.5,['#fff4e0','#c8f0d8','#ffe0c8'][k],x+Math.cos(k*2.1)*.6,.9,z+Math.sin(k*2.1)*.6);e.scale.y=1.35;});});A.bed(-8,-28);A.bed(10,-28);A.bed(0,30);}};
function yardBall(g){const m=yardMesh('ball');m.scale.setScalar(1.7);m.position.y=-.68;const k=new THREE.Group();k.add(m);bake(k);g.add(k);}
/* ---------- cars and people going around the blocks ---------- */
function cityLoops(){const K=['car','taxi','bus','car','van','car'],C=['#3d8bff','#ffc21a','#e8413c','#3fbf5f','#fff0f6','#ff7eb6','#8a6bff','#ff9d3d'];
 const lane=roundRect(BX/2-1.95,BZ/2-1.95,3),pave=roundRect(31.2,34.1,1.5),cars=[];(lite?[0,2,5,13,18]:[0,1,2,3,5,6,8,11,12,14,17,19]).forEach((bi,q)=>{for(let j=0;j<(lite?1:2);j++){const m=roadCar(K[(q+j*2)%6],C[(q*2+j*3)%8]);scene.add(m);cars.push({m,d:DIST[bi],bi,s:j*lane.length/2+q*11,v:0,max:7+(q%3)*1.5});}});let lt=0;
 const put=(m,d,path,s,car)=>{const n=path.length,i=Math.floor(s)%n,a=path[i],b=path[(i+1)%n],f=s-Math.floor(s),c=path[(i+3)%n];m.position.set(d.x+a.x+(b.x-a.x)*f,car?0:.1,d.z+a.y+(b.y-a.y)*f);const r=car?-Math.atan2(c.y-a.y,c.x-a.x):Math.atan2(c.x-a.x,c.y-a.y);m.rotation.y=r;return Math.atan2(c.y-a.y,c.x-a.x);};
 anims.push(t=>{const dt=Math.max(0,Math.min(.05,t-lt));lt=t;const ps=[me.position,...[...ghosts.values()].map(o=>o.g.position)];cars.forEach(c=>{const near=Math.hypot(c.m.position.x-me.position.x,c.m.position.z-me.position.z)<110;c.m.visible=near;let gap=40;const h=put(c.m,c.d,lane,c.s,1),hx=Math.cos(h),hz=Math.sin(h);if(near)ps.forEach(p=>{if(p.y>3)return;const dx=p.x-c.m.position.x,dz=p.z-c.m.position.z,f=dx*hx+dz*hz,l=Math.abs(-dx*hz+dz*hx);if(f>-.5&&f<14&&l<1.9)gap=Math.min(gap,f-4.4);});cars.forEach(o=>{if(o!==c&&o.bi===c.bi){const q=((o.s-c.s)%lane.length+lane.length)%lane.length;gap=Math.min(gap,q-8);}});const w=Math.max(0,Math.min(c.max,gap*1.5));c.v+=Math.max(-26*dt,Math.min(6*dt,w-c.v));if(gap<=.05)c.v=0;c.s=(c.s+c.v*dt)%lane.length;});});
 const ppl=[];(lite?[1,3,6,13]:DIST.map(d=>d.i)).forEach((bi,i)=>{const v=person(CHARS[(i*3+2)%CHARS.length].skin);v.visible=false;v.traverse(m=>m.castShadow=false);scene.add(v);ppl.push({v,d:DIST[bi],s:i*37%pave.length,w:0,wave:0,seen:false});});let lp=0;
 anims.push(t=>{const dt=Math.max(0,Math.min(.05,t-lp));lp=t;ppl.forEach(p=>{const a=pave[Math.floor(p.s)%pave.length],r=Math.hypot(p.d.x+a.x-me.position.x,p.d.z+a.y-me.position.z);p.v.visible=r<60;const L=p.v.userData.legs,A=p.v.userData.arms;if(r<3.2&&!p.seen&&!driving){p.seen=true;p.wave=2.4;}if(r>9)p.seen=false;if(p.wave>0){p.wave-=dt;p.v.rotation.y=Math.atan2(me.position.x-p.v.position.x,me.position.z-p.v.position.z);L[0].rotation.x=L[1].rotation.x=A[0].rotation.x=A[1].rotation.x=0;A[1].rotation.z=2.5+Math.sin(t*10)*.35;if(p.wave<=0)A[1].rotation.z=.1;return;}p.s=(p.s+dt*2.2)%pave.length;if(!p.v.visible)return;put(p.v,p.d,pave,p.s,0);p.w+=dt*7;const q=Math.sin(p.w)*.5;L[0].rotation.x=q;L[1].rotation.x=-q;A[0].rotation.x=-q;A[1].rotation.x=q;});});}
/* ---------- bus, map, passport ---------- */
function travel(i){close();hub='city';const go=()=>{const q=i<0?[-34,-4]:[stopOf(DIST[i])[0]+4,stopOf(DIST[i])[1]];stand();ride=null;me.position.set(q[0],0,q[1]+.6);if(pet)pet.position.copy(me.position);yaw=i<0?0:Math.PI;camSnap=true;curKey=null;beep(560);toast('🚌 הגענו: '+(i<0?'הרחוב הראשי':DIST[i].n));};if(place!=='city')goto('city',place);go();}
function stopsRow(p){const r=el('div',null,p,'row');btn(r,'🎬 הרחוב הראשי',()=>travel(-1));DIST.forEach((d,i)=>btn(r,d.e+' '+d.n+((S.zones||[]).includes(d.k)?' ✓':''),()=>travel(i)));}
function busPanel(){const p=panel('🚌 לאן נוסעים?');el('p','האוטובוס בחינם ומגיע מיד. ביקרת ב־'+(S.zones||[]).length+' מתוך '+DIST.length+' אזורים.',p);stopsRow(p);}
let mapPic=null;const MS=2,MX=x=>(x+190)*MS,MZ=z=>(z+26)*MS;
function cityMap(){if(mapPic)return mapPic;const c=mapPic=document.createElement('canvas');c.width=380*MS;c.height=(SOUTH+32)*MS;const g=c.getContext('2d');const rect=(x1,x2,z1,z2,f)=>{g.fillStyle=f;g.fillRect(MX(x1),MZ(z1),(x2-x1)*MS,(z2-z1)*MS);};rect(-190,190,-26,SOUTH+6,'#8fd06a');rect(-190,190,304,SOUTH+6,'#a884dc');rect(-190,190,30,50,'#4fb4e0');rect(-190,190,-26,-21,'#4fb4e0');rect(-190,190,-4,4,'#4a4a55');[-150,-75,0,75,150].forEach((x,i)=>rect(x-4,x+4,i%2?58:0,SOUTH-8,'#4a4a55'));ROWN.forEach(r=>rect(-154,154,BTOP+r*BZ-4,BTOP+r*BZ+4,'#4a4a55'));[[-16,-14,'#ff8fc0'],[16,-14,'#8fb4e0'],[-16,14,'#ffd45e'],[42,-10,'#c8a8ff'],[-42,-10,'#ff9a6a'],[-39,13,'#e85a5a'],[40,13,'#a8e4f0'],[-68,-12,'#ff5fae'],[68,-12,'#8a6bff'],[-81,-10,'#bfe0ff'],[-95,-10,'#b8e0a0'],[-112,-10,'#2f7d3a'],[112,-10,'#3a2458'],[95,-10,'#38d6c0'],[80,-10,'#ffd45e'],[-80,13,'#ffc4de'],[-62,13,'#c98d5b'],[55,13,'#c84a6a'],[80,13,'#d8b86a'],[94,13,'#a8102e']].forEach(([x,z,f])=>rect(x-5,x+5,z-4,z+4,f));
 g.textAlign='center';g.textBaseline='middle';DIST.forEach(d=>{rect(d.x-33,d.x+33,d.z-35.5,d.z+35.5,'#fff6ea');rect(d.x-31,d.x+31,d.z-33.5,d.z+33.5,d.c);g.font='52px Arial';g.fillText(d.e,MX(d.x),MZ(d.z-8));g.fillStyle='#2a0f3d';g.direction='rtl';const w=d.n.split(' ');g.font='900 21px Rubik,Arial';if(d.n.length>10){g.fillText(w[0],MX(d.x),MZ(d.z+12));g.fillText(w.slice(1).join(' '),MX(d.x),MZ(d.z+24));}else g.fillText(d.n,MX(d.x),MZ(d.z+15));});return c;}
function dots(g,f){ghosts.forEach(o=>f(o.g.position,'#3d8bff',6));f(me.position,'#ff2a6a',8);}
const mapOld=$('bMap').onclick;$('bMap').onclick=()=>{mapOld();const p=$('panel'),h=p.querySelector('h2');const w=document.createElement('div');h.after(w);if(place==='city'){const c=document.createElement('canvas');c.id='bigMap';const m=cityMap();c.width=m.width;c.height=m.height;w.append(c);const g=c.getContext('2d');const dr=()=>{if(!c.isConnected)return;g.drawImage(m,0,0);dots(g,(q,f,r)=>{g.fillStyle=f;g.strokeStyle='#fff';g.lineWidth=4;g.beginPath();g.arc(MX(q.x),MZ(q.z),r*1.5,0,7);g.fill();g.stroke();});setTimeout(dr,400);};dr();el('p','🔴 זה אני. 🔵 אלה החברים. לוחצים על אזור במפה כדי לנסוע לשם באוטובוס.',w);c.onclick=e=>{const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*380-190,z=(e.clientY-b.top)/b.height*(SOUTH+32)-26;const i=DIST.findIndex(d=>Math.abs(x-d.x)<36&&Math.abs(z-d.z)<39);if(i>=0)travel(i);else if(z<30)travel(-1);};}el('h3','🚌 אזורי העיר',w);stopsRow(w);el('h3','מקומות להיכנס אליהם',w);};
const mini=el('canvas',null,app);mini.id='mini';mini.width=mini.height=168;mini.setAttribute('aria-label','מפת העיר');mini.onclick=()=>$('bMap').onclick();let miniL=0;
function bigTick(){const on=place==='city'&&!gateOpen();if(mini.hidden===on)mini.hidden=!on;if(!on)return;const n=nowS();if(n-miniL<.12)return;miniL=n;const g=mini.getContext('2d'),p=me.position,k=.62;g.save();g.clearRect(0,0,168,168);g.beginPath();g.arc(84,84,80,0,7);g.clip();g.fillStyle='#8fd06a';g.fillRect(0,0,168,168);g.translate(84,84);g.scale(k,k);g.drawImage(cityMap(),-MX(p.x),-MZ(p.z));dots(g,(q,f,r)=>{g.fillStyle=f;g.beginPath();g.arc((q.x-p.x)*MS,(q.z-p.z)*MS,r*1.4,0,7);g.fill();});g.rotate(-me.rotation.y+Math.PI);g.fillStyle='#ff2a6a';g.beginPath();g.moveTo(0,-30);g.lineTo(12,-8);g.lineTo(-12,-8);g.fill();g.restore();g.strokeStyle='#2a0f3d';g.lineWidth=7;g.beginPath();g.arc(84,84,80,0,7);g.stroke();
 if(ride)return;const d=DIST.find(d=>Math.abs(p.x-d.x)<34&&Math.abs(p.z-d.z)<36);if(d&&!(S.zones||[]).includes(d.k)){S.zones=(S.zones||[]).concat(d.k);S.money+=2;if(S.zones.length>=DIST.length){S.money+=20;toast('🧭 גילית את כל העיר! קיבלת 20 מונים');}else toast(d.e+' אזור חדש: '+d.n+'! +2 מונים ('+S.zones.length+' מתוך '+DIST.length+')');beep(1040);save();hud();}
 if(S.big!==2&&!gateOpen()&&$('panel').hidden){S.big=2;save();ask('big','🙃 נפתח הצד המוזר! מדרום לעיר מחכים 8 אזורים משונים במיוחד',[['🗺️ להראות לי',()=>$('bMap').onclick()],['לטייל לבד',()=>{}]],90);}}
/* ---------- jobs all over the city ---------- */
function jobSpots(){const s=me.position.z<40;return s?PLACES.filter(a=>DOORS[a]).map(a=>({n:NAMES[a],x:DOORS[a][0],z:DOORS[a][1],rz:DOORS[a][1]<0?-3:3,zz:DOORS[a][1]<0?-5:5})):DIST.map(d=>({n:d.n,x:d.x-4,z:d.z-BZ/2+6,rz:d.z-BZ/2+2.2,zz:d.z-BZ/2+5.6}));}
const far2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
STARS.push([-127,125],[-62,84],[-9.5,97],[140,76],[-84,212],[-37.5,196],[65,207],[86,183],[-140,290],[-8,234],[65,296],[85,292]);
/* ---------- the strange side: eight odd districts, body changes, a giant cat and odd events ---------- */
const oddTree=(g,x,z,s=1)=>{post(g,.16*s,2.6*s,'#5a4a8a',x,1.3*s,z);['#8a5fe0','#38c8c0','#ff7ec8'].forEach((c,i)=>sph(g,(1.15-i*.28)*s,c,x+Math.sin(i*2+x)*.25*s,(2.7+i*1.05)*s,z+Math.cos(i*2+x)*.25*s));};
// שינויי גוף: G ענק, S קטנטן, F הפוך, D ברווז
const FXN={G:['🦶 ענקים',2.6],S:['🐜 קטנטנים',.35],F:['🙃 הפוכים',1],D:['🦆 ברווז',1]};let bfx='',bfxT=0;
function duckModel(c='#ffd42a'){const q=new THREE.Group();sph(q,1.1,c,0,1,0).scale.set(1,.85,1.25);sph(q,.75,c,0,2.2,.65);const b=sph(q,.36,'#ff8a1a',0,2.1,1.4);b.scale.set(1.2,.45,1.2);[-.32,.32].forEach(x=>{sph(q,.15,'#ffffff',x,2.45,1.24);sph(q,.09,'#14101c',x,2.47,1.35);});[-1,1].forEach(s=>{const w=sph(q,.6,c,s*1,1.1,-.1);w.scale.set(.35,.6,1.1);});cone(q,.45,.8,c,0,1.4,-1.35).rotation.x=-.9;return bake(q);}
function fxOn(o,host,av,tagS,f,hide){const k=FXN[f]?f:'';if(k==='D'){if(!o.duck||o.duck.parent!==host){o.duck=duckModel();host.add(o.duck);}o.duck.visible=!hide;}else if(o.duck)o.duck.visible=false;
 const s=k==='D'?.001:k?FXN[k][1]:1;av.scale.setScalar(s);av.rotation.z=k==='F'?Math.PI:0;av.position.y=k==='F'?3.5:0;if(tagS)tagS.position.y=k==='G'?9.6:k==='S'?1.9:3.85;}
function setFx(f,secs=60){if(driving){toast('קודם יוצאים מהמכונית');return;}bfx=f;bfxT=nowS()+secs;curKey=null;beep(f==='S'?1200:f==='G'?180:700);toast(f?'וואו! עכשיו אתם '+FXN[f][0]+' לדקה אחת!':'חזרתם לגודל הרגיל');}
const fxMe={};function fxTick(){if(bfx&&(nowS()>bfxT||place!=='city')){bfx='';curKey=null;if(place==='city')toast('פוף! חזרתם להיות רגילים');}fxOn(fxMe,me,avatar,myTag,bfx,driving);ghosts.forEach(o=>{if(o.av)fxOn(o,o.g,o.av,o.g.children[0]&&o.g.children[0].isSprite?o.g.children[0]:null,o.f[0]==='d'?'':o.to&&o.to.x8,false);});}
const fxK=()=>bfx==='G'?2.3:bfx==='S'?.4:1,fxD=()=>bfx==='G'?1.7:bfx==='S'?.45:1;
const inD=d=>Math.abs(me.position.x-d.x)<33&&Math.abs(me.position.z-d.z)<36;
const pick1=a=>a[Math.random()*a.length|0];
const cow=()=>beast(SAF.find(a=>a.n==='פרה'));
function sock(c,c2){const q=new THREE.Group();cyl(q,.55,.55,1.9,c,0,1.5,0);cyl(q,.62,.62,.4,c2,0,2.45,0);cyl(q,.57,.57,.3,c2,0,1.5,0);sph(q,.62,c2,0,.55,0);const f=sph(q,.58,c,0,.5,.75);f.scale.z=1.5;sph(q,.5,c2,0,.48,1.4);return q;}
function alien(c){const q=new THREE.Group();cyl(q,.35,.7,1.5,c,0,.95,0);sph(q,.95,c,0,2.3,0).scale.set(1.15,.9,1);[-.55,0,.55].forEach((x,i)=>{sph(q,.27,'#ffffff',x,2.45+(i===1?.25:0),.8);sph(q,.14,'#14101c',x,2.45+(i===1?.25:0),1.02);});[-.4,.4].forEach(x=>{post(q,.04,.9,c,x,3.4,0);sph(q,.16,gl('#fff27a'),x,3.9,0);});[-.75,.75].forEach(x=>{const a=post(q,.1,1,c,x,1.3,.1);a.rotation.z=x>0?.7:-.7;});return bake(q);}
function saucer(c){const q=new THREE.Group();const b=sph(q,4,c,0,0,0);b.scale.y=.26;const d=mesh(q,new THREE.SphereGeometry(1.9,16,10),std({color:'#9af0ff',roughness:.1,metalness:.3,transparent:true,opacity:.55}),0,.8,0);d.castShadow=false;for(let i=0;i<10;i++){const a=i*Math.PI/5;sph(q,.24,gl(PAL[i%6]),Math.cos(a)*3.5,-.2,Math.sin(a)*3.5);}cyl(q,1.3,1,.4,'#5a5a72',0,-1.05,0);return bake(q);}
const GIB=[['בליפ בלופ זזזופ','איפה השירותים?'],['גלורפ גלורפ!','אהבתי את הנעליים שלך'],['פיפ פופ פאפ','אצלנו בירח הפיצה מרובעת'],['זווינג?','אפשר סלפי?'],['נורפ נורפ','הגעתי לכאן בטעות, ה-GPS התבלבל'],['שלופידופ','הפרה הזאת היא המנהלת שלי']];
const DOORSAY=['מאחורי הדלת הייתה... עוד דלת 🚪','פתחתם, וכבשה אמרה: תפוס! 🐑','מאחורי הדלת עמד מישהו שנראה בדיוק כמוכם, ואמר סליחה','מצאתם את הגרב שאבדה בשנה שעברה 🧦','אין כאן כלום. אפילו לכלום אין כאן כלום'];
Object.assign(MAKEB,{
 flip(A){const {st,g,d}=A,C=[['#ffb0d8','#5b35b0'],['#a8f0e0','#c2417f'],['#ffe08a','#2b6fd0'],['#c8b0ff','#e8703a'],['#9ad8ff','#8a3b9a'],['#ffc0a0','#2f7d3a']];
  const turn=(y,x,z,f)=>{const q=new THREE.Group();q.position.set(x,y,z);q.rotation.z=Math.PI;st.add(q);f(q);};
  [[-21,-16,0],[21,-16,0],[-21,3,Math.PI],[21,3,Math.PI],[-20,25,0],[20,25,0]].forEach(([x,z,r],i)=>{turn(8.7,x,z,q=>houseBig({st:q,solid(){}},0,0,r?0:Math.PI,...C[i],9,6,7));A.solid(x,z,4,7,9);});
  [[-10,-22],[10,-22],[-11,8],[11,8],[-8,28],[8,28]].forEach(([x,z],i)=>{const s=1.1+i%3*.15;turn(4.1*s,x,z,q=>blockish(q,0,0,s));A.solid(x,z,.4,.4);});
  turn(2.9,-9,-6,q=>{const c=roadCar('car','#ff5fae');q.add(c);c.rotation.y=.5;});A.solid(-9,-6,3.6,3);turn(3.9,9,-6,q=>{post(q,.09,3.6,'#2c2c38',0,1.8,0);sph(q,.3,gl('#ffe2a0'),0,3.8,0);box(q,2,.12,.7,'#a8703c',1.6,.9,0);[-.8,.8].forEach(k=>box(q,.12,.9,.6,'#3a3a46',1.6+k,.45,0));});
  /* כביש על התקרה, ואנשים שהולכים עליו הפוך */ box(st,50,.5,6,'#3a3a46',0,13.4,14);for(let x=-23;x<25;x+=5)box(st,2.2,.06,.25,gl('#f3e9c0'),x,13.12,14);[-25,25].forEach(x=>[11.6,16.4].forEach(z=>{post(st,.3,13.2,'#8a6bff',x,6.6,z);A.solid(x,z,.5,.5);}));
  [0,1,2].forEach(i=>{const w=new THREE.Group(),v=person(CHARS[(i*4+1)%CHARS.length].skin);v.traverse(m=>m.castShadow=false);w.rotation.z=Math.PI;w.add(v);g.add(w);A.anim(t=>{const u=t*(1.6+i*.3)+i*17,k=u%88,f=k<44;w.position.set(f?-22+k:66-k,13.1,12.6+i*1.4);v.rotation.y=f?-Math.PI/2:Math.PI/2;const s=Math.sin(t*7+i)*.5,L=v.userData.legs,R=v.userData.arms;L[0].rotation.x=s;L[1].rotation.x=-s;R[0].rotation.x=-s;R[1].rotation.x=s;});});
  cyl(st,2.2,2.5,.3,'#8a6bff',0,.25,-3);const ar=new THREE.Group();g.add(ar);ar.position.set(0,3,-3);mesh(ar,new THREE.TorusGeometry(1.6,.2,8,22,Math.PI*1.6),gl('#ff5fae'),0,0,0);cone(ar,.5,1,gl('#ff5fae'),1.6,-.3,0).rotation.z=Math.PI;bake(ar);A.anim(t=>{ar.rotation.z=-t*1.4;});A.spot(0,-3,3,'🙃 להתהפך',()=>setFx('F'));A.bench(-5,-14);A.bed(5,-14);A.bed(0,22);},
 giants(A){const {st,g,d}=A,W='#ffffff';
  /* שולחן ענק וכיסא */ box(st,24,1,15,'#c98d5b',-8,13,10);[[-18.5,4],[2.5,4],[-18.5,16],[2.5,16]].forEach(([x,z])=>{box(st,1.6,12.6,1.6,'#a8703c',x,6.4,z);A.solid(x,z,1.6,1.6);});box(st,9,1,9,'#ff8fc0',-8,7.6,25.5);box(st,9,9,1,'#ff8fc0',-8,12,29.6);[[-12,21.6],[-4,21.6],[-12,29.4],[-4,29.4]].forEach(([x,z])=>{box(st,1,7.2,1,'#c2417f',x,3.7,z);A.solid(x,z,1,1);});
  cyl(st,5,5,2.4,'#fff0f6',-12,14.8,10);cyl(st,5.1,5.1,.8,'#ff5fae',-12,16.2,10);for(let i=0;i<6;i++){const a=i*1.05;post(st,.2,1.6,PAL[i],-12+Math.cos(a)*3.4,17.3,10+Math.sin(a)*3.4);sph(st,.3,gl('#ffb02a'),-12+Math.cos(a)*3.4,18.3,10+Math.sin(a)*3.4);}cyl(st,2,1.6,4,'#7fd8ff',-1,15.6,8);
  /* עיפרון, קוביית משחק, גבינה, נעל */ const pn=new THREE.Group();pn.position.set(19,1.3,-19);pn.rotation.set(0,.35,Math.PI/2);st.add(pn);mesh(pn,new THREE.CylinderGeometry(1.2,1.2,13,6),'#ffc21a',0,0,0);mesh(pn,new THREE.CylinderGeometry(0,1.2,2.6,6),'#f0d0a0',0,7.8,0);cone(pn,.45,1,'#2a2a34',0,8.7,0);cyl(pn,1.25,1.25,1.4,'#ff8fc0',0,-7.2,0);A.solid(18,-18.5,15,7);
  rbox(st,5,5,5,W,22,2.6,0,.5);[[22,0]].forEach(([x,z])=>{[[-1.2,-1.2],[0,0],[1.2,1.2],[-1.2,1.2],[1.2,-1.2]].forEach(([a,b])=>{const m=mesh(st,new THREE.CylinderGeometry(.48,.48,.1,14),'#e8213c',x+a,2.6+b,z-2.52);m.rotation.x=Math.PI/2;});cyl(st,.8,.8,.1,'#e8213c',x,5.12,z);});A.solid(22,0,5,5);
  const ch=prism(st,8,6,6,'#ffd23a',19,.1,17);ch.receiveShadow=true;[[17.5,1.4],[20.4,1.6],[19,3.4]].forEach(([x,y],i)=>{const m=mesh(st,new THREE.CylinderGeometry(.6+i*.1,.6+i*.1,.12,14),'#d89a10',x,y,13.98);m.rotation.x=Math.PI/2;});A.solid(19,17,8,6);
  const sh=sph(st,3,'#e8413c',-22,2,-16);sh.scale.set(1,.75,1.9);cyl(st,2.2,2.6,4.4,'#e8413c',-22,3.6,-19.4);cyl(st,2.5,2.5,.8,W,-22,5.8,-19.4);box(st,5.6,.9,11,W,-22,.5,-16.6);[-17.4,-15.6,-13.8].forEach(z=>box(st,2.6,.3,.35,W,-22,4.3-Math.abs(z+17.4)*.16,z));A.solid(-22,-16.6,5.8,11);
  /* עיר מיני לענקים */ tileCity(A);
  /* עוגה ושיקוי */ cyl(st,1.5,1.5,1.1,'#fff0f6',-6,.9,-20);cyl(st,1.55,1.55,.35,'#8a6bff',-6,1.6,-20);sph(st,.35,'#e8213c',-6,2,-20);sign(g,'לגדול! 🦶',-6,4.4,-20,'#c2417f',4);A.solid(-6,-20,1.8,1.8);A.spot(-6,-22.4,2.2,'🍰 לטעום ולהפוך לענקים',()=>setFx('G'));
  cyl(st,.7,1.2,1.9,std({color:'#5ee0c8',roughness:.1,metalness:.2}),7,1.1,-20);cyl(st,.35,.35,.9,'#5ee0c8',7,2.4,-20);cyl(st,.42,.42,.4,'#a8703c',7,3,-20);sign(g,'להתכווץ! 🐜',7,4.9,-20,'#2b6fd0',4);A.solid(7,-20,1.6,1.6);A.spot(7,-22.4,2.2,'🧪 לשתות ולהתכווץ',()=>setFx('S'));A.bed(0,-27);A.bed(14,-27);A.bed(26,26);},
 aliens(A){const {st,g,d}=A;[[-18,-16,4],[14,-20,3],[22,8,4.5],[-22,20,3.4],[2,26,2.6]].forEach(([x,z,r])=>{const m=mesh(st,new THREE.TorusGeometry(r,.7,6,20),'#a8a4c8',x,.1,z);m.rotation.x=Math.PI/2;disc(st,r,'#7a7698',x,.16,z);});
  const cr=saucer('#c8ccd8');cr.position.set(-18,1.5,-16);cr.rotation.set(.2,0,.42);st.add(cr);A.solid(-18,-16,7,6);for(let i=0;i<5;i++){const s=sph(g,.6,new THREE.MeshBasicMaterial({color:'#6a6a7a',transparent:true,opacity:.5}),-20,3,-16);A.anim(t=>{const u=(t*.25+i/5)%1;s.position.set(-20+Math.sin(i*3)*u*2,2.6+u*7,-16+u);s.scale.setScalar(.5+u*2);s.material.opacity=.5*(1-u);});}
  [['#6fe06a',-9,-6],['#c88aff',9,-8],['#6fd8ff',16,18],['#ffb04a',-12,12],['#ff8fc8',4,14]].forEach(([c,x,z],i)=>{const a=alien(c);g.add(a);A.solid(x,z,.6,.6);A.anim(t=>{a.position.set(x,.1+Math.abs(Math.sin(t*2.4+i))*.5,z);const n=Math.hypot(me.position.x-d.x-x,me.position.z-d.z-z)<9;a.rotation.y=n?Math.atan2(me.position.x-d.x-x,me.position.z-d.z-z):t*.6+i;a.scale.y=1+Math.sin(t*4.8+i*2)*.06;});A.spot(x,z,3.2,'👽 לדבר עם החייזר',()=>{const q=pick1(GIB);[300,500,420,700].forEach((f,k)=>setTimeout(()=>tone(f+Math.random()*300,.15),k*130));toast('👽 "'+q[0]+'" (תרגום: '+q[1]+')');});});
  /* צלחת שחוטפת פרה */ const u1=saucer('#8a6bff'),cw=cow(),bm=mesh(g,new THREE.CylinderGeometry(1,4,14,18,1,true),new THREE.MeshBasicMaterial({color:'#b8ffb0',transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}),0,7.5,4);bm.castShadow=false;g.add(u1,cw);A.anim(t=>{u1.position.set(0,15.5+Math.sin(t)*.4,4);u1.rotation.y=t;const q=(1-Math.cos(t*.45))/2;cw.position.set(0,.2+q*9.5,4);cw.rotation.y=t*(q>.03?1.2:0);cw.rotation.z=Math.sin(t*2)*.35*q;});A.spot(0,4,3.4,'🐄 להציל את הפרה',()=>{toast(pick1(['מווו! (תודה, אבל נחמד לי כאן)','הפרה אומרת שהנוף מעולה','הפרה ביקשה עוד סיבוב']));tone(140,.9);});
  /* טיול בצלחת */ const u2=saucer('#ff5fae');scene.add(u2);u2.userData.keep=1;const cv=A.ride([[18,2,-4],[18,14,-4],[30,26,-40],[-20,32,-60],[-95,30,-20],[-85,26,60],[-10,28,90],[70,30,70],[90,26,0],[40,20,-20],[18,10,-7],[18,1,-9]],45,'🛸 להיחטף לסיבוב בצלחת מעופפת',18,-8.4,{ufo:1});anims.push(t=>{if(ride&&ride.curve===cv){u2.visible=true;u2.position.set(me.position.x,me.position.y-.4,me.position.z);}else{u2.visible=g.visible;u2.position.set(d.x+18,1.9+Math.sin(t*1.5)*.2,d.z-4);}u2.rotation.y=t*.8;});A.solid(18,-4,5,4);A.bed(-4,-27);A.bed(6,-27);},
 socks(A){const {st,g,d}=A,C=[['#ff5fae','#ffffff'],['#3d8bff','#ffd45e'],['#3fbf5f','#ffffff'],['#ff9d3d','#8a6bff'],['#8a6bff','#5ee0c8'],['#e8413c','#ffd45e']];
  /* מכונת הכביסה הענקית */ rbox(st,13,14,8,'#f4f4fa',0,7.1,14,.4);box(st,12.4,2.2,.2,'#d8dcec',0,12.6,9.95);[-4.6,-3].forEach((x,i)=>{const k=cyl(st,.55,.55,.3,['#ff5fae','#3d8bff'][i],x,12.6,9.8);k.rotation.x=Math.PI/2;});A.solid(0,14,13,8,14);mesh(st,new THREE.TorusGeometry(4,.55,10,32),'#8a8fa8',0,6.2,9.9);const w=mesh(st,new THREE.CircleGeometry(3.9,30),gl('#4a9ad8'),0,6.2,9.93);w.rotation.y=Math.PI;const dr=new THREE.Group();dr.position.set(0,6.2,9.6);g.add(dr);C.forEach((c,i)=>{const s=sock(...c),a=i*1.05;s.scale.setScalar(.6);s.position.set(Math.cos(a)*2.2,Math.sin(a)*2.2,0);s.rotation.z=a;dr.add(s);});bake(dr);A.anim(t=>{dr.rotation.z=-t*2.2;dr.position.x=Math.sin(t*23)*.05;});
  /* חבלי כביסה */ [-27,-4].forEach((z,r)=>{[-26,26].forEach(x=>{post(st,.2,8.6,'#a8703c',x,4.3,z);A.solid(x,z,.4,.4);});box(st,52,.07,.07,'#ffffff',0,8.3,z);for(let i=0;i<11;i++){const s=sock(...C[(i+r*2)%6]);s.position.set(-22.5+i*4.5,5.5,z);s.rotation.y=Math.PI/2;st.add(s);}});
  /* ערימות */ [[-22,12],[22,12],[-20,25],[20,26]].forEach(([x,z],k)=>{for(let i=0;i<12;i++){const s=sock(...C[(i+k)%6]),a=i*1.9;s.position.set(x+Math.cos(a)*2,.2+(i%4)*.5,z+Math.sin(a)*2);s.rotation.set(a,a*2,1.3);st.add(s);}A.solid(x,z,4,4);});
  /* משחק: מוצאים את הזוג */ const show=new THREE.Group();g.add(show);show.position.set(0,15.2,13);let want=0,item=null;const next=()=>{want=(want+1+(Math.random()*5|0))%6;if(item)show.remove(item);item=sock(...C[want]);item.scale.setScalar(1.7);bake(item);show.add(item);};next();A.anim(t=>show.rotation.y=t);sign(g,'איפה הזוג שלי?',0,21.4,13,'#5b35b0',8);
  C.forEach((c,i)=>{const a=Math.PI*(1.08+i*.168),x=Math.cos(a)*19,z=2+Math.sin(a)*-1*0+(i%2?4:-12);const X=-20+i*8,Z=i%2?3:-13;cyl(st,1.5,1.7,.7,'#ffffff',X,.4,Z);const s=sock(...c);bake(s);g.add(s);s.position.set(X,.9,Z);A.anim(t=>{s.rotation.y=t+i;s.position.y=.9+Math.abs(Math.sin(t*2+i))*.3;});A.solid(X,Z,1.6,1.6);A.spot(X,Z,3.2,'🧦 זה הזוג!',()=>{if(i===want){const m=earn('sock',2,10);toast('🧦 יש זוג! הגרב בכתה מהתרגשות'+(m?' +'+moneyTxt(m):''));beep(1040);showEmote(4);next();}else{toast(pick1(['לא, זאת גרב של מישהו אחר','הגרב נעלבה. נסו צבע אחר','כמעט! תסתכלו על הגרב שמעל המכונה']));beep(220);}});});A.bed(-27,2);A.bed(27,2);},
 disco(A){const {st,g,d}=A;const M=[0,1,2,3].map(()=>new THREE.MeshBasicMaterial({color:'#ffffff'}));box(st,31,.3,31,'#2a1640',0,.1,2);for(let i=0;i<10;i++)for(let j=0;j<10;j++)flat(st,2.8,2.8,M[(i*3+j*5+(i*j%3))%4],-13.5+i*3,.28,-11.5+j*3);const K=['#ff5fae','#ffd45e','#5ee0c8','#8a6bff','#3d8bff','#ff9d3d'].map(c=>col(c));A.anim(t=>{const b=t*2|0;M.forEach((m,i)=>m.color.copy(K[(b+i*(1+b%2))%6]));});
  [[-15,-13],[15,-13],[-15,17],[15,17]].forEach(([x,z])=>{post(st,.25,13,'#c8ccd8',x,6.5,z);A.solid(x,z,.5,.5);});[-13,17].forEach(z=>box(st,30.5,.4,.4,'#c8ccd8',0,13,z));[-15,0,15].forEach(x=>box(st,.4,.4,30,'#c8ccd8',x,13,2));const bl=mesh(g,new THREE.SphereGeometry(1.9,16,12),new THREE.MeshStandardMaterial({color:'#f4f4ff',metalness:.7,roughness:.15,flatShading:true,emissive:'#555577'}),0,10.4,2);A.anim(t=>bl.rotation.y=t);[0,1,2,3].forEach(i=>{const q=new THREE.Group();g.add(q);q.position.set(0,10.4,2);const c=mesh(q,new THREE.ConeGeometry(1.7,13,12,1,true),new THREE.MeshBasicMaterial({color:['#ff5fae','#5ee0c8','#ffd45e','#8a6bff'][i],transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}),0,-6.5,0);c.castShadow=false;A.anim(t=>{q.rotation.y=t*.7+i*1.57;q.rotation.z=.75+Math.sin(t+i)*.2;});});
  /* פרות רוקדות */ [[-8,-3],[8,-3],[-9,8],[9,8],[0,12]].forEach(([x,z],i)=>{const c=new THREE.Group(),b=cow();b.rotation.z=1.15;b.position.set(-.3,1.5,0);c.add(b);const h=new THREE.Group();h.rotation.y=0;c.add(h);g.add(c);c.position.set(x,.3,z);A.solid(x,z,1,1);A.anim(t=>{const q=t*4+i*1.3;c.position.y=.3+Math.abs(Math.sin(q))*.7;c.rotation.y=Math.PI/2+Math.sin(q*.5)*.9+(i%2?0:t*.8);c.rotation.z=Math.sin(q)*.14;});});
  /* תרנגול תקליטן */ const dj=new THREE.Group();g.add(dj);dj.position.set(0,1.9,21);sph(dj,1.2,'#ffffff',0,1.2,0);sph(dj,.75,'#ffffff',0,2.7,-.3);cone(dj,.22,.7,'#ff9d3d',0,2.6,-1.2).rotation.x=-Math.PI/2;[-.3,0,.3].forEach(x=>sph(dj,.24,'#e8213c',x*.3,3.4+Math.abs(x)*-.4,-.3+x));box(dj,1.2,.36,.2,'#14101c',0,2.85,-.95);[-.85,.85].forEach(x=>cyl(dj,.35,.35,.3,'#ff5fae',x,2.7,-.3).rotation.z=Math.PI/2);bake(dj);A.anim(t=>{dj.rotation.x=Math.sin(t*8)*.12;});box(st,9,2.2,3,'#5b35b0',0,1.2,19);box(st,8,.3,2.6,'#14101c',0,2.4,19);[-2.4,2.4].forEach(x=>{const r=cyl(g,1,1,.14,'#3a3a46',x,2.65,19);box(r,.9,.16,.14,'#ff5fae',.3,0,0);A.anim(t=>r.rotation.y=t*3);});box(st,7,1.8,4,'#8a6bff',0,.9,22.5);A.solid(0,20.5,9,7);[-9,9].forEach(x=>{box(st,4,7,3.4,'#1f1a2e',x,3.6,21);[2,5].forEach(y=>{const k=cyl(st,1.3,1.3,.2,'#5a5470',x,y,19.25);k.rotation.x=Math.PI/2;});A.solid(x,21,4,3.4);});
  A.spot(0,2,11,'🕺 לרקוד עם הפרות',()=>{music('party');toast('מווו-זיקה! 🐄🎶');});A.spot(0,16,2.4,'🐔 לבקש שיר מהתקליטן',()=>{[520,660,520,780].forEach((f,k)=>setTimeout(()=>tone(f,.16),k*140));toast(pick1(['קוקוריקו רמיקס!','התקליטן אומר: רק שירים של ביצים','קו-קו-קו-קול!']));});A.bench(-22,-20);A.bench(22,-20);A.bed(-24,8);A.bed(24,8);A.bed(-6,-27);},
 eyes(A){const {st,g,d}=A;const eye=(x,z,h,r,c)=>{for(let i=0;i<4;i++)sph(st,.3+r*.12,'#4aa05a',x+Math.sin(i*1.4)*.3,h*i/4,z).scale.y=h/3;const q=new THREE.Group();q.position.set(x,h+r*.7,z);sph(q,r,'#ffffff',0,0,0);const a=sph(q,r*.55,c,0,0,r*.56);a.scale.z=.9;sph(q,r*.3,'#14101c',0,0,r*.86);sph(q,r*.1,gl('#ffffff'),r*.15,r*.16,r*1.1);bake(q);const lid=mesh(q,new THREE.SphereGeometry(r*1.06,14,8,0,Math.PI*2,0,Math.PI/2),'#8a5fe0',0,0,0);lid.rotation.x=-.9;g.add(q);A.solid(x,z,r*.7,r*.7);A.anim(t=>{q.lookAt(me.position.x,me.position.y+2,me.position.z);lid.rotation.x=((t*.5+x*.37+z*.1)%3+3)%3<.09?.9:-.9;});};
  [[-20,-18,3,1.6],[-9,-22,2,1],[10,-20,2.4,1.2],[21,-16,4,2],[-25,-2,2.4,1.2],[25,2,2.6,1.4],[-22,14,5,2.4],[22,18,3.4,1.7],[-10,24,2.4,1.2],[12,27,4.4,2],[0,29,2,1]].forEach(([x,z,h,r],i)=>eye(x,z,h,r,['#3d8bff','#3fbf5f','#c86a2a','#ff5fae'][i%4]));
  /* פה ענק מצחיק */ const mo=sph(st,3,'#e8213c',0,1.6,17);mo.scale.set(1.9,.55,.9);const te=box(st,7,.8,.5,'#ffffff',0,1.9,14.4);te.castShadow=false;const tg2=sph(st,1.4,'#ff8fb0',0,.6,13.4);tg2.scale.set(1.1,.3,1.9);A.solid(0,16.4,10,5);A.spot(0,11,3,'👄 לספר בדיחה לפה הענק',()=>{toast('👄 '+pick1(['חה חה חה! עוד אחת!','את זאת כבר שמעתי מהאף','מה ההבדל בין פיל לפסנתר? על פיל אי אפשר להחליק','בואו קרוב, אני לא נושך. בעצם אין לי גוף']));[220,260,220,260].forEach((f,k)=>setTimeout(()=>tone(f,.18),k*170));});
  /* ברווזים שמתגנבים כשלא מסתכלים */ const du=[[-14,0],[14,-4],[-16,24],[17,10],[4,-10]].map(([x,z],i)=>{const q=duckModel(['#ffd42a','#ff9ad0','#7fd8ff','#a8e878','#ffb04a'][i]);q.scale.setScalar(1.25);g.add(q);q.position.set(x,.1,z);return {q,x,z};});let lt=0;sign(g,'מי מתגנב מאחוריך? 🦆',0,5.6,-20,'#5b35b0',7);
  A.anim(t=>{const dt=Math.max(0,Math.min(.05,t-lt));lt=t;const here=inD(d)&&!ride&&!gateOpen();const px=me.position.x-d.x,pz=me.position.z-d.z;du.forEach(o=>{const p=o.q.position,dx=px-p.x,dz=pz-p.z,r=Math.hypot(dx,dz);const seen=-(dx*Math.sin(me.rotation.y)+dz*Math.cos(me.rotation.y))/(r||1)>.1;if(here&&!seen&&r>1&&t>(o.w||0)){o.q.rotation.y=Math.atan2(dx,dz);p.x+=dx/r*6*dt;p.z+=dz/r*6*dt;p.y=.1+Math.abs(Math.sin(t*12))*.3;if(r<2.6){du.forEach(k=>k.w=Math.max(k.w||0,t+3));o.w=t+12;const m=earn('duck',1,8);toast('🦆 קוואק! הברווז תפס אתכם!'+(m?' +'+moneyTxt(m):''));tone(330,.12);setTimeout(()=>tone(240,.2),130);p.set(o.x,.1,o.z);if(Math.hypot(px-o.x,pz-o.z)<9)p.set(-o.x,.1,o.z);}}else p.y=.1;});});A.bed(-4,-27);A.bed(7,-27);A.bed(-27,25);},
 pasta(A){const {st,g,d}=A,Y='#ffd97a';cyl(st,20,16,2.4,'#ffffff',0,1.2,5).material;cyl(st,18.6,18.6,.2,'#e84a2a',0,2.42,5);A.solid(0,5,36,30);
  for(let i=0;i<(lite?12:26);i++){const a=i*2.4,r=3+(i*1.7)%10,p=[];for(let k=0;k<6;k++)p.push(new THREE.Vector3(Math.cos(a+k*.9)*r,2.8+((i+k*2)%5)*.7+(13-r)*.25,5+Math.sin(a+k*.9)*r));mesh(st,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),26,.42,6,false),i%4?Y:'#ffe9a8',0,0,0);}
  [[-7,5,1,2.2],[6,6,8,2.5],[1,7.4,2,2.6],[-4,5.4,11,2],[10,4.6,0,1.8]].forEach(([x,y,z,r])=>{sph(st,r,'#7a3f24',x,y,z);for(let i=0;i<5;i++)sph(st,.3,'#a85a34',x+Math.cos(i*1.3)*r*.85,y+r*.45,z+Math.sin(i*1.3)*r*.85);});[[-2,8.6,7],[8,7.4,4]].forEach(([x,y,z])=>{[-.6,.6].forEach(k=>{const l=sph(st,1.3,'#2f9e4a',x+k*2,y,z);l.scale.set(1.2,.18,.6);l.rotation.y=k;});});
  /* מזלג מסתובב */ const fk=new THREE.Group();g.add(fk);fk.position.set(-3,6,4);post(fk,.45,15,'#c8ccd8',0,11,0);box(fk,4.4,.7,.6,'#c8ccd8',0,3.6,0);[-1.9,-.65,.65,1.9].forEach(x=>post(fk,.24,4.6,'#c8ccd8',x,1.4,0));[0,1,2,3].forEach(i=>{const m=mesh(fk,new THREE.TorusGeometry(2.5-i*.3,.42,6,20),Y,0,.4+i*.75,0);m.rotation.x=Math.PI/2+(i%2?.16:-.16);});bake(fk);A.anim(t=>fk.rotation.y=t*.9);
  /* מגלשת ספגטי */ A.ride([[16,0,-24],[17,4,-22],[18,11,-16],[16,12,-12],[8,10,-14],[0,7.5,-19],[-9,5,-17],[-15,2.6,-20],[-18,.4,-25]],8,'🍝 לגלוש על ספגטי',16,-25.4);const nd=[[17.6,11,-15.6],[16,11.4,-12],[8,9.4,-14],[0,6.9,-19],[-9,4.4,-17],[-15,2,-20],[-18,.3,-25]].map(p=>new THREE.Vector3(...p));[-.55,0,.55].forEach(k=>mesh(st,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(nd.map(p=>new THREE.Vector3(p.x,p.y-(k?0:.12),p.z+k))),60,.5,7,false),Y,0,0,0));[[16.5,-13,11],[0,-19,6.4],[-9,-17,4]].forEach(([x,z,h])=>post(st,.25,h,'#ffffff',x,h/2,z));for(let i=0;i<8;i++)box(st,2,.25,.6,'#ff8fc0',17,.8+i*1.3,-23+i*.85);
  /* ג'לי קופצני */ [[-24,-12,'#ff4a7a'],[24,-6,'#7ae04a'],[-25,14,'#ffb02a'],[25,20,'#8a6bff'],[-16,28,'#3fc8e8'],[14,29,'#ff8fc8']].forEach(([x,z,c],i)=>{const j=new THREE.Group();g.add(j);j.position.set(x,.1,z);const m=mesh(j,new THREE.CylinderGeometry(1.5,2.1,1.1,18),std({color:c,transparent:true,opacity:.75,roughness:.08,metalness:.1}),0,.55,0);m.castShadow=false;pads.push([d.x+x,d.z+z]);coinAt(d.x+x,6.3,d.z+z);A.anim(t=>{const q=Math.sin(t*6+i)*.1;j.scale.set(1+q,1-q*1.6,1+q);});});
  /* שלג פרמזן */ const N=lite?30:110,im=new THREE.InstancedMesh(new THREE.BoxGeometry(.22,.12,.3),new THREE.MeshBasicMaterial({color:col('#fff6d0')}),N),M=new THREE.Matrix4();im.frustumCulled=false;g.add(im);A.anim(t=>{for(let i=0;i<N;i++){const u=(t*.11+i*.618)%1;M.makeRotationY(t+i);M.setPosition(Math.sin(i*12.9)*29+Math.sin(t+i)*.6,17*(1-u),Math.cos(i*7.7)*31);im.setMatrixAt(i,M);}im.instanceMatrix.needsUpdate=true;});
  A.spot(0,-13,3.4,'🍅 לטעום מהרוטב',()=>{showEmote(0,'🍝');toast(pick1(['יאמי! חסר קצת מלח','הרוטב אומר תודה','סבתא הייתה גאה']));});A.bed(-27,-27);A.bed(-4,-28);A.bed(27,-27);},
 doors(A){const {st,g,d}=A,C=['#ff5fae','#3d8bff','#ffd45e','#3fbf5f','#8a6bff','#ff9d3d','#5ee0c8'];
  [[-21,-14,.3],[-8,-18,-.2],[9,-17,.2],[22,-10,-.4],[-24,8,.5],[24,12,-.5],[-10,25,.1]].forEach(([x,z,r],i)=>{const q=new THREE.Group();q.position.set(x,0,z);q.rotation.y=r;st.add(q);[-1.5,1.5].forEach(k=>box(q,.4,5.6,.5,C[i],k,2.8,0));box(q,3.4,.5,.6,C[i],0,5.7,0);sph(q,.35,gloss('#ffd45e'),0,6.2,0);const s=new THREE.Group();s.position.set(x,2.9,z);s.rotation.y=r;g.add(s);const o=mesh(s,new THREE.CircleGeometry(1.45,24),new THREE.MeshBasicMaterial({color:col('#2a1060'),side:THREE.DoubleSide}),0,0,0);o.scale.y=1.8;o.castShadow=false;const w=new THREE.Group();s.add(w);for(let k=0;k<4;k++)for(let n=0;n<7;n++){const a=k*1.57+n*.35;[-.06,.06].forEach(e=>{const b=sph(w,.15-n*.012,gl(C[(i+k)%7]),Math.cos(a)*(n+1)*.19,Math.sin(a)*(n+1)*.19,e);b.castShadow=false;});}bake(w);w.scale.y=1.6;A.anim(t=>{w.rotation.z=t*1.6+i;});A.spot(x,z,2.8,'🚪 לפתוח דלת מסתורית',portal);});
  /* מדרגות לשום מקום */ const pts=[];for(let i=0;i<34;i++){const a=i*.42,y=.3+i*.45,x=Math.cos(a)*5.5,z=6+Math.sin(a)*5.5;const b=box(st,2.6,.35,1.5,C[i%7],x,y,z);b.rotation.y=-a;if(i%3===0)pts.push([x,y+.15,z]);}cyl(st,.6,.9,15.5,'#ffffff',0,7.7,6);A.solid(0,6,10.5,10.5);[[0,0,0],[2.6,.5,1],[-2.4,.3,1],[0,1.3,.6],[3.4,-.3,-1],[-3,-.2,-1.2]].forEach(([x,y,z],i)=>{const c=sph(g,2.4-i*.15,'#ffffff',4+x,16.4+y,10+z);c.scale.y=.6;c.castShadow=false;});A.ride([[9,0,4],...pts,[3,18,9],[5,18.4,11],[9,16,14],[13,8,16],[15,0,17]],20,'🪜 לעלות במדרגות לשום מקום',9.4,3,{walk:1,done(){toast('הגעתם לשום מקום! אין כאן כלום, אבל הנוף יפה');}});
  /* מכונת הפתעות */ rbox(st,4,6,3,'#ff5fae',0,3.1,-25.5,.3);box(st,3.2,2.4,.2,gl('#2a1640'),0,4.2,-27.05);[-1,0,1].forEach((x,i)=>{const b=sph(g,.42,gl(C[i*2]),x,4.2,-27.15);A.anim(t=>b.position.y=4.2+Math.sin(t*5+i*2)*.5);});box(st,2,.9,.3,'#14101c',0,1.4,-27.05);sign(g,'מכונת ההפתעות',0,7.4,-25.5,'#5b35b0',6);A.solid(0,-25.5,4,3);A.spot(0,-28.6,2.6,'🎰 ללחוץ על הכפתור האדום',()=>setFx(pick1(['G','S','F','D','D'])));
  /* דגים שעפים באוויר */ [['fish','#ff9d3d'],['puffer','#ffe04a'],['turtle','#3fbf8f'],['octo','#ff7ec8'],['fish','#5ec8ff']].forEach(([k,c],i)=>{const f=animal(k,c);f.traverse(m=>m.castShadow=false);packParts(f,[]);f.scale.setScalar(1.3);g.add(f);A.anim(t=>{const a=t*(.16+i*.03)*(i%2?1:-1)+i*1.4,r=13+i*3,s=i%2?1:-1;f.position.set(Math.cos(a)*r,7+i*1.1+Math.sin(t+i)*.8,2+Math.sin(a)*r);f.rotation.y=-a-s*Math.PI/2;});});
  /* שעון נמס */ const ck=mesh(st,new THREE.CylinderGeometry(2.6,2.6,.3,24),'#fff6dc',17,2.4,26);ck.rotation.x=1;ck.scale.set(1,1,1.3);cyl(st,2.8,2.9,1.6,'#a8703c',17,.9,27.5);box(st,.2,.1,1.6,'#14101c',17,2.7,25.7).rotation.x=1;box(st,1.2,.1,.2,'#14101c',17.5,2.72,25.9).rotation.x=1;A.solid(17,27,5,4);A.spot(17,23.4,2.6,'🫠 לשאול מה השעה',()=>toast('השעה עכשיו: '+pick1(['שבע ורבע גלידה','אתמול','חצי עוגה','עוד לא','ברווז וחמש דקות'])));A.bed(-25,-26);A.bed(25,-26);A.bed(4,29);}});
function tileCity(A){const {st}=A;flat(st,15,9,'#5a5a66',-.5,.17,-7);for(let i=0;i<5;i++)for(let j=0;j<3;j++){if(i===2&&j===1)continue;const h=1+((i*7+j*5)%4)*.7,x=-6.5+i*3,z=-10+j*3;wbox(st,1.7,h,1.7,['#8fb4e0','#f0a8b8','#8fd0c0','#f0c890'][(i+j)%4],x,h/2+.15,z);}}
function portal(){const r=Math.random();[700,500,900,400].forEach((f,k)=>setTimeout(()=>tone(f,.2),k*90));curKey=null;if(r<.34){const i=Math.random()*DIST.length|0;travel(i);toast('🌀 הדלת הובילה אל: '+DIST[i].n);}else if(r<.56){me.position.y=36;hop=0;toast('🌀 אההה! הדלת נפתחה בשמיים!');}else if(r<.8)setFx(pick1(['G','S','F','D']));else{const m=earn('door',1,5);toast(pick1(DOORSAY)+(m?' +'+moneyTxt(m):''));}}
/* ---------- around the city: the gate, the sleepy moon, the giant cat, odd events ---------- */
function weirdWorld(){const g=bgroup(0,0),Z0=BTOP+3*BZ;
 /* שער: שתי רגליים ענקיות בגרביים */ [-7.5,7.5].forEach(x=>{for(let i=0;i<9;i++)cyl(g,1.25+i*.07,1.2+i*.07,1.6,i%2?'#ffffff':'#8a5fe0',x,2+i*1.6,Z0+8);const s=sph(g,1.7,'#e8213c',x,1,Z0+6.6);s.scale.set(1,.6,1.8);solids.push([x-1.9,x+1.9,Z0+3.4,Z0+9.8]);});cyl(g,7.4,11.5,5,'#ff5fae',0,18.4,Z0+8);for(let i=0;i<16;i++){const a=i*Math.PI/8;sph(g,.8,'#ffd45e',Math.cos(a)*11.4,16,Z0+8+Math.sin(a)*11.4);}bake(g);sign(scene,'🙃 הצד המוזר',0,12.4,Z0+6,'#5b35b0',9);
 /* ירח מנמנם */ const mo=new THREE.Group();scene.add(mo);mo.position.set(40,74,SOUTH+70);const B=c=>new THREE.MeshBasicMaterial({color:col(c),fog:false});const mk=(r,c,x,y,z)=>{const m=mesh(mo,new THREE.SphereGeometry(r,20,14),B(c),x,y,z);m.castShadow=m.receiveShadow=false;return m;};mk(15,'#fff0b0',0,0,0);[[-7,5],[6,-7],[9,4]].forEach(([x,y])=>mk(2.4,'#f0dc90',x,y,-12.4).scale.z=.3);const ey=[-4.6,4.6].map(x=>{mk(2.6,'#ffffff',x,2,-13);const p=mk(1.2,'#2a1640',x,2,-15.2),l=mk(2.85,'#e8d080',x,2.2,-13);return {p,l,x};});const mt=mk(1.5,'#c2417f',0,-4.6,-14.2);mk(4.2,'#8a6bff',0,15,0).scale.set(2,.5,1.6);const hat=mesh(mo,new THREE.ConeGeometry(6,14,14),B('#8a6bff'),0,21,0);hat.castShadow=false;
 anims.push(t=>{const near=me.position.z>Z0;ey.forEach(e=>{e.l.visible=!near||(t%5)<.2;e.p.position.x=e.x+Math.max(-1,Math.min(1,me.position.x/90))*.9;});mt.scale.setScalar(near?1:1+Math.sin(t)*.35);mo.rotation.z=Math.sin(t*.3)*.08;});
 /* חתול ענק שמטייל סביב העיר */ const ct=new THREE.Group(),O='#ff9a3a',O2='#e87a1a';scene.add(ct);const body=new THREE.Group();ct.add(body);const ss=(r,c,x,y,z,a,b,e)=>{const m=sph(body,r,c,x,y,z);m.scale.set(a,b,e);return m;};ss(5,O,0,10,0,1,.95,2);[-5,-1.5,2,5].forEach(z=>{const m=mesh(body,new THREE.TorusGeometry(4.75,.5,6,20),O2,0,10.1,z);m.scale.y=.95;});ss(4.2,O,0,16,11,1.1,.95,1);[-2.6,2.6].forEach(x=>{cone(body,1.5,3.4,O,x,20.6,11);cone(body,.8,2,'#ffb0c8',x,20.4,11.9);});[-1.6,1.6].forEach(x=>{ss(.95,'#ffffff',x,16.8,14.5,1,1.2,.6);ss(.5,'#14101c',x,16.8,15,.6,1.4,.6);});ss(.5,'#ff5f8a',0,15.5,15.2,1.3,.8,1);[-1,1].forEach(s=>[0,1,2].forEach(i=>{const w=box(body,3.6,.1,.1,'#ffffff',s*3.4,15.4-i*.5,14.4);w.rotation.z=s*(.16-i*.16);}));bake(body);
  const lg=[[-2.6,6],[2.6,6],[-2.6,-6],[2.6,-6]].map(([x,z])=>{const q=new THREE.Group();q.position.set(x,8,z);cyl(q,1.3,1.1,8,O,0,-4,0);const f=sph(q,1.5,'#ffffff',0,-7.4,.5);f.scale.y=.6;bake(q);ct.add(q);return q;});const tl=new THREE.Group();tl.position.set(0,12,-9.5);for(let i=0;i<8;i++)sph(tl,1.05-i*.05,i%2?O2:O,0,i*1.35,-i*.55);bake(tl);ct.add(tl);ct.traverse(m=>m.castShadow=false);let mew=0;
  const P=[[-196,70],[-196,SOUTH-10],[-190,SOUTH+22],[190,SOUTH+22],[196,SOUTH-10],[196,70]],cp2=new THREE.CatmullRomCurve3([...P,...P.slice(1,-1).reverse()].map(p=>new THREE.Vector3(p[0],0,p[1])),true,'catmullrom',.1);const LEN=420;
  anims.push(t=>{const u=(Date.now()/1000/LEN)%1,p=cp2.getPointAt(u),q=cp2.getTangentAt(u);ct.position.copy(p);ct.rotation.y=Math.atan2(q.x,q.z);const r=Math.hypot(p.x-me.position.x,p.z-me.position.z);ct.visible=r<230;if(!ct.visible)return;const s=t*2.2;lg.forEach((l,i)=>l.rotation.x=Math.sin(s+(i%3?Math.PI:0))*.42);body.position.y=Math.abs(Math.sin(s))*.4;tl.rotation.z=Math.sin(t*1.3)*.5;if(r<62&&t>mew&&!gateOpen()){mew=t+50;tone(520,.5);setTimeout(()=>tone(700,.35),260);setTimeout(()=>tone(430,.7),560);toast('🐈 מיאאאו! חתול ענק עובר כאן');}});
 /* אירוע מוזר כל כמה דקות, אותו אירוע אצל כולם */ const EV=[['🦆 יורד גשם של ברווזי גומי!',()=>duckModel()],['🐷 חזירים מעופפים חוצים את העיר!',()=>{const q=new THREE.Group();sph(q,1.3,'#ff9ab8',0,0,0).scale.z=1.35;sph(q,.85,'#ff9ab8',0,.5,1.6);cyl(q,.4,.4,.35,'#ff6f98',0,.4,2.45).rotation.x=Math.PI/2;[-.35,.35].forEach(x=>{sph(q,.12,'#14101c',x,.85,2.25);cone(q,.25,.5,'#ff6f98',x*1.5,1.3,1.5);});[-1,1].forEach(s=>{const w=sph(q,1.3,'#ffffff',s*1.9,.7,0);w.scale.set(1.2,.15,.7);w.rotation.z=s*.4;[-.7,.8].forEach(z=>post(q,.24,.9,'#ff6f98',s*.6,-1.3,z));});return bake(q);}],['🍩 גשם של סופגניות!',()=>{const q=new THREE.Group();mesh(q,new THREE.TorusGeometry(1,.5,8,18),'#d89a5a',0,0,0);mesh(q,new THREE.TorusGeometry(1,.47,8,18),'#ff8fc0',0,0,.14);for(let i=0;i<9;i++)box(q,.12,.3,.1,PAL[i%6],Math.cos(i*.7),Math.sin(i*.7),.6);return bake(q);}],['🛁 אמבטיות מעופפות! אף אחד לא יודע למה',()=>{const q=new THREE.Group();const b=sph(q,1.5,'#ffffff',0,0,0);b.scale.set(1,.7,1.7);const w=sph(q,1.35,'#7fd8ff',0,.35,0);w.scale.set(1,.6,1.65);[-1,0,1].forEach(z=>sph(q,.45,'#f0faff',.4*(z||1),1.15,z*.9));const k=duckModel();k.scale.setScalar(.4);k.position.set(0,1,.5);q.add(k);return bake(q);}]];
 let cur=-1,fl=[];const N=lite?7:16;anims.push(t=>{const s=Date.now()/1000+(window.__ev||0),k=Math.floor(s/300),on=s%300<50;if(on&&cur!==k){cur=k;const e=EV[k%4],m=e[1]();m.traverse(q=>q.castShadow=false);fl.forEach(f=>scene.remove(f.c));fl=[];for(let i=0;i<N;i++){const c=i?m.clone():m;scene.add(c);fl.push({c,x:Math.sin(i*12.9)*34,z:Math.cos(i*7.7)*34,s:i*.618});}if(!gateOpen())toast(e[0]);}if(!on){if(fl.length){fl.forEach(f=>scene.remove(f.c));fl=[];}return;}const rain=cur%2===0,X=me.position.x,Z=me.position.z;fl.forEach((f,i)=>{if(rain){const u=(t*.16+f.s)%1;f.c.position.set(X+f.x,30*(1-u)-.5,Z+f.z);f.c.rotation.set(t*.7+i,t+i,0);}else{const u=((t*.07+f.s)%1)*2-1;f.c.position.set(X+u*75,11+(i%5)*3+Math.sin(t*2+i)*1.2,Z+f.z);f.c.rotation.set(0,Math.PI/2,Math.sin(t*3+i)*.15);}});});}
STARS.push([-121,345],[-45,360],[30,352],[104,331],[-118,431],[-30,404],[46,447],[121,398]);
/* ---------- entry: sign up, sign in, choose a character ---------- */
const mk=(block,body,hair,style,eyes,shirt,pants,acc,x)=>Object.assign({block,body,hair,style,eyes,shirt,pants,acc},x),G={blush:'#ff9d8a',lip:'#d9707a'};
const CHARS=[
 {g:'girl',n:'נוגה',skin:mk(true,'#ffd9bd','#3b2116','long','#5a2c12','#ff5fae','#4457c9','none',{...G,hoops:true})},
 {g:'girl',n:'ליה',skin:mk(true,'#ffe6d3','#ffd45e','tails','#2f7de0','#5ee0c8','#ffffff','bow',G)},
 {g:'girl',n:'שירה',skin:mk(true,'#b87a52','#222233','braids','#5a2c12','#ffd45e','#8a6bff','none',G)},
 {g:'girl',n:'טליה',skin:mk(true,'#e8b48a','#6b3fa0','bun','#2fa866','#8a6bff','#333344','ears',G)},
 {g:'girl',n:'רוני',skin:mk(true,'#ffd9bd','#e8643c','long','#2fa866','#ffffff','#2f9e77','pinkhat',G)},
 {g:'boy',n:'עידו',skin:mk(true,'#ffd9bd','#3a2418','short','#5a2c12','#2b6fd0','#333344','none')},
 {g:'boy',n:'אורי',skin:mk(true,'#ffe6d3','#ffd45e','spiky','#2f7de0','#ff6b4d','#4457c9','none')},
 {g:'boy',n:'נדב',skin:mk(true,'#7d4f33','#222233','short','#5a2c12','#ffd45e','#2f9e77','cap')},
 {g:'boy',n:'גיא',skin:mk(true,'#e8b48a','#222233','spiky','#2fa866','#3fbf5f','#333344','none')},
 {g:'boy',n:'תום',skin:mk(true,'#ffd9bd','#8a3b1c','short','#2f7de0','#8a6bff','#6f9fd8','crown')}];
const gate=$('gate'),gbox=$('gateBox');
function gateOpen(){return !gate.hidden;}
function typing(){const a=document.activeElement;return !!a&&['text','password'].includes(a.type);}
function view(title,sub,cls){gbox.innerHTML='';gate.hidden=false;gate.className=cls||'';el('h1',title,gbox);if(sub)el('p',sub,gbox);return gbox;}
const ERR={taken:'השם הזה כבר תפוס. נסו שם אחר.',wrong:'שם המשתמש או הסיסמה לא נכונים.',wait:'יותר מדי ניסיונות. חכו כמה דקות ונסו שוב.',weak:'הסיסמה קצרה מדי. צריך לפחות 6 תווים.',network:'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.',other:'משהו השתבש. נסו שוב בעוד רגע.'};
function form(fields,label,go){const f=el('form',null,gbox),I=fields.map(([id,t,type,ac])=>{const l=el('label',t,f);const i=el('input',null,l);i.id=id;i.type=type;i.autocomplete=ac;i.maxLength=type==='text'?14:64;i.required=true;i.dir='auto';i.autocapitalize='none';i.spellcheck=false;return i;});
 const e=el('p',null,f,'err');e.setAttribute('role','alert');const b=el('button',label,f,'go');b.type='submit';f.noValidate=true;
 f.onsubmit=async ev=>{ev.preventDefault();if(b.disabled)return;e.textContent='';const bad1=go.check&&go.check(...I.map(i=>i.value));if(bad1){e.textContent=bad1;return;}b.disabled=true;b.textContent='רגע...';try{await go(...I.map(i=>i.value));}catch(x){console.warn(x);e.textContent=ERR[x.code]||ERR.other;}b.disabled=false;b.textContent=label;};return f;}
function checkName(n){n=n.trim();if(!/^[\p{L}\p{N}_]{2,14}$/u.test(n))return 'שם משתמש: 2 עד 14 אותיות או מספרים, בלי רווחים.';if((n.match(/\d/g)||[]).length>6)return 'לא כדאי לכתוב מספר טלפון בשם. בחרו שם אחר.';if(bad(n.replace(/_/g,' ')))return 'בוחרים שם נחמד, בלי מילים לא יפות.';return '';}
function signUp(){view('נרשמים לאריאל סיטי','בחרו שם כינוי. שחקנים אחרים יראו אותו, אז בלי שם משפחה ובלי טלפון.');
 const go=async(n,p)=>{await Net.signUp(n.trim(),p);await enter(true);};go.check=(n,p,q)=>checkName(n)||(p.length<6?ERR.weak:p!==q?'הסיסמאות לא זהות. כתבו שוב את אותה סיסמה.':'');
 form([['uName','שם משתמש','text','username'],['uPass','סיסמה','password','new-password'],['uPass2','שוב אותה סיסמה','password','new-password']],'להירשם',go);
 el('p','כתבו את הסיסמה במקום בטוח. בלי מייל אי אפשר לשחזר אותה.',gbox,'small');btn(gbox,'כבר יש לי משתמש',signIn,'link');}
function signIn(){view('ברוכים השבים!');form([['uName','שם משתמש','text','username'],['uPass','סיסמה','password','current-password']],'להיכנס',async(n,p)=>{await Net.signIn(n.trim(),p);await enter(false);});btn(gbox,'עוד אין לי משתמש',signUp,'link');}
async function enter(){await checkAccount();if(!allowed()){waitScreen();return;}if(entered)return;entered=true;try{await enterCity();}catch(e){entered=false;throw e;}}
async function enterCity(){const u=Net.user,key='arielcity:'+u.uid,mine=readLocal(key);const cloud=await Net.loadSave();
 saveKey=key;S=Object.assign(JSON.parse(JSON.stringify(def)),mine||{},cloud||{});cloudOn=true;dailyMsg='';daily();Object.entries(PETS).forEach(([k,[n,d]])=>{if(S.streak>=d&&!S.owned.includes(k))S.owned.push(k);});save();driving=false;hud();dress();nameMe();goto('city');watchBoss();bossBadge();watchHood();socialStart();
 if(S.char)welcome();else showChars(false);}
function welcome(){view('היי '+Net.user.name+'!','העיר מחכה לך.');btn(gbox,'לשחק!',startGame,'go');btn(gbox,'להחליף דמות',()=>showChars(false));btn(gbox,'להחליף משתמש',async()=>{flush();cloudOn=false;await Net.signOut();location.reload();},'link');}
let shots=null;
function takeShots(){if(shots)return shots;const r=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r.setSize(200,260);r.outputEncoding=THREE.sRGBEncoding;
 shots=CHARS.map(c=>{const sc=new THREE.Scene();sc.add(new THREE.HemisphereLight('#ffffff','#b79ac8',.72));const l=new THREE.DirectionalLight('#ffffff',.42);l.position.set(2,5,6);sc.add(l);const v=person(c.skin);v.rotation.y=-.32;v.userData.arms[1].rotation.z=2.5;sc.add(v);const k=new THREE.PerspectiveCamera(27,200/260,.1,40);k.position.set(.1,2,8);k.lookAt(.1,1.72,0);r.render(sc,k);return r.domElement.toDataURL();});
 r.dispose();r.forceContextLoss();return shots;}
function showChars(inGame){view('בוחרים דמות','אפשר לשנות שיער, בגדים וצבעים אחר כך בכפתור "סקין".','wide');const pics=takeShots();let sel=CHARS.find(c=>c.n===S.char)||null;
 const grid=el('div',null,gbox,'chars');const cards=CHARS.map((c,i)=>{const b=el('button',null,grid,'char');b.type='button';const im=el('img',null,b);im.src=pics[i];im.alt='';el('span',c.n,b);b.setAttribute('aria-pressed',c===sel);b.onclick=()=>{sel=c;cards.forEach((x,j)=>x.setAttribute('aria-pressed',CHARS[j]===c));ok.disabled=false;ok.textContent='לשחק עם '+c.n+'!';};return b;});
 const bar=el('div',null,gbox,'bar');const ok=btn(bar,sel?'לשחק עם '+sel.n+'!':'בחרו דמות',()=>{const acc=sel.skin.acc;S.skin={...sel.skin};S.char=sel.n;S.gender=sel.g;if(ACC[acc]&&!S.owned.includes(acc))S.owned.push(acc);save();dress();syncCar();startGame();},'go');ok.disabled=!sel;if(inGame)btn(bar,'ביטול',()=>startGame());}
function startGame(){gate.hidden=true;toast(dailyMsg||'גררו את המסך כדי להסתכל מסביב, ולחצו קפיצה!');dailyMsg='';nameMe();joinRoom();showHere();}
async function boot(){if(!Net){showChars(false);return;}view('אריאל סיטי','מתחברים...');try{const u=await Net.ready();if(u)await enter();else signUp();}catch(e){console.warn(e);view('אין חיבור לשרת',ERR.network);btn(gbox,'לנסות שוב',boot,'go');}}
goto('city');hud();requestAnimationFrame(tick);
boot();
window.__ac={setFx,portal,bfx:()=>bfx,travel,DIST,busPanel,talls:()=>talls,big:()=>big,ride:()=>ride,cam,races:()=>races,RC:()=>RC,callRace,partyToggle,parties:()=>parties,giftTo,giveHeart,starPanel,askQ:()=>askQ,knockOn:()=>knockOn,guests:()=>guests,yardMesh,YARD,inYard:()=>inYard(),hearts:()=>hearts,houses:()=>homesMap,goHome,enterHome,hold,drop,held:()=>held,myHome:()=>myHome(),addPanel,inPanel,outPanel,homePanel,adminPanel,skyMenu:()=>skyMenu(),lotPos,saveHome,toMyLot,homeAt:()=>homeAt,bounds:()=>bounds,tg:()=>tg,job:()=>job,jobStart,tagStart,inviteAll,records,jobPanel,album,invite:()=>invite,visit:()=>visit,place:()=>place,act:()=>acceptInvite(),win,furnMesh,person,STARS,emote:doEmote,px:()=>R.getPixelRatio(),scene:()=>scene,info:()=>({calls:R.info.render.calls,tris:R.info.render.triangles}),spots:()=>spots,solids:()=>solids,setLite,S:()=>S,ghosts:()=>ghosts,coins:()=>coins,pads:()=>pads,story,UI,goto,jump,pos:()=>[me.position.x,me.position.y,me.position.z],phone,bad,setPhase:n=>{born=Date.now()-n*600000;},view:(y,p,d,x,z)=>{yaw=y;pitch=p;dist=d;if(x!=null)me.position.set(x,0,z);camSnap=true;}};
})();
