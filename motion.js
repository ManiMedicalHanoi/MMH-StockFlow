/* MMH StockFlow · Motion v1.0 (09/12/2026)
   Lớp hoạt ảnh riêng (không thư viện ngoài): cảnh 3D minh hoạ từng bước MMHSOP_002, trình phát "Cách làm",
   màn mở đầu, băng chuyền đơn, hiệu ứng hoàn thành, chuông báo (đồng hồ về 0, quá hạn, tin mới).
   Cảnh = SVG dựng bằng mã, 8 giây / vòng, 4 nhịp; app gọi qua window.FX. Logic SOP nằm ở index.html, không ở đây. */
(function(){
"use strict";
const LOOP=8;
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RM=()=>{try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}};
const phase=()=>-((Date.now()/1000)%LOOP);

/* ===== bảng màu + chất liệu (gradient dùng chung cho mọi cảnh) ===== */
const C={ink:"#2C4A5E",ink2:"#1F3442",steel:"#5A84A6",line:"#BCD4E6",pale:"#EEF4F9",cream:"#FBE9B7",ok:"#2E9E6B",okd:"#2E7D6B",amb:"#E8B04A",bad:"#C2412D",kraftD:"#8C6A3C",tape:"#EBD6A9",w:"#fff",blue:"#3A6EA5",txt:"#232C36",grey:"#8796A3"};
const GR=[
 ["fxBG","#F6F9FC","#E2ECF3"],["fxFL","#D9E4ED","#C4D3DF"],["fxKF","#E6C690","#CDA46B"],["fxKT","#F3DCB0","#E4C38E"],["fxKS","#BE925A","#A07541"],
 ["fxPW","#FFFFFF","#E9F0F6"],["fxPS","#DCE5EC","#C6D3DE"],["fxBL","#4F86BE","#2E5D90"],["fxST","#7099BB","#4A7396"],["fxSTS","#4A7396","#35597A"],["fxINK","#3E6178","#22394A"],["fxINKS","#22394A","#172833"],
 ["fxOK","#46BB84","#248857"],["fxAM","#F5CB68","#D9962C"],["fxRD","#E96A52","#B5341E"],["fxGL","#FAFDFF","#DCE9F3"],["fxWD","#B98A5B","#8D6438"],["fxGR","#EEF2F5","#CBD5DE"],["fxRO","#AEBBC6","#8E9EAC"],["fxSKY","#E9F2F9","#D2E2EE"]
];
function defs(){
  if(document.getElementById("fxdefs"))return;
  const s=document.createElementNS("http://www.w3.org/2000/svg","svg");s.id="fxdefs";s.setAttribute("width","0");s.setAttribute("height","0");s.setAttribute("aria-hidden","true");s.style.position="absolute";
  s.innerHTML='<defs>'+GR.map(([id,a,b])=>'<linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>').join("")+
   '<radialGradient id="fxSH"><stop offset="0" stop-color="#10212E" stop-opacity=".32"/><stop offset="1" stop-color="#10212E" stop-opacity="0"/></radialGradient>'+
   '<radialGradient id="fxCO" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#FFE7A6"/><stop offset=".7" stop-color="#E9B44A"/><stop offset="1" stop-color="#C98E25"/></radialGradient>'+
   '<radialGradient id="fxHEAD" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#F7D9BF"/><stop offset="1" stop-color="#D9A57E"/></radialGradient>'+
   '<radialGradient id="fxGLOW"><stop offset="0" stop-color="#F2B33D" stop-opacity=".55"/><stop offset="1" stop-color="#F2B33D" stop-opacity="0"/></radialGradient>'+
   '<linearGradient id="fxHI" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>'+
   '</defs>';
  (document.body||document.documentElement).appendChild(s);
}

/* ===== khối dựng 3D (nhìn chính diện, hắt sáng từ trên trái, chiều sâu lệch lên phải) ===== */
const T=(x,y,inner,ex)=>'<g transform="translate('+x+' '+y+')'+(ex?" "+ex:"")+'">'+inner+'</g>';
const A=(cls,inner,st)=>'<g class="'+cls+'"'+(st?' style="'+st+'"':"")+'>'+inner+'</g>';
const u=id=>"url(#"+id+")";
const sh=(cx,cy,rx,ry)=>'<ellipse cx="'+cx+'" cy="'+cy+'" rx="'+rx+'" ry="'+(ry||rx*.2)+'" fill="'+u("fxSH")+'"/>';
function box3(w,h,d,fF,fT,fS,st){const k=d*.62,s=st?' stroke="'+st+'" stroke-width="1" stroke-linejoin="round"':"";
  return '<path d="M0 0L'+d+' '+(-k)+'H'+(w+d)+'L'+w+' 0Z" fill="'+fT+'"'+s+'/>'+
   '<path d="M'+w+' 0L'+(w+d)+' '+(-k)+'V'+(h-k)+'L'+w+' '+h+'Z" fill="'+fS+'"'+s+'/>'+
   '<rect width="'+w+'" height="'+h+'" fill="'+fF+'"'+s+'/>'}
function carton(w,h,d,lab){d=d==null?12:d;const k=d*.62;
  return sh(w/2+d/2,h+2,w*.62,5)+box3(w,h,d,u("fxKF"),u("fxKT"),u("fxKS"),C.kraftD)+
   '<rect x="'+(w/2-5)+'" width="10" height="'+h+'" fill="'+C.tape+'" opacity=".95"/><path d="M'+(w/2-5)+' 0L'+(w/2-5+d)+' '+(-k)+'h10L'+(w/2+5)+' 0Z" fill="#F3E2BD"/>'+
   '<path d="M0 0.5H'+w+'" stroke="#fff" stroke-opacity=".45"/>'+
   (lab!==0?'<rect x="6" y="'+(h-17)+'" width="'+Math.min(28,w*.32)+'" height="11" rx="1.5" fill="#fff" stroke="'+C.kraftD+'" stroke-width=".8"/><path d="M9 '+(h-13)+'h'+Math.min(20,w*.24)+'M9 '+(h-9)+'h'+Math.min(14,w*.17)+'" stroke="'+C.grey+'" stroke-width="1.2"/>':"")}
function prod(w,h,d){d=d==null?6:d;
  return sh(w/2+d/2,h+1,w*.6,3)+box3(w,h,d,u("fxPW"),"#fff",u("fxPS"),"#7E93A6")+
   '<rect y="'+(h*.56)+'" width="'+w+'" height="'+(h*.22)+'" fill="'+u("fxBL")+'"/><rect x="3" y="3" width="'+(w*.42)+'" height="3.2" rx="1" fill="'+C.amb+'"/><path d="M3 '+(h*.36)+'h'+(w*.6)+'" stroke="#9FB3C4" stroke-width="1.4"/>'}
function paper(w,h,n,head,col,opt){opt=opt||{};let l="";for(let i=0;i<n;i++){const y=(head?26:12)+i*10;if(y>h-8)break;l+='<rect x="8" y="'+y+'" width="'+((w-16)*(i%3===2?.58:i%3===1?.82:1))+'" height="3.6" rx="1.8" fill="#C9D8E4"/>'}
  return '<rect x="3" y="4" width="'+w+'" height="'+h+'" rx="2" fill="#10212E" opacity=".12"/>'+
   '<path d="M0 0H'+(w-11)+'L'+w+' 11V'+h+'H0Z" fill="'+u("fxPW")+'" stroke="#8DA2B4" stroke-width="1"/><path d="M'+(w-11)+' 0V11H'+w+'" fill="#DCE6EE" stroke="#8DA2B4" stroke-width="1"/>'+
   (head?'<rect x="0" y="0" width="5" height="'+h+'" fill="'+(col||C.ink)+'" opacity=".9"/><text x="10" y="16" font-size="'+(opt.fs||9)+'" font-weight="800" fill="'+(col||C.ink)+'">'+esc(head)+'</text>':"")+l}
function env(w,h,seal){return sh(w/2,h+3,w*.55,4)+'<rect width="'+w+'" height="'+h+'" rx="3" fill="'+u("fxPW")+'" stroke="'+C.ink+'" stroke-width="1.3"/><path d="M1 2L'+(w/2)+' '+(h*.56)+'L'+(w-1)+' 2" fill="#E3EBF2" stroke="'+C.ink+'" stroke-width="1.3" stroke-linejoin="round"/>'+
  (seal?'<circle cx="'+(w/2)+'" cy="'+(h*.56)+'" r="6.5" fill="'+u("fxRD")+'"/><text x="'+(w/2)+'" y="'+(h*.56+2.6)+'" font-size="6.5" font-weight="800" text-anchor="middle" fill="#fff">'+esc(seal)+'</text>':"")}
function check(r,fill){return '<circle r="'+r+'" fill="'+(fill||u("fxOK"))+'"/><ellipse cx="'+(-r*.28)+'" cy="'+(-r*.38)+'" rx="'+(r*.45)+'" ry="'+(r*.26)+'" fill="#fff" opacity=".28"/><path d="M'+(-r*.42)+' 0l'+(r*.3)+' '+(r*.32)+'l'+(r*.58)+' '+(-r*.62)+'" stroke="#fff" stroke-width="'+(r*.24)+'" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'}
function tap(x,y,b){return T(x,y,'<circle r="11" class="tap'+b+'" fill="none" stroke="#F2B33D" stroke-width="3"/><circle r="5" class="o'+b+'" fill="#F2B33D"/><path class="o'+b+'" d="M2 3l9 22 3-8 8-3z" fill="#fff" stroke="'+C.ink+'" stroke-width="1.4" stroke-linejoin="round"/>')}
function pill(w,txt,fill,col){return '<rect x="2" y="3" width="'+w+'" height="20" rx="10" fill="#10212E" opacity=".14"/><rect width="'+w+'" height="20" rx="10" fill="'+fill+'"/><rect x="3" y="2" width="'+(w-6)+'" height="7" rx="3.5" fill="#fff" opacity=".22"/><text x="'+(w/2)+'" y="13.6" font-size="9.5" font-weight="800" text-anchor="middle" fill="'+(col||"#fff")+'">'+esc(txt)+'</text>'}
function laptop(w,h){return sh(w/2,h+12,w*.6,6)+'<rect x="-2" y="-2" width="'+(w+4)+'" height="'+(h+4)+'" rx="8" fill="'+u("fxINK")+'"/><rect x="5" y="5" width="'+(w-10)+'" height="'+(h-10)+'" rx="3" fill="'+u("fxGL")+'"/><path d="M5 5h'+(w*.55)+'L5 '+(h*.62)+'z" fill="'+u("fxHI")+'" opacity=".6"/><path d="M-14 '+(h+2)+'H'+(w+14)+'l-8 9H-6z" fill="'+u("fxRO")+'" stroke="#7C8C9A" stroke-width=".8"/><rect x="'+(w/2-14)+'" y="'+(h+3)+'" width="28" height="3" rx="1.5" fill="#7C8C9A"/>'}
function phone(w,h){return sh(w/2,h+3,w*.5,4)+'<rect x="2" y="2" width="'+w+'" height="'+h+'" rx="13" fill="#0E1D28" opacity=".25"/><rect width="'+w+'" height="'+h+'" rx="13" fill="'+u("fxINK")+'"/><rect x="5" y="12" width="'+(w-10)+'" height="'+(h-24)+'" rx="4" fill="'+u("fxGL")+'"/><rect x="'+(w/2-10)+'" y="5" width="20" height="3.2" rx="1.6" fill="#ffffff55"/><path d="M5 12h'+(w*.5)+'L5 '+(h*.45)+'z" fill="'+u("fxHI")+'" opacity=".5"/>'}
function building(w,h,lab){const d=14,k=d*.62;let win="";for(let r=0;r<3;r++)for(let c=0;c<3;c++)win+='<rect x="'+(8+c*((w-16)/3))+'" y="'+(16+r*16)+'" width="'+((w-16)/3-5)+'" height="10" rx="1.5" fill="'+u("fxSKY")+'" stroke="#7C93A6" stroke-width=".7"/>';
  return sh(w/2+d/2,h+2,w*.7,5)+box3(w,h,d,u("fxPW"),"#F4F7FA",u("fxPS"),"#7C93A6")+'<rect x="-3" y="-9" width="'+(w+6)+'" height="10" rx="2" fill="'+u("fxINK")+'"/><text x="'+(w/2)+'" y="-1.6" font-size="8" font-weight="800" text-anchor="middle" fill="#fff">'+esc(lab||"NPP")+'</text>'+win+
   '<rect x="'+(w/2-9)+'" y="'+(h-22)+'" width="18" height="22" rx="1.5" fill="'+u("fxST")+'"/><circle cx="'+(w/2+5)+'" cy="'+(h-11)+'" r="1.3" fill="#fff"/>'}
function truck(){return sh(66,58,72,6)+
  box3(86,50,14,u("fxPW"),"#F7FAFC",u("fxPS"),"#6D8396")+'<rect x="0" y="30" width="86" height="8" fill="'+u("fxBL")+'"/><text x="10" y="22" font-size="11" font-weight="800" fill="'+C.ink+'">MMH</text>'+
  T(86,14,'<path d="M0 0H20L32 14V36H0Z" fill="'+u("fxINK")+'" stroke="#172833" stroke-width="1"/><path d="M4 4H18L27 14H4Z" fill="'+u("fxGL")+'"/><rect x="26" y="24" width="6" height="4" rx="1" fill="'+C.amb+'"/>')+
  wheel(18,52)+wheel(98,52)}
function wheel(x,y){return T(x,y,'<circle r="9.5" fill="#22323E"/><g class="spin"><circle r="5" fill="'+u("fxRO")+'"/><path d="M0 -5V5M-5 0H5" stroke="#5B6B78" stroke-width="1.4"/></g>')}
function shelf(w,h,levels){let s=sh(w/2,h+2,w*.6,5);s+='<rect x="0" y="0" width="5" height="'+h+'" fill="'+u("fxSTS")+'"/><rect x="'+(w-5)+'" y="0" width="5" height="'+h+'" fill="'+u("fxSTS")+'"/><rect x="9" y="-6" width="4" height="'+h+'" fill="'+u("fxST")+'" opacity=".6"/><rect x="'+(w+4)+'" y="-6" width="4" height="'+h+'" fill="'+u("fxST")+'" opacity=".6"/>';
  levels.forEach(y=>{s+=T(0,y,box3(w,4,9,u("fxST"),"#9DBAD2",u("fxSTS")))});return s}
function avatar(c,ini){return sh(0,22,13,3)+'<path d="M-13 22a13 11 0 0126 0z" fill="'+c+'"/><circle cy="0" r="10" fill="'+u("fxHEAD")+'"/><path d="M-10 -2a10 10 0 0120 0c-3-5-9-7-14-5-3 1-5 3-6 5z" fill="#3A2A20"/>'+(ini?'<text y="20" font-size="8" font-weight="800" text-anchor="middle" fill="#fff">'+esc(ini)+'</text>':"")}
function coin(r){return '<circle r="'+r+'" fill="'+u("fxCO")+'" stroke="#B57F1C" stroke-width="1"/><circle r="'+(r*.7)+'" fill="none" stroke="#C48A1E" stroke-width="1" opacity=".7"/><text y="'+(r*.35)+'" font-size="'+(r*1.05)+'" font-weight="800" text-anchor="middle" fill="#9A6A12">đ</text>'}
function clock3(r,hand){return sh(0,r+4,r*.9,4)+'<circle cx="'+(-r*.62)+'" cy="'+(-r*.86)+'" r="'+(r*.34)+'" fill="'+u("fxAM")+'"/><circle cx="'+(r*.62)+'" cy="'+(-r*.86)+'" r="'+(r*.34)+'" fill="'+u("fxAM")+'"/><path d="M'+(-r*.45)+' '+(r*.82)+'l-5 8M'+(r*.45)+' '+(r*.82)+'l5 8" stroke="'+C.ink2+'" stroke-width="3" stroke-linecap="round"/>'+
  '<circle r="'+r+'" fill="'+u("fxRD")+'"/><circle r="'+(r*.8)+'" fill="'+u("fxPW")+'"/><ellipse cx="'+(-r*.3)+'" cy="'+(-r*.45)+'" rx="'+(r*.4)+'" ry="'+(r*.2)+'" fill="#fff" opacity=".6"/>'+
  [0,1,2,3].map(i=>'<rect x="-1" y="'+(-r*.74)+'" width="2" height="'+(r*.14)+'" fill="'+C.ink+'" transform="rotate('+i*90+')"/>').join("")+(hand||'<path d="M0 0V'+(-r*.52)+'M0 0L'+(r*.34)+' '+(r*.12)+'" stroke="'+C.ink+'" stroke-width="2.4" stroke-linecap="round"/>')+'<circle r="2.2" fill="'+C.ink+'"/>'}
function folder(w,h){return sh(w/2,h+2,w*.6,4)+'<path d="M0 4h'+(w*.36)+'l5 5h'+(w*.64-5)+'v'+(h-9)+'H0z" fill="'+u("fxAM")+'" stroke="#B37A1D" stroke-width="1"/><path d="M0 12h'+w+'v'+(h-12)+'H0z" fill="'+u("fxCO")+'" opacity=".9"/>'}
function bg(){return '<rect width="320" height="180" rx="14" fill="'+u("fxBG")+'"/><path d="M0 148H320V166a14 14 0 01-14 14H14A14 14 0 010 166Z" fill="'+u("fxFL")+'"/><path d="M0 148H320" stroke="#fff" stroke-opacity=".8"/><circle cx="290" cy="26" r="60" fill="#fff" opacity=".35"/>'}
function plane(){return '<path d="M0 8L22 0 14 18 10 11z" fill="'+u("fxST")+'" stroke="'+C.ink+'" stroke-width="1" stroke-linejoin="round"/><path d="M10 11L22 0" stroke="'+C.ink+'" stroke-width="1"/>'}

/* ===== 15 cảnh ===== */
const SC={
 po(){return bg()+
  T(26,36,laptop(150,90))+
  T(72,45,A("in2",paper(58,70,5,"PO",C.bad)+'<rect class="o2" x="6" y="24" width="46" height="9" rx="2" fill="'+C.cream+'" opacity=".9"/>'))+
  T(70,58,A("po-env",env(62,40,"PO")))+
  T(190,30,A("in3",'<rect x="3" y="4" width="114" height="100" rx="10" fill="#10212E" opacity=".14"/><rect width="114" height="100" rx="10" fill="#fff" stroke="'+C.line+'" stroke-width="1.4"/><rect width="114" height="20" rx="10" fill="'+u("fxINK")+'"/><rect y="10" width="114" height="10" fill="'+C.ink+'"/><text x="9" y="14" font-size="9" font-weight="800" fill="#fff">Tạo đơn từ PO</text>'+
   [["3612558","300","1"],["3613078","180","2"],["437128","6","3"]].map((r,i)=>A("in3",'<rect x="8" y="'+(28+i*23)+'" width="52" height="16" rx="4" fill="'+C.pale+'" stroke="'+C.line+'"/><text x="13" y="'+(39+i*23)+'" font-size="8.5" font-weight="700" fill="'+C.ink+'">'+r[0]+'</text><text x="66" y="'+(39+i*23)+'" font-size="8.5" font-weight="800" fill="'+C.txt+'">'+r[1]+'</text><rect x="88" y="'+(29+i*23)+'" width="18" height="14" rx="3" fill="'+u("fxKF")+'" stroke="'+C.kraftD+'" stroke-width=".8"/><text x="97" y="'+(39+i*23)+'" font-size="8" font-weight="800" text-anchor="middle" fill="#5C4321">'+r[2]+'</text>',"--d:"+(i*.22)+"s")).join("")))+
  '<path class="dr3" pathLength="1" d="M134 80C152 70 166 70 186 72" fill="none" stroke="'+C.steel+'" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1"/>'+
  T(226,118,A("in4",folder(56,30)))+T(240,90,A("po-drop",paper(26,32,2,"")))+T(298,118,A("pop4",check(12)))
 },
 ton(){return bg()+
  T(14,22,shelf(150,126,[38,80,122])+
   T(10,18,prod(24,20))+T(40,18,prod(24,20))+T(72,12,carton(40,26,9))+
   T(10,54,carton(44,26,9))+T(64,60,prod(24,20))+T(94,60,prod(24,20))+T(124,60,prod(16,20,4))+
   T(14,96,carton(50,26,9))+T(80,96,carton(50,26,9)))+
  T(18,18,A("ton-scan",'<rect x="-7" width="17" height="130" fill="#E5484D" opacity=".16"/><rect width="3" height="130" fill="#E5484D" opacity=".9"/>'))+
  T(190,20,A("in1",sh(52,124,52,5)+'<rect x="3" y="4" width="104" height="118" rx="8" fill="#10212E" opacity=".14"/><rect width="104" height="118" rx="8" fill="'+u("fxWD")+'"/><rect x="6" y="10" width="92" height="104" rx="2" fill="'+u("fxPW")+'"/><rect x="32" y="-4" width="40" height="12" rx="4" fill="'+u("fxRO")+'" stroke="#6E7F8D"/><text x="13" y="26" font-size="8.5" font-weight="800" fill="'+C.ink+'">Phiếu kiểm tồn</text>'+
   [0,1,2].map(i=>'<rect x="13" y="'+(36+i*21)+'" width="54" height="4" rx="2" fill="#C9D8E4"/><rect x="13" y="'+(43+i*21)+'" width="34" height="3.5" rx="1.75" fill="#DCE6EE"/><rect x="76" y="'+(33+i*21)+'" width="14" height="14" rx="3" fill="#fff" stroke="'+C.steel+'" stroke-width="1.4"/>'+T(83,40+i*21,A("pop3",'<path d="M-4.5 0l3 3.5 6-7" stroke="'+C.ok+'" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',"--d:"+(i*.3)+"s"))).join("")))+
  T(200,112,A("pop4",'<g transform="rotate(-9)"><rect width="84" height="26" rx="5" fill="#ffffffD9" stroke="'+C.ok+'" stroke-width="3"/><text x="42" y="17.5" font-size="12" font-weight="900" text-anchor="middle" fill="'+C.ok+'" letter-spacing="1">ĐỦ HÀNG</text></g>'))
 },
 ngay(){return bg()+
  T(18,14,A("in1",'<rect x="3" y="4" width="196" height="32" rx="10" fill="#10212E" opacity=".14"/><rect width="196" height="32" rx="10" fill="#fff" stroke="'+C.line+'"/>'+T(18,16,A("ring1",'<path d="M-7 4a7 7 0 1114 0c0 3 2 4 2 4h-18s2-1 2-4" fill="'+u("fxAM")+'" stroke="#B37A1D"/><circle cy="10" r="2.2" fill="#B37A1D"/>'))+'<text x="34" y="14" font-size="8.5" font-weight="800" fill="'+C.ink+'">Xin xác nhận ngày giao</text><text x="34" y="25" font-size="8" fill="'+C.grey+'">HV 261202 · Hùng Vĩ · còn 30 phút</text>'))+
  T(24,58,A("in1",sh(70,88,72,5)+box3(132,84,10,u("fxPW"),"#F3F7FA",u("fxPS"),"#8DA2B4")+'<rect width="132" height="20" fill="'+u("fxRD")+'"/><text x="66" y="14" font-size="9" font-weight="800" text-anchor="middle" fill="#fff">THÁNG 12</text>'+
   [0,1,2].map(r=>[0,1,2,3,4].map(c=>{const n=7+r*5+c;return '<rect x="'+(7+c*24.5)+'" y="'+(26+r*19)+'" width="21" height="15" rx="3" fill="'+(n===9?"#fff":C.pale)+'" stroke="'+(n===9?C.ok:"#D3DFE8")+'"/><text x="'+(17.5+c*24.5)+'" y="'+(37+r*19)+'" font-size="8" font-weight="700" text-anchor="middle" fill="'+C.ink+'">'+n+'</text>'}).join("")).join("")+
   T(56,26,A("pop2",'<rect width="21" height="15" rx="3" fill="'+u("fxOK")+'"/><text x="10.5" y="11" font-size="8.5" font-weight="900" text-anchor="middle" fill="#fff">9</text>'))))+
  tap(92,92,2)+
  T(244,96,A("in3",sh(0,40,34,5)+'<circle r="33" fill="#fff" stroke="#D3DFE8" stroke-width="2"/><circle r="27" fill="none" stroke="#E3EBF1" stroke-width="7"/><circle class="ng-ring" pathLength="1" r="27" fill="none" stroke="'+C.ok+'" stroke-width="7" stroke-linecap="round" transform="rotate(-90)"/><text y="4" font-size="15" font-weight="900" text-anchor="middle" fill="'+C.ink+'">12&#8242;</text><text y="15" font-size="6.5" font-weight="700" text-anchor="middle" fill="'+C.grey+'">/ 30 phút</text>'))+
  T(270,46,A("ng-plane",plane()))+T(290,138,A("pop4",check(12)))
 },
 pi(){return bg()+
  T(30,16,A("pi-doc",paper(98,126,7,"PROFORMA INVOICE",C.ink,{fs:7.5})+'<rect x="8" y="100" width="82" height="16" rx="3" fill="'+C.cream+'"/><text x="12" y="111" font-size="8" font-weight="800" fill="#6B4E12">Tổng 35.067.480</text>'))+
  T(48,100,A("pi-env",env(62,38,"PI")))+
  '<path class="dr3" pathLength="1" d="M84 104C130 40 200 30 238 58" fill="none" stroke="'+C.steel+'" stroke-width="2" stroke-dasharray="1"/>'+
  T(238,62,building(58,86,"NPP"))+
  T(162,46,A("in4",clock3(17)+'<text y="34" font-size="8.5" font-weight="800" text-anchor="middle" fill="'+C.ok+'">≤ 3 giờ</text>'))+T(296,40,A("pop4",check(12)))
 },
 chot(){return bg()+
  T(22,62,building(62,86,"NPP"))+
  T(56,70,A("ch-env",env(48,30)))+
  T(196,14,phone(88,142))+
  T(203,28,A("in2",'<rect width="74" height="16" fill="'+u("fxINK")+'"/><text x="5" y="11" font-size="7.5" font-weight="800" fill="#fff">Re: Xác nhận + PI</text><rect x="5" y="22" width="56" height="3.5" rx="1.7" fill="#C9D8E4"/><rect x="5" y="30" width="44" height="3.5" rx="1.7" fill="#C9D8E4"/>'+T(5,42,'<rect width="64" height="22" rx="5" fill="#DDF0E7" stroke="'+C.ok+'"/><text x="6" y="14.5" font-size="8" font-weight="900" fill="'+C.okd+'">Đồng ý</text>'+T(54,11,check(6.5)))+'<rect x="5" y="72" width="60" height="3.5" rx="1.7" fill="#DCE6EE"/><rect x="5" y="80" width="40" height="3.5" rx="1.7" fill="#DCE6EE"/>'))+
  T(201,26,'<rect class="flash3" width="78" height="118" rx="4" fill="#fff"/>')+
  T(196,14,A("pop3",'<path d="M-6 10V-6H10M78 -6H94V10M94 132V148H78M10 148H-6V132" fill="none" stroke="#F2B33D" stroke-width="3.2" stroke-linecap="round"/>'))+
  T(100,24,A("pop4",pill(66,"Sẵn sàng",u("fxOK"))))+T(126,104,A("in4",avatar("#2E7D6B","")+T(18,-14,A("ring4",'<path d="M-5 3a5 5 0 1110 0c0 2 1.5 3 1.5 3h-13s1.5-1 1.5-3" fill="'+u("fxAM")+'" stroke="#B37A1D"/>'))+'<text y="38" font-size="8" font-weight="800" text-anchor="middle" fill="'+C.ink+'">Đàm Hà</text>'))
 },
 lay(){const sx=[[20,18],[52,18],[22,66]];return bg()+
  T(12,22,shelf(122,126,[42,90])+T(70,16,carton(40,26,8))+T(80,64,carton(36,26,8)))+
  T(150,12,A("in1",paper(58,46,3,"Phiếu lấy",C.ok)))+
  T(176,78,A("in2",'<path d="M0 6L22 0 26 9 6 16z" fill="'+u("fxINK")+'"/><rect x="8" y="12" width="9" height="20" rx="3" fill="'+u("fxINKS")+'" transform="rotate(-14 12 22)"/>'))+
  '<path class="o2" d="M176 82L54 52" stroke="#E5484D" stroke-width="2.4" stroke-linecap="round" opacity=".9"/><circle class="o2" cx="54" cy="52" r="5" fill="#E5484D" opacity=".5"/>'+
  T(206,106,sh(48,42,52,5)+'<path d="M0 2H92L84 38H8Z" fill="'+u("fxST")+'" stroke="#35597A"/><path d="M0 2H92L98 -4H6Z" fill="#9DBAD2" stroke="#35597A"/><path d="M14 12H78M16 22H76" stroke="#ffffff40" stroke-width="2"/>'+wheel(18,42)+wheel(76,42))+
  sx.map((p,i)=>T(12+p[0],22+p[1],A("lay-fly",prod(24,20),"--d:"+(i*.25)+"s;--tx:"+(206+14+i*24-12-p[0])+"px;--ty:"+(106-20-22-p[1]+4)+"px"))).join("")+
  T(220,134,A("pop4",pill(64,"Đủ 3/3",u("fxOK"))))+T(300,98,A("pop4",check(11)))
 },
 tem(){return bg()+
  T(16,140,'<rect width="288" height="7" rx="2" fill="'+u("fxWD")+'"/><rect x="10" y="7" width="7" height="30" fill="#7A5631"/><rect x="270" y="7" width="7" height="30" fill="#7A5631"/>')+
  T(92,70,prod(76,70,12))+
  T(222,82,sh(36,58,40,4)+box3(70,56,12,u("fxGR"),"#F6F8FA",u("fxRO"),"#7C8C9A")+'<rect x="10" y="40" width="50" height="6" rx="3" fill="#22323E"/><circle cx="58" cy="12" r="4" fill="'+C.ok+'"/><rect x="8" y="9" width="30" height="7" rx="2" fill="#B9D0E2"/>')+
  T(237,116,A("tem-lab",'<rect x="1" y="1.5" width="40" height="22" rx="2" fill="#10212E" opacity=".15"/><rect width="40" height="22" rx="2" fill="#fff" stroke="#8DA2B4"/><text x="4" y="8" font-size="5.5" font-weight="800" fill="'+C.ink+'">TEM PHỤ</text>'+[0,1,2,3,4,5,6,7,8,9].map(i=>'<rect x="'+(4+i*3.2)+'" y="11" width="'+(i%3?1.2:2)+'" height="8" fill="#22323E"/>').join("")))+
  T(84,58,A("in3",'<rect width="92" height="86" rx="10" fill="#BFD7EA" fill-opacity=".25" stroke="'+C.steel+'" stroke-width="2" stroke-dasharray="5 4"/><path d="M8 6c20-4 50-4 76 0" stroke="#fff" stroke-width="3" opacity=".7" fill="none" stroke-linecap="round"/>'))+
  T(16,96,A("in4",prod(30,28,6)+T(6,6,'<rect width="18" height="10" rx="1.5" fill="#fff" stroke="#8DA2B4"/>')))+T(52,96,A("in4",prod(30,28,6)+T(6,6,'<rect width="18" height="10" rx="1.5" fill="#fff" stroke="#8DA2B4"/>'),"--d:.2s"))+
  T(200,18,A("pop4",pill(70,"3/3 hộp",u("fxOK"))))+T(284,28,A("pop4",check(11)))
 },
 kiem(){return bg()+
  [0,1,2].map(i=>T(118+i*30,84,A("kiem-fall",prod(22,20,5),"--d:"+(i*.2)+"s"))).join("")+
  T(104,92,carton(118,56,16,0))+
  T(104,92,A("kiem-flap",'<path d="M0 0L-14 -26H50L59 0Z" fill="'+u("fxKT")+'" stroke="'+C.kraftD+'"/>'))+
  T(163,92,A("kiem-flap",'<path d="M0 0L-4 -30H62L59 0Z" fill="'+u("fxKF")+'" stroke="'+C.kraftD+'"/>'))+
  T(104,88,A("tape3",'<rect width="128" height="7" rx="1.5" fill="'+C.tape+'" stroke="#C9A46E" stroke-width=".8"/>'))+
  T(254,36,A("in2",avatar("#3A6EA5","1")))+T(288,36,A("in2",avatar("#2E9E6B","2"),"--d:.15s"))+
  T(14,24,A("in2",'<rect x="3" y="4" width="80" height="76" rx="8" fill="#10212E" opacity=".12"/><rect width="80" height="76" rx="8" fill="#fff" stroke="'+C.line+'"/><text x="8" y="15" font-size="8" font-weight="800" fill="'+C.ink+'">Kiểm chéo</text>'+
   [0,1,2].map(i=>'<rect x="8" y="'+(24+i*17)+'" width="44" height="4" rx="2" fill="#C9D8E4"/>'+T(66,26+i*17,A("pop2",check(6),"--d:"+(.35+i*.3)+"s"))).join("")))+
  T(120,118,A("pop4",'<rect x="1" y="2" width="56" height="20" rx="2" fill="#10212E" opacity=".14"/><rect width="56" height="20" rx="2" fill="#fff" stroke="'+C.ink+'" stroke-width="1.2"/><text x="28" y="14" font-size="9.5" font-weight="900" text-anchor="middle" fill="'+C.ink+'">THÙNG 1</text>'))+
  '<rect class="flash4" width="320" height="180" rx="14" fill="#fff"/>'+T(290,128,A("pop4",check(12)))
 },
 tt(){return bg()+
  T(20,16,phone(86,144))+
  T(26,34,A("tt-note",'<rect width="74" height="34" rx="6" fill="#fff" stroke="'+C.line+'"/><circle cx="11" cy="11" r="6" fill="'+u("fxOK")+'"/><text x="11" y="13.5" font-size="7" font-weight="900" text-anchor="middle" fill="#fff">đ</text><text x="21" y="12" font-size="7" font-weight="800" fill="'+C.ink+'">Báo có</text><text x="6" y="27" font-size="9" font-weight="900" fill="'+C.okd+'">+35.067.480</text>'))+
  T(124,28,'<text y="-6" font-size="8.5" font-weight="800" fill="'+C.ink+'">Đã nhận / Giá trị PI</text><rect width="176" height="16" rx="8" fill="#DCE6EE"/>'+A("grow2",'<rect width="176" height="16" rx="8" fill="'+u("fxOK")+'"/><rect x="4" y="2" width="168" height="5" rx="2.5" fill="#fff" opacity=".3"/>')+'<text x="176" y="28" font-size="8" font-weight="800" text-anchor="end" fill="'+C.grey+'">35.067.480 đ</text>')+
  [0,1,2].map(i=>T(150+i*44,20,A("tt-coin",coin(8),"--d:"+(i*.25)+"s"))).join("")+
  T(196,64,'<rect width="108" height="62" rx="10" fill="#fff" stroke="'+C.steel+'" stroke-width="1.6" stroke-dasharray="5 4"/><text x="54" y="58" font-size="7.5" font-weight="700" text-anchor="middle" fill="'+C.grey+'">Chứng từ thanh toán</text>')+
  T(128,62,A("tt-unc",paper(46,58,3,"UNC",C.ok)))+
  T(140,134,A("in4",sh(13,14,16,3)+T(13,0,A("tt-shackle",'<path d="M-7 0V-7a7 7 0 0114 0V0" fill="none" stroke="#7C8C9A" stroke-width="3.4"/>'))+'<rect x="0" y="-1" width="26" height="18" rx="4" fill="'+u("fxAM")+'" stroke="#B37A1D"/><circle cx="13" cy="7" r="2.6" fill="#7A5214"/>'))+
  T(186,136,A("pop4",pill(76,"Giao được",u("fxOK"))))
 },
 hq(){return bg()+
  T(34,16,paper(124,130,0,"TỜ KHAI HẢI QUAN",C.ink,{fs:8})+[0,1,2,3,4].map(i=>'<rect x="10" y="'+(28+i*18)+'" width="34" height="4" rx="2" fill="#B9CBD9"/><path class="dr2" pathLength="1" d="M50 '+(30+i*18)+'H'+(110-(i%2)*24)+'" stroke="'+C.ink+'" stroke-width="2.4" stroke-linecap="round" style="--d:'+(i*.15)+'s"/>').join(""))+
  T(74,92,A("hq-mark",'<g transform="rotate(-12)"><rect width="74" height="28" rx="5" fill="none" stroke="'+C.bad+'" stroke-width="3"/><text x="37" y="12" font-size="7" font-weight="900" text-anchor="middle" fill="'+C.bad+'">ĐÃ</text><text x="37" y="22" font-size="8.5" font-weight="900" text-anchor="middle" fill="'+C.bad+'">THÔNG QUAN</text></g>'))+
  T(186,4,A("hq-stamp",'<rect x="18" y="0" width="22" height="34" rx="9" fill="'+u("fxWD")+'"/><rect x="0" y="32" width="58" height="16" rx="3" fill="'+u("fxINK")+'"/><rect x="2" y="47" width="54" height="5" rx="1" fill="'+u("fxRD")+'"/>'))+
  T(210,104,A("hq-ship",sh(46,42,52,5)+box3(92,38,12,u("fxST"),"#9DBAD2",u("fxSTS"),"#35597A")+[0,1,2,3,4,5,6].map(i=>'<path d="M'+(10+i*12)+' 5V33" stroke="#ffffff45" stroke-width="2"/>').join("")+'<text x="46" y="24" font-size="8" font-weight="900" text-anchor="middle" fill="#fff">EXPORT</text>'))+
  T(296,36,A("pop4",check(12)))
 },
 giao(){return bg()+
  '<rect x="0" y="156" width="320" height="24" fill="#B9C7D3"/>'+A("gi-road",'<path d="M0 168H460" stroke="#fff" stroke-width="3" stroke-dasharray="18 14"/>')+
  T(18,96,A("gi-load",carton(34,26,8)+T(0,-28,carton(34,26,8))+T(38,0,carton(34,26,8))))+
  T(120,98,A("gi-truck",truck()))+
  T(258,60,A("gi-bld",building(50,88,"NPP")))+
  T(14,22,A("in3",paper(78,90,3,"PHIẾU XUẤT KHO",C.ink,{fs:6.5})+'<path class="dr3" pathLength="1" d="M12 76c6-10 10 6 16-2s8-8 12 0 10-4 14 2" fill="none" stroke="'+C.blue+'" stroke-width="2" stroke-linecap="round" style="--d:.5s"/><path d="M10 82H68" stroke="#B9CBD9"/>'))+
  T(14,22,A("pop4",'<path d="M-6 8V-6H8M72 -6H86V8M86 84V98H72M8 98H-6V84" fill="none" stroke="#F2B33D" stroke-width="3" stroke-linecap="round"/>'))+
  '<rect class="flash4" x="8" y="16" width="90" height="102" rx="4" fill="#fff"/>'+
  T(110,24,A("pop4",pill(64,"Đúng hạn",u("fxOK"))))
 },
 vat(){return bg()+
  T(34,14,paper(118,134,0,"HOÁ ĐƠN GTGT",C.bad,{fs:8.5})+[0,1,2,3,4].map(i=>'<path class="dr2" pathLength="1" d="M10 '+(32+i*14)+'H'+(108-(i%3)*18)+'" stroke="#9FB3C4" stroke-width="3.2" stroke-linecap="round" style="--d:'+(i*.15)+'s"/>').join("")+
   A("in2",'<rect x="8" y="104" width="102" height="16" rx="3" fill="'+C.cream+'"/><text x="12" y="115" font-size="8" font-weight="800" fill="#6B4E12">Tổng cộng (gồm VAT)</text>'))+
  T(144,40,A("pop3",'<text font-size="8" font-weight="900" text-anchor="end" fill="'+C.bad+'">Số 0001234</text>'))+
  T(124,92,A("pop3",'<circle r="20" fill="none" stroke="'+C.bad+'" stroke-width="2.6" opacity=".85"/><circle r="15" fill="none" stroke="'+C.bad+'" stroke-width="1" opacity=".85"/><text y="3" font-size="7.5" font-weight="900" text-anchor="middle" fill="'+C.bad+'">ĐÃ KÝ</text>'))+
  T(206,44,A("in4",sh(44,44,44,4)+'<path d="M18 40a18 18 0 01-2-36 24 24 0 0146 4 16 16 0 0110 32z" fill="'+u("fxPW")+'" stroke="'+C.steel+'" stroke-width="1.6"/>'+T(40,14,A("vat-up",'<path d="M0 22V0M-8 8L0 0 8 8" stroke="'+C.ok+'" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'))))+
  T(196,104,A("pop4",pill(80,"Đã xuất HĐ",u("fxOK"))))+T(296,40,A("pop4",check(12)))
 },
 issue(){return bg()+
  T(32,78,carton(92,62,14)+'<path d="M64 0l8 14-6 8 10 10" fill="none" stroke="#5C4321" stroke-width="2" stroke-linejoin="round"/>')+
  T(80,26,A("in1",A("pulse",'<path d="M0 -22L22 16H-22Z" fill="'+u("fxAM")+'" stroke="#B37A1D" stroke-width="1.4" stroke-linejoin="round"/><path d="M0 -8V5M0 10v.5" stroke="#5C3A08" stroke-width="3.2" stroke-linecap="round"/>')))+
  T(168,20,A("in2",'<rect x="2" y="3" width="124" height="32" rx="16" fill="#10212E" opacity=".14"/><rect width="124" height="32" rx="16" fill="#fff" stroke="'+C.bad+'" stroke-width="2"/><text x="62" y="20.5" font-size="11" font-weight="900" text-anchor="middle" fill="'+C.bad+'">Báo sự cố</text>'))+tap(270,44,2)+
  T(244,126,clock3(22,A("is-hand",'<path d="M0 0V-13" stroke="'+C.ink+'" stroke-width="2.6" stroke-linecap="round"/>'))+A("pop3",'<rect x="28" y="-10" width="6" height="20" rx="2" fill="'+C.ink+'"/><rect x="38" y="-10" width="6" height="20" rx="2" fill="'+C.ink+'"/>'))+
  T(152,58,A("in4",'<path d="M0 0H138V30H22L10 40V30H0Z" fill="#fff" stroke="'+C.line+'" stroke-width="1.4"/><text x="10" y="19" font-size="8.5" font-weight="800" fill="'+C.okd+'">Đã xử lý · làm tiếp</text>'+T(124,15,check(8))))
 },
 assign(){const P=[["H","#3A6EA5"],["T","#2E9E6B"],["P","#8F5B0E"]];return bg()+
  P.map((p,i)=>T(26,36+i*42,avatar(p[1],p[0]))+'<rect x="50" y="'+(28+i*42)+'" width="254" height="20" rx="6" fill="#fff" stroke="#D3DFE8"/>').join("")+
  '<rect class="in1" x="52" y="30" width="44" height="16" rx="4" fill="'+u("fxOK")+'"/><rect class="in1" x="52" y="114" width="60" height="16" rx="4" fill="'+u("fxOK")+'"/>'+
  T(100,30,A("as-move",'<rect width="70" height="16" rx="4" fill="'+u("fxAM")+'"/><text x="35" y="11" font-size="7.5" font-weight="800" text-anchor="middle" fill="#5C3A08">Lấy hàng</text>'))+
  T(56,72,A("as-blk",'<rect width="92" height="16" rx="4" fill="'+u("fxST")+'"/><text x="46" y="11" font-size="7.5" font-weight="800" text-anchor="middle" fill="#fff">Dán tem</text>',"--d:.15s"))+
  T(116,114,A("as-blk",'<rect width="66" height="16" rx="4" fill="'+u("fxINK")+'"/><text x="33" y="11" font-size="7.5" font-weight="800" text-anchor="middle" fill="#fff">Kiểm</text>',"--d:.3s"))+
  tap(128,40,3)+
  T(220,150,A("pop4",pill(64,"Đã gửi",u("fxOK"))))+T(196,154,A("ng-plane",plane()))
 },
 hours(){return bg()+
  T(64,92,A("in1",clock3(34)))+
  T(126,40,'<text y="-8" font-size="8.5" font-weight="800" fill="'+C.ink+'">Giờ làm hôm nay</text><rect width="176" height="20" rx="6" fill="#fff" stroke="#D3DFE8"/>'+
   T(4,3,A("grow1",'<rect width="70" height="14" rx="4" fill="'+u("fxOK")+'"/>'))+T(90,3,A("ho-edit",'<rect width="80" height="14" rx="4" fill="'+u("fxOK")+'"/>'))+
   '<text x="4" y="32" font-size="7.5" fill="'+C.grey+'">8:15 – 12:00</text><text x="92" y="32" font-size="7.5" fill="'+C.grey+'">13:00 – 17:00</text>')+
  tap(254,50,2)+
  T(140,92,A("o3",pill(100,"Chờ xác nhận",u("fxAM"),"#4D3208")))+
  T(140,92,A("in4",pill(100,"Đã xác nhận",u("fxOK"))))+T(306,102,A("pop4",check(10)))
 }
};
SC.avail=SC.hours;SC.behind=SC.assign;

/* ===== lời hướng dẫn 4 nhịp + quy tắc SOP ===== */
const G={
 po:{t:"Tiếp nhận PO",who:"Đàm Việt",lc:"#3A6EA5",c:["Nhận PO từ NPP","Kiểm tra mã hàng, số lượng","Tạo đơn: mã, SL, thùng","Đính kèm PO"],r:"Mỗi NPP tối đa 3 đơn lớn + 5 đơn bổ sung / tháng."},
 ton:{t:"Kiểm tồn kho",who:"Đàm Việt",lc:"#3A6EA5",c:["Mở đơn","Đối chiếu tồn kho từng mã","Ghi rõ phần thiếu (nếu có)","Xác nhận ⇒ xin ngày giao"],r:"Thiếu hàng vẫn xin ngày giao, ghi rõ phần thiếu."},
 ngay:{t:"Xác nhận ngày giao",who:"Đàm Hà",lc:"#2E7D6B",c:["Nhận yêu cầu","Chọn ngày giao","Xác nhận","Đàm Việt gửi PI"],r:"Trong 30 phút làm việc."},
 pi:{t:"Gửi xác nhận + PI cho NPP",who:"Đàm Việt",lc:"#3A6EA5",c:["Lập PI","Gửi email xác nhận + PI","NPP nhận","Tải PI, nhập giá trị đơn"],r:"Trong 3 giờ làm việc từ lúc nhận PO."},
 chot:{t:"NPP chốt đơn",who:"Đàm Việt",lc:"#3A6EA5",c:["NPP trả lời","NPP đồng ý đơn","Tải ảnh email xác nhận","Đàm Hà giao việc đóng gói"],r:"Chỉ chuyển đóng gói khi có email NPP đồng ý."},
 lay:{t:"Lấy hàng",who:"Nhân viên kho",lc:"#2E9E6B",c:["Xem phiếu lấy hàng","Đối chiếu mã trên kệ","Lấy đủ số lượng","Chụp ảnh ⇒ Hoàn thành"],r:"Lấy hàng xong mới dán tem."},
 tem:{t:"Dán tem, đóng gói",who:"Nhân viên kho",lc:"#2E9E6B",c:["In tem phụ","Dán tem đúng vị trí","Đóng gói từng hộp","Chụp ảnh ⇒ Hoàn thành"],r:"Thiếu tem, vật tư ⇒ Báo sự cố."},
 kiem:{t:"Kiểm, đóng thùng",who:"Nhân viên kho · 2 người",lc:"#2E9E6B",c:["Xếp hàng vào thùng","Kiểm chéo từng mã","Đóng nắp, dán băng keo","Dán số thùng ⇒ chụp ảnh"],r:"Kiểm cặp 2 người."},
 tt:{t:"Xác nhận thanh toán",who:"Kế toán",lc:"#8F5B0E",c:["Nhận báo có","Đối chiếu với giá trị PI","Tải chứng từ thanh toán","Đủ tiền ⇒ mở khoá giao"],r:"Chưa đủ tiền thì chưa giao."},
 hq:{t:"Thủ tục hải quan",who:"Xuất nhập khẩu",lc:"#6B5CA5",c:["Lập tờ khai","Khai mã hàng, số lượng","Thông quan","Tải tờ khai ⇒ xác nhận"],r:"Chỉ đơn xuất khẩu."},
 giao:{t:"Giao hàng",who:"Đàm Hà",lc:"#2E7D6B",c:["Xếp thùng lên xe","Giao đúng ngày hẹn","NPP ký phiếu xuất kho","Chụp phiếu ⇒ xác nhận"],r:"Chỉ giao khi đủ tiền (và đã thông quan nếu xuất khẩu)."},
 vat:{t:"Xuất HĐ VAT",who:"Kế toán",lc:"#8F5B0E",c:["Hàng đã giao","Lập hoá đơn","Ghi số hoá đơn","Tải hoá đơn ⇒ đóng đơn"],r:"Trong ngày giao hàng."},
 issue:{t:"Báo sự cố",who:"Nhân viên kho",lc:"#A8331F",c:["Phát hiện vướng mắc","Báo sự cố, ghi rõ","Đồng hồ dừng","Đàm Hà xử lý ⇒ làm tiếp"],r:"Cần NPP đồng ý ⇒ Đàm Việt hỏi NPP."},
 assign:{t:"Phân việc đóng gói",who:"Đàm Hà",lc:"#2E7D6B",c:["Xem giờ làm từng người","Phân việc tự động","Điều chỉnh nếu cần","Gửi giao việc"],r:"Khâu sau làm khi khâu trước cùng thùng đã xong."},
 hours:{t:"Khai giờ làm",who:"Nhân viên kho",lc:"#2E7D6B",c:["Xem giờ làm mặc định","Sửa giờ / báo nghỉ","Gửi","Đàm Hà xác nhận"],r:"Khai trước tối đa 10 ngày làm việc."}
};
G.avail=G.hours;G.behind=Object.assign({},G.assign,{t:"Việc đang chậm"});
const FLOW=["po","ton","ngay","pi","chot","lay","tem","kiem","tt","hq","giao","vat"];
const PHASES=[["Nhận đơn",["po","ton"]],["Chốt với NPP",["ngay","pi","chot"]],["Chuẩn bị hàng",["lay","tem","kiem"]],["Nhận tiền",["tt"]],["Giao hàng",["hq","giao"]],["Hoá đơn",["vat"]],["Kho: sắp việc & sự cố",["assign","hours","issue"]]];

/* ===== dựng cảnh ===== */
function scene(k,o){o=o||{};const f=SC[k];if(!f)return "";defs();
  const ph=o.ph!=null?o.ph:o.still?-7.2:phase();
  return '<div class="fx fx-'+esc(k)+(o.still?" still":"")+'" style="--ph:'+ph.toFixed(2)+'s" role="img" aria-label="'+esc((G[k]||{}).t||"")+'"><svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid meet">'+f()+'</svg></div>'}
function ticker(k,ph){const g=G[k];if(!g)return "";return '<div class="fxtick" style="--ph:'+ph.toFixed(2)+'s">'+g.c.map((c,i)=>'<span><b>'+(i+1)+'</b>'+esc(c)+'</span>').join("")+'</div>'}
const playIco='<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" opacity=".14"/><path d="M10 8l6 4-6 4z" fill="currentColor"/></svg>';
function art(k,o){o=o||{};if(!SC[k])return "";const ph=phase();
  return '<div class="fxa-art'+(o.dark?" fxdark":"")+'">'+scene(k,{ph})+'<div class="fxside"><div class="fxprog" style="--ph:'+ph.toFixed(2)+'s"><i></i><i></i><i></i><i></i></div>'+ticker(k,ph)+'<button type="button" class="fxhow" data-fxk="'+esc(k)+'">'+playIco+'Xem cách làm</button></div></div>'}
function glyph(k){return SC[k]?'<span class="fxgl" aria-hidden="true">'+scene(k)+'</span>':""}

/* ===== trình phát "Cách làm" ===== */
let OV=null,CUR=null,LIST=FLOW;
function closeOv(){if(OV){OV.remove();OV=null;document.removeEventListener("keydown",onKey,true)}}
function onKey(e){if(!OV)return;if(e.key==="Escape"){e.preventDefault();e.stopPropagation();if(CUR&&OV.dataset.from==="g")gallery(OV.dataset.who);else closeOv()}
  else if(CUR&&e.key==="ArrowRight")step(1);else if(CUR&&e.key==="ArrowLeft")step(-1);else if(CUR&&e.key===" "&&e.target===document.body){e.preventDefault();togglePause()}}
function mount(html,from){if(!OV){OV=document.createElement("div");OV.id="fxov";OV.setAttribute("role","dialog");OV.setAttribute("aria-modal","true");document.body.appendChild(OV);document.addEventListener("keydown",onKey,true);
  OV.addEventListener("click",e=>{if(e.target===OV)closeOv()})}
  OV.dataset.from=from||"";OV.innerHTML=html;const f=OV.querySelector("[data-fxfocus]")||OV.querySelector("button");if(f)f.focus({preventScroll:true})}
function player(k,opt){opt=opt||{};k=SC[k]?k:"po";const g=G[k];CUR=k;
  if(opt.list)LIST=opt.list;if(LIST.indexOf(k)<0)LIST=FLOW.indexOf(k)>=0?FLOW:[k];
  const i=LIST.indexOf(k),ph=opt.beat!=null?-(opt.beat*2):0;
  mount('<div class="fxpl"><button class="fxx" data-fxclose aria-label="Đóng">✕</button><div class="stage">'+scene(k,{ph})+'<div class="fxprog" style="--ph:'+ph+'s"><i></i><i></i><i></i><i></i></div></div>'+
   '<div class="side"><span class="lanec" style="background:'+g.lc+'">'+esc(g.who)+'</span><div><div class="no">'+(LIST.length>1?"Bước "+(i+1)+" / "+LIST.length:"")+'</div><h3>'+esc(g.t)+'</h3></div>'+
   '<ol class="fxbeats" style="--ph:'+ph+'s">'+g.c.map((c,j)=>'<li><button type="button" data-fxbeat="'+j+'"><b>'+(j+1)+'</b><span>'+esc(c)+'</span></button></li>').join("")+'</ol>'+
   '<div class="fxrule"><b>LƯU Ý</b>'+esc(g.r)+'</div>'+
   '<div class="fxctl">'+(LIST.length>1?'<button class="btn sm" data-fxstep="-1" '+(i<=0?"disabled":"")+'>‹ Trước</button>':"")+'<button class="btn sm" data-fxpause data-fxfocus>Tạm dừng</button><button class="btn sm" data-fxbeat="0">Xem lại</button>'+(LIST.length>1?'<button class="btn sm pri" data-fxstep="1" '+(i>=LIST.length-1?"disabled":"")+'>Bước sau ›</button>':"")+(opt.from==="g"||(OV&&OV.dataset.from==="g")?'<button class="btn sm" data-fxgal>Tất cả các bước</button>':"")+'</div></div></div>',opt.from||(OV&&OV.dataset.from)||"");
  if(opt.from==="g"&&opt.who!=null)OV.dataset.who=opt.who}
function step(d){const i=LIST.indexOf(CUR)+d;if(i>=0&&i<LIST.length)player(LIST[i])}
function togglePause(){const p=OV&&OV.querySelector(".fxpl");if(!p)return;p.classList.toggle("paused");const b=OV.querySelector("[data-fxpause]");if(b)b.textContent=p.classList.contains("paused")?"Phát tiếp":"Tạm dừng"}
function gallery(who,mine){CUR=null;const nv=who==="nv";
  const ph=PHASES.map(([n,ks])=>{ks=ks.filter(k=>!nv||["lay","tem","kiem","issue","hours"].includes(k));if(!ks.length)return "";
    return '<div class="ph">'+esc(n)+'<i></i></div><div class="fxgrid">'+ks.map(k=>'<button class="fxtile'+(mine&&mine.indexOf(k)>=0?" mine":"")+'" data-fxtile="'+k+'">'+scene(k,{still:1})+'<span class="tt"><span class="sn">'+(FLOW.indexOf(k)>=0?FLOW.indexOf(k)+1:"•")+'</span><b>'+esc(G[k].t)+'</b></span><span class="who">'+esc(G[k].who)+'</span></button>').join("")+'</div>'}).join("");
  mount('<div class="fxgal"><button class="fxx" data-fxclose aria-label="Đóng">✕</button><h2>Cách làm từng bước</h2><div class="small muted">'+"Chạm một bước để xem."+'</div>'+
   '<div class="row" style="gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn sm pri" data-fxtile="'+(nv?"lay":"po")+'" data-fxfocus>'+playIco+'Xem từ đầu</button><button class="btn sm" data-fxintro>Xem lại mở đầu</button></div>'+ph+'</div>',"g");
  OV.dataset.who=who||"";
  /* rê chuột / chạm vào ô thì cảnh chạy */
  OV.querySelectorAll(".fxtile").forEach(t=>{const s=t.querySelector(".fx");t.addEventListener("mouseenter",()=>s.classList.remove("still"));t.addEventListener("mouseleave",()=>s.classList.add("still"));
    t.addEventListener("focus",()=>s.classList.remove("still"));t.addEventListener("blur",()=>s.classList.add("still"))})}
document.addEventListener("click",e=>{
  const t=e.target.closest&&e.target.closest("[data-fxk],[data-fxtile],[data-fxclose],[data-fxstep],[data-fxbeat],[data-fxpause],[data-fxgal],[data-fxintro],[data-alm]");if(!t)return;
  if(t.dataset.fxk){e.preventDefault();e.stopPropagation();const k=t.dataset.fxk;if(OV)OV.dataset.from="";player(k,{list:FLOW.indexOf(k)>=0?FLOW:[k]});return}
  if(t.dataset.fxtile){const nv=OV&&OV.dataset.who==="nv";LIST=nv?["lay","tem","kiem","issue","hours"]:FLOW.concat(["assign","issue","hours"]);player(t.dataset.fxtile,{from:"g",who:OV&&OV.dataset.who});return}
  if(t.hasAttribute("data-fxclose")){closeOv();return}
  if(t.dataset.fxstep){step(+t.dataset.fxstep);return}
  if(t.dataset.fxbeat!=null&&CUR){player(CUR,{beat:+t.dataset.fxbeat});return}
  if(t.hasAttribute("data-fxpause")){togglePause();return}
  if(t.hasAttribute("data-fxgal")){gallery(OV&&OV.dataset.who);return}
  if(t.hasAttribute("data-fxintro")){closeOv();intro(true);return}
  if(t.dataset.alm){Alarm.act(t.dataset.alm);return}
},true);

/* ===== âm thanh: chuông reo, chuông tin mới, nhạc hoàn thành ===== */
let AC=null,MAS=null;
function ac(){try{const K=window.AudioContext||window.webkitAudioContext;if(!K)return null;if(!AC){AC=new K();const comp=AC.createDynamicsCompressor();comp.threshold.value=-10;comp.ratio.value=4;MAS=AC.createGain();MAS.gain.value=1;MAS.connect(comp);comp.connect(AC.destination)}if(AC.state==="suspended")AC.resume();return AC}catch(e){return null}}
function unlocked(){return !!(AC&&AC.state==="running")}
["pointerdown","keydown","touchstart"].forEach(ev=>window.addEventListener(ev,()=>{ac();setTimeout(()=>{const h=document.querySelector("#fxalarm .snd");if(h&&unlocked())h.remove()},120)},{passive:true,capture:true}));
function tone(f,at,len,vol,type){const a=AC;const o=a.createOscillator(),g=a.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,at);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(vol,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(g);g.connect(MAS);o.start(at);o.stop(at+len+.05)}
const SND={
  /* chuông báo thức: 2 tần số đan nhau, sóng vuông + sin cho to, rõ */
  alarm(){const a=ac();if(!a)return;const t=a.currentTime;for(let i=0;i<8;i++){const at=t+i*.13,f=i%2?2093:1568;tone(f,at,.11,.55,"square");tone(f,at,.12,.6,"sine")}},
  /* tin mới: 2 nốt "ding-dong" */
  msg(soft){const a=ac();if(!a)return;const t=a.currentTime,v=soft?.22:.45;tone(1318.5,t,.45,v);tone(1975.5,t+.16,.6,v)},
  /* hoàn thành: hợp âm đi lên */
  done(){const a=ac();if(!a)return;const t=a.currentTime;[1046.5,1318.5,1568,2093].forEach((f,i)=>tone(f,t+i*.09,.5-i*.05,.42));tone(2637,t+.4,.7,.18)},
  /* cảnh báo quá hạn (nhẹ hơn chuông báo thức) */
  warn(){const a=ac();if(!a)return;const t=a.currentTime;[0,.3].forEach(d=>{tone(880,t+d,.22,.5,"triangle");tone(660,t+d+.12,.24,.45,"triangle")})}
};
function vib(p){try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}}

/* ===== chuông reo (đồng hồ về 0, quá hạn): reo tới khi bấm Tắt, tối đa 3 phút; nhớ đã tắt theo từng việc ===== */
const OFFK="sf_alarm_off";
function offs(){try{return JSON.parse(localStorage.getItem(OFFK)||"{}")}catch(e){return {}}}
function setOff(id){const o=offs();const now=Date.now();Object.keys(o).forEach(k=>{if(now-o[k]>3*864e5)delete o[k]});o[id]=now;try{localStorage.setItem(OFFK,JSON.stringify(o))}catch(e){}}
const Alarm={on:null,timer:null,until:0,
  wasOff(id){return !!offs()[id]},
  start(o){/* o = {id, title, body, acts:[{k,t,fn}], kind:"alarm"|"warn"} */
    if(!o||!o.id||this.wasOff(o.id))return false;if(this.on&&this.on.id===o.id)return true;
    this.stop(true);this.on=o;this.until=Date.now()+3*60000;this.bar();this.ring();clearInterval(this.timer);
    this.timer=setInterval(()=>{if(!this.on)return;if(Date.now()>this.until){clearInterval(this.timer);this.timer=null;this.bar(1);return}this.ring()},o.kind==="warn"?2600:1500);
    try{document.title="⏰ "+o.title}catch(e){}
    return true},
  ring(){if(!this.on)return;if(document.hidden&&!this.on.bg)return;(this.on.kind==="warn"?SND.warn:SND.alarm)();vib(this.on.kind==="warn"?[300,150,300]:[500,150,500,150,500]);
    const i=document.getElementById("runClockIco");if(i){i.classList.remove("shake");void i.offsetWidth;i.classList.add("shake")}},
  bar(quiet){let b=document.getElementById("fxalarm");const o=this.on;if(!o){if(b)b.remove();return}
    if(!b){b=document.createElement("div");b.id="fxalarm";b.setAttribute("role","alertdialog");b.setAttribute("aria-live","assertive");document.body.appendChild(b)}
    b.className=(o.kind==="warn"?"warn":"")+(quiet?" quiet":"");
    b.innerHTML='<span class="aic"><svg viewBox="-30 -32 60 66" width="54" height="58">'+clock3(20)+'</svg></span><div class="atx"><b>'+esc(o.title)+'</b><span>'+esc(o.body||"")+'</span>'+(!unlocked()?'<span class="snd">Chạm vào màn hình để bật âm thanh chuông</span>':"")+'</div>'+
     '<div class="aact">'+(o.acts||[]).map((a,i)=>'<button class="btn sm" data-alm="a'+i+'">'+esc(a.t)+'</button>').join("")+'<button class="btn sm off" data-alm="off" data-fxfocus>Tắt chuông</button></div>'},
  act(k){const o=this.on;if(!o)return;if(k==="off"){setOff(o.id);this.stop();return}const a=(o.acts||[])[+k.slice(1)];setOff(o.id);this.stop();if(a&&a.fn)a.fn()},
  stop(keep){clearInterval(this.timer);this.timer=null;const was=this.on;this.on=null;const b=document.getElementById("fxalarm");if(b)b.remove();try{vib(0)}catch(e){}
    if(was&&!keep)try{document.title=document.title.replace(/^⏰ .*$/,"MMH StockFlow · Xử lý đơn hàng")}catch(e){};const i=document.getElementById("runClockIco");if(i)i.classList.remove("shake")}
};

/* ===== hoàn thành 1 bước: dấu tích + pháo giấy + nhạc ===== */
function done(o){o=o||{};SND.done();vib([60,40,120]);if(RM()){return}
  const old=document.getElementById("fxdone");if(old)old.remove();
  const el=document.createElement("div");el.id="fxdone";el.setAttribute("aria-hidden","true");
  const cols=["#2E9E6B","#F2B33D","#3A6EA5","#E96A52","#D8B47E","#5A84A6"];let cf="";
  for(let i=0;i<22;i++){const a=(i/22)*Math.PI*2+Math.random()*.3,r=90+Math.random()*80;cf+='<i class="cf" style="background:'+cols[i%6]+';--x:'+Math.round(Math.cos(a)*r)+'px;--y:'+Math.round(Math.sin(a)*r-30)+'px;--r:'+Math.round(Math.random()*540-270)+'deg;'+(i%3?"":"border-radius:50%;")+'animation-delay:'+(.12+Math.random()*.12).toFixed(2)+'s"></i>'}
  el.innerHTML=cf+'<div class="card2"><svg class="ck" viewBox="0 0 72 72"><circle cx="36" cy="36" r="34" fill="#DDF0E7"/><circle class="ckc" pathLength="1" cx="36" cy="36" r="30" fill="none" stroke="#2E9E6B" stroke-width="5" transform="rotate(-90 36 36)"/><path class="ckp" pathLength="1" d="M22 37l10 10 19-21" fill="none" stroke="#2E9E6B" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg><b>'+esc(o.t||"Đã xong")+'</b>'+(o.s?'<div class="nx">'+o.s+'</div>':"")+'</div>';
  document.body.appendChild(el);setTimeout(()=>el.remove(),2300)}

/* ===== tin mới: chuông lắc + âm báo ===== */
function ping(lv){if(lv>=1)SND.msg(lv<2);const b=document.getElementById("bellBtn");if(b){b.classList.remove("ringing");void b.offsetWidth;b.classList.add("ringing");setTimeout(()=>b.classList.remove("ringing"),1500)}}

/* biểu tượng chặng (màn mở đầu) */
const SICO={nhan:'<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h4"/>',npp:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',kho:'<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',cho:'<path d="M2 7h11v9H2zM13 10h4l3 3v3h-7"/><circle cx="6" cy="17.5" r="1.8"/><circle cx="16" cy="17.5" r="1.8"/>',xong:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 9l2 2 4-4"/>'};
/* ===== màn mở đầu (1 lần / lần mở app) ===== */
function intro(force){
  if(!force){try{if(sessionStorage.getItem("sf_intro"))return;sessionStorage.setItem("sf_intro","1")}catch(e){}
    if(RM()||navigator.webdriver&&!/[?&]intro=1/.test(location.search))return}
  defs();const old=document.getElementById("fxintro");if(old)old.remove();
  const st=[["PO","nhan"],["Ngày giao","npp"],["Đóng gói","kho"],["Tiền về","tien"],["Giao hàng","cho"],["HĐ VAT","xong"]],X=i=>150+i*100;
  const ic={tien:'<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/>'};
  const svg='<svg viewBox="0 0 900 520" aria-hidden="true"><defs><clipPath id="fxIClip"><rect x="90" y="352" width="720" height="26" rx="11"/></clipPath></defs>'+
   '<circle class="i-glow" cx="450" cy="92" r="70" fill="url(#fxGLOW)"/>'+
   '<image class="i-logo" href="icons/icon-192.png?v=3" x="408" y="44" width="84" height="84"/>'+
   '<text class="i-title" x="450" y="186" font-size="44" font-weight="800" text-anchor="middle" fill="#fff" letter-spacing=".5">MMH StockFlow</text>'+
   '<rect class="i-line" x="390" y="202" width="120" height="3" rx="1.5" fill="#F2B33D"/>'+
   '<g class="i-belt"><rect x="90" y="356" width="720" height="22" rx="11" fill="#0F1E28"/><rect x="90" y="352" width="720" height="10" rx="5" fill="#3E6178"/>'+
   '<g clip-path="url(#fxIClip)"><g class="i-dash"><path d="M90 367H840" stroke="#ffffff30" stroke-width="5" stroke-dasharray="12 16"/></g></g>'+
   [0,1,2,3,4,5,6,7,8,9,10].map(i=>'<circle cx="'+(110+i*68)+'" cy="384" r="6" fill="#22394A" stroke="#4A6A80"/>').join("")+'</g>'+
   st.map((s,i)=>'<g transform="translate('+X(i)+' 282)"><g class="i-st" style="--i:'+i+'"><ellipse cx="0" cy="50" rx="30" ry="5" fill="#000" opacity=".22"/><rect x="-32" y="-32" width="64" height="64" rx="18" fill="#ffffff12" stroke="#ffffff40" stroke-width="1.5"/>'+
     '<rect class="i-on" style="--i:'+i+'" x="-32" y="-32" width="64" height="64" rx="18" fill="#2E9E6B" stroke="#7FD0AC" stroke-width="2"/>'+
     '<svg x="-16" y="-16" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(SICO[s[1]]||ic[s[1]])+'</svg></g>'+
     '<text class="i-lab" style="--i:'+i+'" y="-48" font-size="16" font-weight="700" text-anchor="middle" fill="#C9D9E6">'+s[0]+'</text></g>').join("")+
   '<g class="i-box"><g transform="translate(122 316)">'+carton(46,32,12)+'</g></g>'+
   '<text class="i-sub" x="450" y="452" font-size="19" text-anchor="middle" fill="#C9D9E6">Từ PO tới giao hàng</text>'+
   '</svg>';
  const el=document.createElement("div");el.id="fxintro";el.innerHTML=svg+'<button class="skip" type="button">Bỏ qua</button>';
  const end=()=>{if(!el.isConnected)return;el.classList.add("out");setTimeout(()=>el.remove(),480)};
  el.addEventListener("click",end);document.addEventListener("keydown",function k(){end();document.removeEventListener("keydown",k)},{once:true});
  document.body.appendChild(el);setTimeout(()=>{if(el.isConnected)el.remove()},4600);
}


/* ===== v3.1 · biểu tượng động cho ô số (Thống kê, Trạng thái, Đơn hàng, Hồ sơ): cùng chất liệu 3D, chuyển động lặp liên tục ===== */
function gear(r,n,fill){let d="";const t=n*2;for(let i=0;i<t;i++){const a0=i/t*Math.PI*2,a1=(i+1)/t*Math.PI*2,R=i%2?r*.78:r;d+=(i?"L":"M")+(R*Math.cos(a0)).toFixed(2)+" "+(R*Math.sin(a0)).toFixed(2)+"L"+(R*Math.cos(a1)).toFixed(2)+" "+(R*Math.sin(a1)).toFixed(2)}
  return '<path d="'+d+'Z" fill="'+fill+'" stroke="'+C.ink2+'" stroke-width=".8" stroke-linejoin="round"/><circle r="'+(r*.42)+'" fill="'+u("fxPW")+'" stroke="'+C.ink2+'" stroke-width=".8"/><circle r="'+(r*.16)+'" fill="'+C.ink+'"/>'}
function cal(w,h,day,col){return sh(w/2,h+3,w*.55,4)+'<rect x="2" y="3" width="'+w+'" height="'+h+'" rx="6" fill="#10212E" opacity=".14"/><rect width="'+w+'" height="'+h+'" rx="6" fill="'+u("fxPW")+'" stroke="#8DA2B4"/><path d="M0 6a6 6 0 016-6h'+(w-12)+'a6 6 0 016 6v8H0z" fill="'+(col||u("fxRD"))+'"/>'+
  '<rect x="'+(w*.25-2)+'" y="-4" width="4" height="9" rx="2" fill="'+C.ink2+'"/><rect x="'+(w*.75-2)+'" y="-4" width="4" height="9" rx="2" fill="'+C.ink2+'"/><text x="'+(w/2)+'" y="'+(h*.78)+'" font-size="'+(h*.48)+'" font-weight="800" text-anchor="middle" fill="'+C.ink+'">'+esc(day)+'</text>'}
const BT={ok:"#E3F3EA",bad:"#FBE5E1",warn:"#FDF0D5",ink:"#E6EEF5",amb:"#FBEFD6"};
const BG=t=>'<ellipse cx="60" cy="50" rx="52" ry="42" fill="'+BT[t]+'"/><ellipse cx="44" cy="30" rx="22" ry="12" fill="#fff" opacity=".45"/>';
const PLUS='<circle r="10" fill="'+u("fxOK")+'"/><path d="M-4.5 0h9M0 -4.5v9" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>';
const BD={
 neworder:()=>BG("ink")+T(28,62,box3(58,14,12,u("fxST"),"#9DBAD2",u("fxSTS")))+T(38,44,paper(36,24,1,""))+T(40,16,A("b-drop",paper(34,44,2,"PO",C.bad)))+T(28,62,'<rect width="58" height="14" fill="'+u("fxST")+'" opacity=".96"/><path d="M0 .5h58" stroke="#fff" stroke-opacity=".5"/>')+T(96,20,A("b-pop",PLUS)),
 proc:()=>BG("ink")+T(14,52,carton(38,26,10,0))+T(80,40,A("b-spin",gear(19,8,u("fxST"))))+T(98,66,A("b-spinr",gear(11,6,u("fxAM"))))+T(36,26,A("b-dots",'<circle cx="0" r="3" fill="'+C.ink+'"/><circle cx="9" r="3" fill="'+C.ink+'"/><circle cx="18" r="3" fill="'+C.ink+'"/>')),
 deliv:()=>BG("ok")+'<g class="b-road"><path d="M-10 74H130" stroke="#B8C6D2" stroke-width="3" stroke-dasharray="10 8"/></g>'+T(10,33,A("b-bob",truck()),"scale(.66)")+T(100,18,A("b-pop",check(11))),
 wh:()=>BG("ok")+T(8,72,'<rect width="104" height="8" rx="4" fill="'+u("fxINK")+'"/>'+[10,30,50,70,90].map(x=>T(x,4,'<g class="spin"><circle r="3.2" fill="'+u("fxRO")+'"/><path d="M-3 0h6" stroke="#5B6B78" stroke-width="1"/></g>')).join(""))+T(34,44,A("b-belt",carton(40,28,10,0)))+T(98,22,A("b-pop",check(11))),
 late:()=>BG("bad")+T(60,50,A("b-ring",'<circle r="30" fill="none" stroke="#E96A52" stroke-width="3"/>'))+T(60,48,A("b-shake",clock3(22))),
 soon:()=>BG("warn")+T(60,48,A("b-flip",'<path d="M-15 -28H15M-15 28H15" stroke="'+C.ink2+'" stroke-width="4" stroke-linecap="round"/><path d="M-12 -26C-12 -8 -2 -4 -2 0S-12 8 -12 26H12C12 8 2 4 2 0S12 -8 12 -26Z" fill="'+u("fxGL")+'" stroke="'+C.ink+'" stroke-width="1.6"/><path class="b-sandt" d="M-9 -22H9C9 -12 2 -6 0 -2C-2 -6 -9 -12 -9 -22Z" fill="'+u("fxAM")+'"/><path class="b-sandb" d="M-10 24H10C10 18 4 12 0 11C-4 12 -10 18 -10 24Z" fill="'+u("fxAM")+'"/><rect class="b-sandf" x="-.9" y="-2" width="1.8" height="22" fill="#D9962C"/>')),
 issue:()=>BG("bad")+T(60,52,A("b-ring",'<circle r="28" fill="none" stroke="#E96A52" stroke-width="3"/>'))+T(60,50,A("b-shake2",sh(0,26,22,4)+'<path d="M0 -26L25 20H-25Z" fill="'+u("fxRD")+'" stroke="#9E2B18" stroke-width="1.6" stroke-linejoin="round"/><path d="M0 -18L18 15H-18Z" fill="#fff" opacity=".2"/><rect x="-2.6" y="-9" width="5.2" height="16" rx="2.6" fill="#fff"/><circle cy="13" r="3" fill="#fff"/>')),
 today:()=>BG("ink")+T(34,24,A("b-float",cal(52,48,String(new Date().getDate()))))+T(64,62,truck(),"scale(.42)")+T(98,20,A("b-pop",check(10))),
 all:()=>BG("ink")+T(14,56,carton(36,24,9,0))+T(54,56,carton(36,24,9,0))+T(34,30,A("b-float",carton(36,24,9,0))),
 ngay:()=>BG("ink")+T(28,26,cal(50,46,String(new Date().getDate()),u("fxBL")))+T(86,62,A("b-pop",clock3(13))),
 pi:()=>BG("ink")+T(26,40,env(52,34,"PI"))+T(78,30,A("b-fly",plane(),"")),
 vat:()=>BG("amb")+T(30,14,paper(48,60,3,"VAT",C.ok))+T(76,62,A("b-stamp",'<circle r="15" fill="none" stroke="'+C.bad+'" stroke-width="3"/><circle r="10" fill="none" stroke="'+C.bad+'" stroke-width="1.4"/><path d="M-6 0l4 4 8-8" stroke="'+C.bad+'" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')),
 docs:()=>BG("amb")+T(36,22,A("b-slide",paper(40,44,3,"",C.ink)))+T(26,40,folder(68,40)),
 miss:()=>BG("bad")+T(26,40,folder(68,40))+T(40,22,paper(36,30,1,""))+T(92,26,A("b-ring2",'<circle r="12" fill="'+u("fxRD")+'"/><rect x="-1.8" y="-7" width="3.6" height="9" rx="1.8" fill="#fff"/><circle cy="5.4" r="2" fill="#fff"/>')),
 person:()=>BG("ok")+T(46,44,avatar(C.okd,""))+T(84,52,A("b-float",carton(26,18,7,0)))+T(96,22,A("b-pop",check(9))),
 money:()=>BG("amb")+T(34,64,A("b-coin1",coin(12)))+T(60,60,A("b-coin2",coin(12)))+T(86,64,A("b-coin3",coin(12)))
};
function badge(k){const f=BD[k];if(!f)return "";defs();return '<span class="fxb fxb-'+esc(k)+'" aria-hidden="true"><svg viewBox="0 0 120 96" preserveAspectRatio="xMidYMid meet">'+f()+'</svg></span>'}

window.FX={badge,scene,art,glyph,player,gallery,done,ping,intro,Alarm,SND,G,has:k=>!!SC[k],clock3:r=>'<svg viewBox="-30 -32 60 66" aria-hidden="true">'+clock3(r||20)+'</svg>'};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{defs();intro()});else{defs();intro()}
})();
