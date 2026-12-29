/* Inti perhitungan rancangan campuran beton menurut SNI 7656:2012 (ACI 211.1).
   Fungsi murni, dipakai halaman dan video. */
const AWAL=()=>({
  fc:25,ada:0,s:4,n:30,              /* mutu rencana, catatan mutu, simpangan baku, jumlah uji */
  sl:1,dm:19,                        /* kelas slump 0–2, ukuran agregat maksimum */
  S:'S0',W:'W0',C:'C1',              /* kelas paparan */
  ay:[97,84,66,49,19,5],             /* lolos saringan pasir, %: 4,75 2,36 1,18 0,60 0,30 0,15 */
  bs:2.60,as:1.5,ws:5,               /* pasir: berat jenis kering, serapan, kadar air */
  bk:2.65,ak:1,wk:1.5,bi:1600,       /* kerikil: idem, berat isi padat */
  bc:3.15,fa:0,wr:0,                 /* berat jenis semen, abu terbang %, pengurangan air % */
  vol:50,mol:.35,                    /* volume pekerjaan, isi satu adukan, m3 */
  hc:1500,hp:220,hk:230,hf:600,ha:25000, /* harga per kg (anggapan) */
  uji:[31.2,28.4,33.6,29.1,26.8,24.2,27.5,32.2,30.4,34.1,28.9,31.7]
});
const jml=a=>a.reduce((x,y)=>x+y,0),rata=a=>jml(a)/a.length,simp=a=>{const m=rata(a);return Math.sqrt(jml(a.map(v=>(v-m)**2))/(a.length-1))};
/* interpolasi garis patah, x naik */
const pol=(X,Y,x)=>{if(x<=X[0])return Y[0];for(let i=1;i<X.length;i++)if(x<=X[i])return Y[i-1]+(Y[i]-Y[i-1])*(x-X[i-1])/(X[i]-X[i-1]);return Y[Y.length-1]};
/* ---- tabel SNI 7656:2012, beton tanpa tambahan udara ---- */
const DM=[9.5,12.5,19,25,37.5,50];
const T2=[[207,199,190,179,166,154],[228,216,205,193,181,169],[243,228,216,202,190,178]];
const UD=[3,2.5,2,1.5,1,.5];
const T3f=[15,20,25,30,35,40],T3w=[.79,.69,.61,.54,.47,.42];
const T5m=[2.4,2.6,2.8,3],T5=[[.50,.48,.46,.44],[.59,.57,.55,.53],[.66,.64,.62,.60],[.71,.69,.67,.65],[.75,.73,.71,.69],[.78,.76,.74,.72]];
const T6=[2280,2310,2345,2380,2410,2445];
/* faktor air semen dari kuat tekan; di luar 15–40 MPa garisnya diteruskan (hukum Abrams) */
const LJ=Math.log(40/35)/.05,fas=f=>f>40?.42-Math.log(f/40)/LJ:pol(T3f,T3w,f);
const kuat=w=>w<.42?40*Math.exp((.42-w)*LJ):w>.79?15*Math.exp(-(w-.79)*2.9):pol([...T3w].reverse(),[...T3f].reverse(),w);
/* ---- kuat tekan rata-rata perlu ---- */
const kS=n=>pol([15,20,25,30],[1.16,1.08,1.03,1],n);
const target=(fc,ada,s,n)=>{if(!ada||n<15)return fc<21?fc+7:fc<=35?fc+8.3:1.1*fc+5;const k=s*kS(n);return Math.max(fc+1.34*k,fc<=35?fc+2.33*k-3.5:.9*fc+2.33*k)};
/* luas ekor kiri sebaran normal */
const ekor=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p};
/* ---- keawetan, SNI 2847:2019 Tabel 19.3.2.1 (sama dengan ACI 318-14) ---- */
const PAP={S0:[null,17],S1:[.5,28],S2:[.45,31],S3:[.45,31],W0:[null,17],W1:[.5,28],C0:[null,17],C1:[null,17],C2:[.4,35]};
const batasP=D=>{const a=[D.S,D.W,D.C].map(k=>PAP[k]);return {w:Math.min(...a.map(x=>x[0]??9)),fc:Math.max(...a.map(x=>x[1]))}};
/* ---- gradasi ---- */
const SAR=[4.75,2.36,1.18,.6,.3,.15],mhb=ay=>jml(ay.map(v=>100-v))/100;
const C33=[[95,100],[80,100],[50,85],[25,60],[5,30],[0,10]];
const ZN=[[[90,100],[60,95],[30,70],[15,34],[5,20],[0,10]],[[90,100],[75,100],[55,90],[35,59],[8,30],[0,10]],[[90,100],[85,100],[75,100],[60,79],[12,40],[0,10]],[[95,100],[95,100],[90,100],[80,100],[15,50],[0,15]]];
const zona=ay=>{const p=ay[3];return p<35?1:p<60?2:p<80?3:4};
/* ---- rancangan campuran, 1 m3 ---- */
const campuran=D=>{const i=DM.indexOf(D.dm),b=batasP(D),fcp=Math.max(D.fc,b.fc),fcr=target(fcp,D.ada,D.s,D.n),wk=fas(fcr),wc=Math.min(wk,b.w),W0=T2[D.sl][i],W=W0*(1-D.wr/100),cm=W/wc,FA=cm*D.fa/100,C=cm-FA,m=mhb(D.ay),vb=pol(T5m,T5[i],m),K=vb*D.bi,
  ad=D.wr?cm*D.wr*.05/100:0,v={air:W/1000,semen:C/D.bc/1000,abu:FA/2200,kerikil:K/D.bk/1000,udara:UD[i]/100};v.pasir=1-jml(Object.values(v));const P=v.pasir*D.bs*1000,
  bp=P*(D.ws-D.as)/100,bk=K*(D.wk-D.ak)/100,Wl=W-bp-bk;
  return {i,b,fcp,fcr,wk,wc,awet:b.w<wk,W0,W,cm,C,FA,m,vb,K,P,ad,v,ud:UD[i],bi:C+FA+W+K+P,t6:T6[i],
    lap:{C,FA,ad,W:Wl,P:P*(1+D.ws/100),K:K*(1+D.wk/100)},bebas:bp+bk,bp,bk,
    wsalah:(W+bp+bk)/cm,fsalah:kuat((W+bp+bk)/cm)}};
const biaya=(D,c)=>({semen:c.C*D.hc,abu:c.FA*D.hf,pasir:c.P*D.hp,kerikil:c.K*D.hk,kimia:c.ad*D.ha});
/* kg CO2 per kg bahan: OPC 0,9 (klinker tinggi); lainnya kecil. Angka pendekatan. */
const KRB={semen:.9,abu:.03,agregat:.005,kimia:1.5},karbon=c=>({semen:c.C*KRB.semen,abu:c.FA*KRB.abu,agregat:(c.P+c.K)*KRB.agregat,kimia:c.ad*KRB.kimia});
/* ---- pori pasta, Powers: derajat hidrasi h ---- */
const pori=(w,h=.8)=>Math.max(0,(w-.36*h)/(w+.32));
/* ---- umur, faktor PBI 1971 untuk semen portland biasa ---- */
const UM=[1,3,7,14,21,28,90,365],UF=[.16,.4,.65,.88,.95,1,1.2,1.35],umur=t=>t<1?.16*t:pol(UM.map(Math.log),UF,Math.log(t));
/* ---- beton segar ---- */
const uap=(Tb,Tu,r,V)=>Math.max(0,5*((Tb+18)**2.5-r/100*(Tu+18)**2.5)*(V+4)*1e-6);
/* ---- panas hidrasi, pendekatan ---- */
const panas=(C,FA,h,T0)=>{const ad=(C+.4*FA)*350/2400;return {ad,puncak:T0+ad*h*h/(h*h+1.2)}};
/* ---- karbonasi x = k akar t, k anggapan menurut faktor air semen ---- */
const karb=(w,t)=>.9*Math.exp(3.3*w)*Math.sqrt(t);
/* ---- akibat pada struktur, SNI 2847:2019 ---- */
const strk=fc=>{const As=4*283.5,Ast=8*283.5,a=As*420/(.85*fc*300);return {Ec:4700*Math.sqrt(fc),fr:.62*Math.sqrt(fc),Mn:As*420*(440-a/2)/1e6,Vc:.17*Math.sqrt(fc)*300*440/1000,Pn:.65*.8*(.85*fc*(160000-Ast)+420*Ast)/1000,ld:420/(2.1*Math.sqrt(fc))*19}};
/* ---- campuran coba: garis ln f = a + b w ---- */
const coba=(w,f)=>{const y=f.map(Math.log),x=rata(w),q=rata(y),b=jml(w.map((v,i)=>(v-x)*(y[i]-q)))/jml(w.map(v=>(v-x)**2)),a=q-b*x;return {f:v=>Math.exp(a+b*v),w:F=>(Math.log(F)-a)/b,b}};
/* ---- penerimaan mutu ---- */
const terima=(u,fc)=>{const b3=u.map((_,i)=>i<2?null:(u[i]+u[i-1]+u[i-2])/3),bt=fc<=35?fc-3.5:.9*fc;return {b3,bt,g3:b3.filter(v=>v!=null&&v<fc-1e-9).length,g1:u.filter(v=>v<bt-1e-9).length}};
if(typeof module!='undefined')module.exports={AWAL,campuran,kuat,fas,target,ekor,pori,umur,uap,panas,karb,strk,coba,terima,mhb,zona,biaya,karbon,rata,simp,jml};
