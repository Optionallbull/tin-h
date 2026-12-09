// "Sau cơn mưa" — one plate, four dry media: graphite, wax pencil, chalk and oil pastel.
// The scene is built on paper from back to front. All coordinates belong to a 16:9 sheet.
(() => {
  "use strict";
  function drawCaseArt(canvas) {
    if (!canvas) return;
    const W = 1440, H = 810;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let seed = 19780918;
    function unit() {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    const rand = (a, b) => a + unit() * (b - a);
    const pick = array => array[Math.floor(unit() * array.length)];
    const ink = "#222c36";
    const line = (x, y, X, Y, col, width = 1) => {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(X, Y);
      ctx.strokeStyle = col; ctx.lineWidth = width; ctx.stroke();
    };
    function path(points, close = true) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
      if (close) ctx.closePath();
    }
    function shape(points, col, border = null, width = 1) {
      path(points); ctx.fillStyle = col; ctx.fill();
      if (border) {ctx.strokeStyle = border; ctx.lineWidth = width; ctx.stroke();}
    }
    function box(x, y, w, h, col) {
      ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
    }
    function oval(x, y, rx, ry, col, angle = 0) {
      ctx.beginPath(); ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.fill();
    }
    function stroke(x, y, cx, cy, cx2, cy2, X, Y, col, width) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.bezierCurveTo(cx,cy,cx2,cy2,X,Y);
      ctx.strokeStyle = col; ctx.lineWidth = width; ctx.stroke();
    }
    function wash(x,y,X,Y,stops) {
      const gradient = ctx.createLinearGradient(x,y,X,Y);
      stops.forEach(([at,col]) => gradient.addColorStop(at,col));
      return gradient;
    }
    function clip(points, paint) {
      ctx.save(); path(points); ctx.clip(); paint(); ctx.restore();
    }
    // A broken pencil mark is several short strokes, with the pressure lifted in between.
    function pencil(x,y,X,Y,col,width = 1) {
      const dx = X-x, dy = Y-y, length = Math.hypot(dx,dy);
      const n = Math.max(1, Math.ceil(length/14));
      let px=x, py=y;
      ctx.beginPath(); ctx.moveTo(x,y);
      for(let i=1;i<=n;i++){
        const u=i/n, wobble=i===n?0:rand(-0.9,0.9);
        const nx=x+dx*u - dy/(length||1)*wobble;
        const ny=y+dy*u + dx/(length||1)*wobble;
        if(unit()<0.09 && i!==n){ctx.moveTo(nx,ny);}
        else{ctx.lineTo(nx,ny);}
        px=nx; py=ny;
      }
      ctx.strokeStyle=col; ctx.lineWidth=width; ctx.stroke();
    }
    function chalkPatch(x, y, rx, ry, cols, n, angle=-0.3) {
      for(let i=0;i<n;i++){
        const a=rand(0,Math.PI*2), r=Math.sqrt(unit());
        const px=x+Math.cos(a)*rx*r, py=y+Math.sin(a)*ry*r;
        const len=rand(1,6), t=angle+rand(-0.35,0.35);
        line(px,py,px+Math.cos(t)*len,py+Math.sin(t)*len,pick(cols),rand(0.45,1.9));
      }
    }
    ctx.lineCap="round"; ctx.lineJoin="round";

    // The rear wall holds cool violet underpainting where orange light misses the plaster.
    box(0,0,W,H,wash(660,10,1420,790,[[0,"#817a6b"],[.3,"#978575"],[.6,"#5a6465"],[1,"#354657"]]));
    const wallMarks=["#e0b78f3d","#263e4e28","#c8a08465","#756a792b","#e3c6a42b"];
    for(let i=0;i<3400;i++){
      const x=rand(0,W), y=rand(0,650);
      line(x,y,x+rand(-2,4),y+rand(0.5,9),pick(wallMarks),rand(.5,2));
    }
    shape([[1024,0],[1440,0],[1440,65],[1063,132]],"#34445566");
    for(let i=0;i<8;i++) {
      const x=rand(1030,1425), y=rand(30,285);
      pencil(x,y,x+rand(-10,13),y+rand(8,38),"#4f57605e",.85);
    }
    // Old limewash carries dragged graphite and a broken bloom of mineral salts.
    for(let i=0;i<65;i++) {
      const x=rand(1018,1455),y=rand(15,447),rx=rand(5,39),ry=rand(6,25);
      chalkPatch(x,y,rx,ry,["#e0b28f31","#c3aaa238","#b9b9a432","#63586e32"],rand(25,74),-.71);
    }
    for(let i=0;i<625;i++) {
      const x=rand(1000,1440),y=rand(0,470),len=rand(2,13);
      if(Math.sin(x*.046+y*.018)+Math.sin(y*.062+x*.007)>.4)
        line(x,y,x+len*.77,y-len*.61,pick(["#343c513d","#4e4c6036","#d8c2a535"]),rand(.4,1.05));
    }
    // Window perspective: the distant end of the sill is narrower than the near one.
    const top = x => -100 + .196*x, sill = x => 500 - .120*x;
    const opening=[[38,top(38)],[1015,top(1015)],[1015,sill(1015)],[38,sill(38)]];
    clip(opening, () => {
      box(0,-50,1070,615,wash(140,30,690,520,[[0,"#91bfbc"],[.30,"#c5d1b4"],[.58,"#f4d5a4"],[.80,"#edae88"],[1,"#a4b6a4"]]));
      for(let j=0;j<22;j++){
        const x=rand(-60,1040), y=rand(-10,240);
        chalkPatch(x,y,rand(14,95),rand(2,8),["#ffecd15e","#fff1ce73","#f6d0b869"],rand(40,130),-.02);
      }
      // Low clouds and late sunlight, with the old school's courtyard behind them.
      for(let i=0;i<36;i++){
        const x=i*32-29, y=300+20*Math.sin(i/4.8)+rand(-15,9);
        oval(x,y,rand(21,42),rand(11,27),pick(["#809c99","#879f99","#a1aaa0"]));
      }
      shape([[-25,325],[675,267],[1002,303],[1007,434],[-20,478]],"#ceac83");
      shape([[-25,318],[673,253],[1010,288],[1004,304],[676,276],[-25,343]],"#865f59");
      shape([[-25,322],[671,261],[1011,295],[1003,300],[674,268],[-25,332]],"#eeae87");
      for(let i=0;i<29;i++) {
        const x=9+i*24, y=344-x*.084;
        shape([[x,y],[x+12,y-1],[x+12,y+43],[x,y+44]],pick(["#667879","#738784","#7a817c"]));
        line(x+6,y,x+6,y+41,"#ad9e85",1.3);
      }
      for(let i=0;i<10;i++) {
        const x=694+i*33, y=284+(x-674)*.11;
        shape([[x,y+6],[x+21,y+8],[x+21,y+57],[x,y+55]],"#7d8580");
        line(x+10,y+7,x+10,y+52,"#b9aa8a",1.7);
      }
      for(let k=0;k<3;k++)pencil(-10,405+k*5,672,341+k*4,["#8f8375","#e1bf95","#9d8c76"][k],2.3);
      // The rain tree: inked, tapering limbs beneath broad masses of pastel leaflets.
      const crowns=[];
      function limb(x,y,len,angle,thick,depth) {
        const a2=angle+rand(-.25,.25), X=x+len*Math.cos(a2), Y=y+len*Math.sin(a2);
        const cx=x+len*.55*Math.cos(angle-.08), cy=y+len*.55*Math.sin(angle-.08);
        ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(cx,cy,X,Y);
        ctx.strokeStyle=depth>2?"#455959":"#576d62";ctx.lineWidth=thick;ctx.stroke();
        if(thick>4) stroke(x-thick*.2,y,cx-thick*.25,cy,cx,cy,X,Y,"#a3a285",thick*.17);
        if(depth<=2) crowns.push([X,Y,depth]);
        if(depth>0) {
          limb(X,Y,len*rand(.63,.78),a2-rand(.25,.70),Math.max(.7,thick*.61),depth-1);
          limb(X,Y,len*rand(.58,.77),a2+rand(.15,.66),Math.max(.65,thick*.54),depth-1);
        }
      }
      limb(167,510,149,-1.44,38,6);
      limb(200,409,115,-.72,17,5);
      limb(1004,410,107,-2.30,23,5);
      // Compound leaves underlit by the wet courtyard; loose pockets of sky remain.
      const clusterPaper=["#536c68","#698371","#758a70","#839578","#82957b"];
      for(const [x,y,d] of crowns) {
        if(d===0 || unit()<.36)continue;
        const r=rand(10,25), h=r*rand(.44,.69);
        const outline=[];
        for(let k=0;k<24;k++){
          const a=k*Math.PI/12, rr=rand(.72,1.13);
          outline.push([x+Math.cos(a)*r*rr,y+Math.sin(a)*h*rr]);
        }
        shape(outline,pick(clusterPaper));
        for(let k=0;k<12;k++){
          const phi=rand(0,6.284),rad=Math.sqrt(unit()),px=x+Math.cos(phi)*r*rad,py=y+Math.sin(phi)*h*rad;
          const l=rand(2,5);pencil(px,py,px+l,py-l*.45,pick(["#455e5a","#62785e","#a2a880","#bdaf79"]),rand(.8,1.4));
        }
      }
      const leaves=["#344d52","#46675b","#647d60","#84956c","#a7aa72","#c9ba7b","#deb77b"];
      crowns.sort((a,b)=>b[1]-a[1]).forEach(([x,y,d])=>{
        const r=d===0?7:14;
        for(let i=0;i<17;i++) {
          const angle=rand(0,6.284), radius=Math.sqrt(unit())*r*1.85;
          const px=x+Math.cos(angle)*radius, py=y+Math.sin(angle)*radius*.63;
          const index=Math.max(0,Math.min(6,Math.floor(2.9+(y-py)/8+rand(-2,2))));
          oval(px,py,rand(1.6,4.7),rand(.65,1.9),leaves[index],rand(-.85,.3));
        }
      });
      // Rain-tree sprays bear paired, oblong leaflets tapering toward the tip.
      for(let i=0;i<370;i++){
        const c=pick(crowns), x=c[0]+rand(-13,13),y=c[1]+rand(-11,7);
        const reach=rand(7,22)*(unit()<.48?-1:1),drop=rand(-8,9);
        const col=pick(["#526f5f","#688365","#849267","#9ea16c","#afa97b"]);
        stroke(x,y,x+reach*.34,y+drop*.2-2,x+reach*.78,y+drop*.62,x+reach,y+drop,col,.62);
        for(let k=1;k<7;k++){
          const u=k/7,px=x+u*reach,py=y+u*drop-1.8*Math.sin(u*Math.PI);
          const blade=(1.2+Math.sin(Math.PI*u)*2.4);
          const lean=reach>0?.56:2.58;
          oval(px,py-blade*.36,blade,.65,col,-lean);
          oval(px,py+blade*.40,blade*.86,.65,col,lean);
        }
      }
      // Loose wax glints sparkle on the wet leaves. There is no glow filter.
      for(let i=0;i<1000;i++) {
        const c=pick(crowns), x=c[0]+rand(-16,13), y=c[1]+rand(-13,0);
        if(unit()>.72)line(x,y,x+rand(1,4),y-1,pick(["#ede2a9","#d7c386","#b8b684"]),rand(.6,1.3));
      }
      stroke(-30,172,242,248,653,213,1025,115,"#4c696a86",1.2);
      stroke(-30,178,359,259,732,192,1055,109,"#687e741f",1);
      // Rain on glass is sparse and follows gravity, not the slope of the window.
      for(let i=0;i<220;i++){
        const x=rand(48,1008), y=rand(0,480), length=rand(2,20);
        line(x+.8,y,x-.7,y+length,"#f7ebcb79",rand(.55,1.2));
        if(i%3===0)oval(x-.6,y+length,1.05,1.7,"#78989b92",-.17);
      }
    });

    // Faded timber muntins, scraped to cream where fingers have worn the paint away.
    function windowBar(x,width) {
      const a=top(x), b=sill(x);
      shape([[x-width/2,a-6],[x+width/2,a],[x+width/2,b+4],[x-width/2,b+8]],"#384e53");
      shape([[x-width*.48,a],[x-width*.16,a],[x-width*.16,b],[x-width*.45,b+1]],"#aaa386");
      pencil(x-width*.46,a,x-width*.47,b,"#e6c99b",2);
      pencil(x+width*.18,a,x+width*.2,b,"#68827c",2);
      for(let i=0;i<50;i++){
        const y=rand(Math.max(0,a),b), px=x+rand(-width*.47,width*.4);
        line(px,y,px+rand(-.4,.4),y+rand(.5,6),pick(["#d0b79792","#263b4669","#a4ae8b78"]),rand(.6,1.35));
      }
    }
    [47,372,635,845,1013].forEach((x,i)=>windowBar(x,[25,14,12,10,17][i]));
    const smallCross = x => 114+.04*x;
    shape([[39,smallCross(39)],[1018,smallCross(1018)],[1018,smallCross(1018)+5],[39,smallCross(39)+11]],"#4e6260");
    pencil(39,smallCross(39)+.5,1014,smallCross(1014),"#ecd3a1",2);
    shape([[20,sill(20)-2],[1023,sill(1023)-2],[1032,sill(1023)+12],[14,sill(20)+30]],"#8e9180");
    pencil(19,sill(19),1025,sill(1025),"#e6c99c",3.7);
    for(let i=0;i<180;i++){
      const x=rand(35,1014),y=sill(x)+rand(1,10),len=rand(2,20);
      line(x,y,x+len,y-len*.12,pick(["#e5d6b8a6","#d5d9ba6b","#e0dfba8c","#697f7b86"]),rand(.45,1.3));
    }
    shape([[14,sill(20)+30],[1032,sill(1023)+12],[1022,sill(1023)+24],[13,sill(20)+48]],"#465a5b");
    shape([[20,top(20)-21],[1045,top(1045)-16],[1024,top(1024)+9],[20,top(20)+14]],"#465655");
    pencil(40,top(40)+13,1026,top(1026)+8,"#f3d0a0",2.1);
    box(0,0,21,560,"#34434a");
    shape([[1009,87],[1040,80],[1045,381],[1019,389]],"#4d5a58");
    pencil(1039,82,1045,382,"#c2ab8e",3.3);
    // Swing latch and the dark receiving hook, seen in profile.
    shape([[629,275],[643,274],[643,303],[631,306]],"#35474c");
    oval(635,281,2.1,2.1,"#dfcaa3");
    stroke(635,293,646,292,654,292,657,284,"#b9a586",4.7);
    stroke(634,291,646,290,653,291,656,284,"#f5d6a5",1.2);

    // Three beads have run together along the pane. A pendant drop still clings to the sill.
    for(const [x,y,l] of [[315,211,51],[593,35,30],[770,229,48],[857,180,29],[486,329,19],[935,288,37]]){
      stroke(x,y,x+1,y+l*.34,x-2,y+l*.64,x-.8,y+l,"#667f8264",1.6);
      stroke(x-1,y+3,x,y+l*.32,x-3,y+l*.79,x-1.8,y+l,"#fff1cfb3",.7);
      oval(x-.6,y+l,1.5,2.25,"#89a6a084");
      oval(x-1.1,y+l-.9,.60,.70,"#fff0c9");
    }
    // Pleated indigo curtain, just the edge of it; stitch marks trace its sagging hem.
    const folds=[[0,0],[119,0],[128,54],[114,89],[124,130],[105,176],[117,214],[96,247],[88,301],[74,326],[82,342],[62,350],[46,339],[28,349],[0,340]];
    shape(folds,wash(0,0,122,0,[[0,"#243847"],[.35,"#435865"],[.49,"#293e4b"],[.68,"#5d6a70"],[.86,"#344a59"],[1,"#78827e"]]));
    clip(folds,()=>{
      for(let i=0;i<138;i++){
        const x=rand(0,130), a=rand(-22,330), b=a+rand(7,50);
        stroke(x,a,x+9,a+16,x-1,b-7,x-3,b,pick(["#96a09a48","#182e3c40","#b3aba650"]),rand(.45,1.1));
      }
    });
    pencil(1,334,29,341,"#b8ab95",1.2);pencil(30,342,46,334,"#b8ab95",1.2);
    pencil(47,334,62,345,"#b8ab95",1.2);pencil(64,345,80,339,"#b8ab95",1.2);

    // A bougainvillea tendril has slipped through the upper casement. Near leaves show
    // folded veins and red papery bracts, a warmer plane in front of the green rain tree.
    function pointedLeaf(x,y,angle,length,breadth,face,under,vein) {
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      const points=[[0,0],[length*.16,-breadth*.42],[length*.39,-breadth*.82],
        [length*.63,-breadth*.69],[length*.85,-breadth*.32],[length,0],
        [length*.79,breadth*.22],[length*.59,breadth*.69],[length*.36,breadth*.77],[length*.14,breadth*.40]];
      shape(points,face);
      shape([[0,0],[length*.28,-breadth*.07],[length*.64,breadth*.13],[length,0],...points.slice(6)],under);
      stroke(0,0,length*.27,-breadth*.15,length*.67,breadth*.18,length,0,vein,.65);
      clip(points,()=>{
        for(let i=0;i<18;i++){
          const t=rand(.15,.93),sx=length*t,y0=rand(-breadth*.64,breadth*.58);
          line(sx,y0,sx+rand(1.5,5),y0+(y0<0?-1:1)*rand(.8,3),vein,rand(.32,.68));
        }
      });
      ctx.restore();
    }
    function bract(x,y,angle,size,light=false) {
      const cols=light?["#c77b72","#b66b68","#d69b88"]:["#934458","#a45462","#cc8076"];
      pointedLeaf(x,y,angle,size,size*.40,cols[0],cols[1],cols[2]);
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      pencil(size*.26,-size*.02,size*.69,-size*.21,cols[2],.56);
      pencil(size*.46,size*.03,size*.77,size*.15,cols[2],.55);ctx.restore();
    }
    // A calligraphic, tapering rachis with short side branches; clusters leave open gaps.
    stroke(70,-10,134,55,183,23,222,54,"#45484b",4.1);
    stroke(221,54,262,88,288,87,329,74,"#50494b",2.45);
    stroke(329,74,344,68,360,68,373,79,"#695950",1.2);
    stroke(75,-6,131,51,185,24,223,56,"#aa8e71",1.12);
    stroke(148,32,158,57,153,77,168,101,"#4d514d",2.8);
    stroke(213,50,208,65,213,85,202,108,"#575650",2.1);
    stroke(270,81,279,91,294,97,292,115,"#685d56",1.9);
    stroke(315,79,316,66,329,52,337,48,"#6d6260",1.15);
    const vineLeaves=[
      [111,22,-.88,32,11],[132,31,.89,31,12],[150,39,2.20,30,12],[156,57,.22,31,11],
      [159,74,2.28,34,12],[165,92,.66,23,9],[178,36,-.73,30,10],[193,39,.69,31,11],
      [212,54,2.45,26,10],[210,76,.97,28,10],[205,95,2.13,22,8],[224,58,-.29,27,9],
      [244,72,-.79,30,10],[265,80,.67,24,10],[280,89,1.73,25,9],[290,103,-.14,19,7],
      [307,81,-.64,26,9],[327,73,-.65,26,7],[349,71,.56,17,6],[333,53,-.26,17,6]];
    for(const [x,y,a,l,b] of vineLeaves) {
      pointedLeaf(x,y,a,l,b,pick(["#4d6760","#516f62","#3d5956","#58766a"]),pick(["#384e51","#405954","#425d59"]),"#91a18a");
    }
    for(const [x,y,scale] of [[165,98,.8],[197,111,1.02],[217,66,.68],[289,112,.86],[335,50,.62],[363,72,.56]]) {
      const turns=rand(-2.5,2.2);
      for(let i=0;i<3;i++){
        const a=turns+i*2.06+rand(-.26,.26);
        bract(x,y,a,(16+rand(-3,4))*scale,i===1);
      }
      oval(x+.4,y-.9,1.6*scale,1.05*scale,"#d7bd82");
      oval(x-.8,y+1,1.15*scale,.87*scale,"#ddc494");
    }
    // Far wall: a dark shelf, archive boxes and a small loudspeaker hang above the desk.
    const shelf=[[1063,285],[1440,251],[1440,277],[1063,306]];
    shape([[1083,301],[1100,299],[1086,323]],"#405257");
    shape([[1386,278],[1404,277],[1390,295]],"#3d4d51");
    shape(shelf,"#33434c");pencil(1063,285,1440,251,"#b3a38a",3);
    for(let i=0;i<13;i++){
      const x=1091+i*26, b=285-(x-1063)*.09, height=rand(45,93), width=rand(13,24), tilt=rand(-8,6);
      shape([[x+tilt,b-height],[x+width+tilt,b-height-2],[x+width,b-2],[x,b]],pick(["#7b736a","#6e7e79","#a78b73","#8b7772","#465f62"]),"#47555a",1.5);
      pencil(x+tilt+3,b-height+3,x+3,b-3,"#d6ba925c",1.5);
      shape([[x+3+tilt*.6,b-height*.61],[x+width-3+tilt*.6,b-height*.61-1],[x+width-3+tilt*.5,b-height*.48-1],[x+3+tilt*.5,b-height*.48]],"#ccba966f");
    }
    shape([[1259,60],[1362,48],[1364,147],[1261,159]],"#35484f");
    shape([[1251,58],[1354,45],[1358,139],[1255,152]],"#67716e","#414e51",3);
    for(let i=0;i<16;i++){
      pencil(1260,67+i*4.7,1348,57+i*4.7,i%2?"#34494d":"#9c9a85",1.8);
    }
    for(const [x,y] of [[1258,64],[1349,53],[1261,144],[1351,135]])oval(x,y,1.45,1.4,"#d4c19c");
    stroke(1289,153,1285,174,1314,186,1311,207,"#3c4e54",2.3);
    // Sun reflected in a rectangle of plaster beneath the window; a cool shadow frames the room.
    shape([[0,548],[1017,408],[1032,417],[140,632],[0,665]],"#c1a98668");
    shape([[1193,354],[1440,324],[1440,465],[1165,488]],"#31475250");

    // Desktop is a worn slab with wood-grain threads, scratches and long bars of light.
    const desk=[[-80,669],[1176,390],[1505,428],[1505,882],[-80,882]];
    shape(desk,wash(663,411,838,836,[[0,"#7f695d"],[.20,"#b78b6e"],[.49,"#b1876e"],[.77,"#897468"],[1,"#596568"]]));
    clip(desk,()=>{
      shape([[-35,618],[187,589],[1136,810],[745,880]],"#f0bf879e");
      shape([[318,529],[492,498],[1440,699],[1440,756]],"#efd0995e");
      shape([[260,528],[299,524],[1440,791],[1440,803]],"#48565d60");
      shape([[601,445],[615,443],[1440,613],[1440,623]],"#5e605a59");
      for(let i=0;i<940;i++) {
        const x=rand(-200,1450), y=rand(378,850), len=rand(12,140), tilt=-.17 + (y-400)*.00015;
        stroke(x,y,x+len*.3,y+len*tilt*.4+rand(-2,2),x+len*.8,y+len*tilt*.75+rand(-2,2),x+len,y+len*tilt,
          pick(["#513e4636","#e1aa824c","#f0c99280","#77686663","#6f535756"]),rand(.45,1.9));
      }
      for(let i=0;i<320;i++){
        const x=rand(0,W),y=rand(390,840);
        pencil(x,y,x+rand(-5,13),y+rand(-5,6),pick(["#eee0b887","#5d5a5b70"]),rand(.4,1.1));
      }
    });
    pencil(-25,660,1180,392,"#e3c69b",3);
    // School logbook, its cloth binding and the faint lines where a wet page has buckled.
    const notebook=[[79,637],[321,588],[440,654],[179,720]];
    shape(notebook.map(([x,y])=>[x+6,y+9]),"#5654538c");
    shape(notebook,"#726861","#534e50",3);
    shape([[85,636],[319,590],[428,652],[182,713]],"#c8b79a");
    shape([[93,635],[314,591],[421,650],[184,707]],"#d9c4a1");
    for(let i=0;i<11;i++){
      const t=i/11, x=103+79*t,y=638+63*t;
      pencil(x,y,x+219+t*6,y-45-t*10,"#798e956c",.9);
    }
    pencil(129,629,218,698,"#bd7f7391",1.4);
    for(let i=0;i<20;i++) { const x=99+i*10.2,y=632-i*2.01; pencil(x,y,x+1,y+3,"#776963",1.25); }

    // An absent-minded page of observations: an irregular signal trace, ticks and a folded ear.
    for(let j=0;j<4;j++){
      const x=159+j*8,y=632+j*6;
      for(let k=0;k<5-j%2;k++){
        const xx=x+k*rand(7.7,9.5), yy=y-(xx-x)*.206;
        stroke(xx,yy,xx+2,yy-rand(1,3),xx+2.5,yy+rand(0,1.8),xx+rand(4,7),yy-1,
          pick(["#827b6da3","#69797baf","#6b726ea6"]),rand(.65,.97));
      }
    }
    for(let i=0;i<23;i++){
      const x=248+i*2.4,y=653-i*.5;
      line(x,y,x+rand(.2,2),y-rand(1,6),"#7c797099",.75);
    }
    shape([[377,659],[418,649],[401,639]],"#ae987e");
    shape([[377,658],[396,639],[418,649]],"#e9d4b0");
    pencil(377,658,396,639,"#a9957e",.9);
    // A single bract has drifted onto the wood below the windowsill.
    oval(119,704,12,2.5,"#705d5d73",-.21);
    bract(108,703,-.22,22,true);
    pencil(106,704,109,703,"#6e6659",1.1);
    // A low, weighted cable makes a long loop before entering the recorder.
    const wire=(dx,dy,col,w)=>{
      stroke(-20,779+dy,143,768+dy,197,744+dy,295,749+dy,col,w);
      stroke(295,749+dy,438,752+dy,553,787+dy,628+dx,720+dy,col,w);
      stroke(628+dx,720+dy,671,685+dy,551,686+dy,568,650+dy,col,w);
    };
    wire(4,6,"#4b4b4c66",9);wire(0,0,"#313e42",5.5);wire(0,-1.2,"#a7957d",1.1);

    // The cassette deck is drawn in its own oblique plane. The projection keeps screws,
    // reels and key seams aligned, while each hand-ruled edge retains a slight wobble.
    const corners=[[455,493],[917,410],[1081,567],[542,683]];
    function project(c,u,v) {
      const a=1-u,b=1-v;
      return [c[0][0]*a*b+c[1][0]*u*b+c[2][0]*u*v+c[3][0]*a*v,
              c[0][1]*a*b+c[1][1]*u*b+c[2][1]*u*v+c[3][1]*a*v];
    }
    const P=(u,v)=>project(corners,u,v);
    const panel=(l,t,r,b,col,edge=null,w=1)=>shape([P(l,t),P(r,t),P(r,b),P(l,b)],col,edge,w);
    function rule(u,v,U,V,col,w=1) { pencil(...P(u,v),...P(U,V),col,w); }
    function dial(projectPoint,u,v,rx,ry,col) {
      const points=[];
      for(let i=0;i<36;i++){const a=i*Math.PI/18;points.push(projectPoint(u+rx*Math.cos(a),v+ry*Math.sin(a)));}
      shape(points,col);
    }
    shape([[449,523],[921,428],[1125,585],[1129,615],[556,748],[477,684]],"#4b4c4d70");
    shape([[455,493],[542,683],[542,707],[453,522]],"#475153",ink,2.5);
    shape([[542,683],[1081,567],[1081,593],[542,707]],"#414a4b",ink,2.8);
    pencil(542,700,1080,585,"#7c7b70",2.2);
    shape(corners,wash(500,470,980,650,[[0,"#b6b49d"],[.25,"#9fa494"],[.5,"#c9c3a9"],[.77,"#aba99a"],[1,"#878e85"]]),"#344447",3);
    for(let i=0;i<630;i++){
      const u=rand(.01,.98),v=rand(.02,.98);
      rule(u,v,Math.min(1,u+rand(.001,.026)),v+rand(-.004,.002),pick(["#f4dec084","#6e77745e","#e3d0b05c"]),rand(.45,1));
    }
    rule(.015,.014,.982,.014,"#f2dfb8",2.6);
    rule(.008,.018,.008,.98,"#d6cfb2",2);
    rule(.012,.964,.987,.964,"#53605e",1.4);
    // Apertured speaker cloth: dusty pinholes are denser near the far edge.
    panel(.037,.104,.375,.871,"#62706d","#57605c",2);
    panel(.048,.12,.363,.853,"#798379");
    for(let row=0;row<26;row++){
      for(let col=0;col<27;col++){
        const u=.057+col*.0113+(row%2)*.004, v=.139+row*.0276;
        const [x,y]=P(u,v);
        line(x+.65,y+1.25,x+2.3,y+.91,"#a7a992",1.6);
        line(x,y,x+1.75,y-.32,pick(["#394d4e","#4a5b57","#435555"]),1.7);
      }
    }
    // Cassette hatch, transparent smoked glass, tape hubs with six visible teeth.
    panel(.408,.105,.781,.667,"#626c67",ink,1.8);
    panel(.416,.116,.774,.651,"#8f988a","#cccaac",1.4);
    panel(.430,.155,.758,.566,"#30464b","#505b59",2.4);
    panel(.448,.200,.741,.512,"#656f68");
    panel(.456,.214,.733,.487,"#aa9e87");
    panel(.464,.229,.726,.282,"#d4c5a4");
    panel(.465,.285,.726,.302,"#bb7864");
    panel(.480,.319,.710,.447,"#555e5b");
    for(const u of [.518,.676]){
      dial(P,u,.382,.028,.061,"#c3bda0");
      dial(P,u,.382,.020,.043,"#4a5350");
      for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        rule(u+.012*Math.cos(a),.382+.027*Math.sin(a),u+.019*Math.cos(a),.382+.042*Math.sin(a),"#ddd1b0",1.9);
      }
      dial(P,u,.382,.006,.012,"#333f41");
    }
    panel(.558,.354,.634,.405,"#594d47");
    rule(.558,.406,.634,.406,"#bf9e7e",1);
    shape([P(.456,.166),P(.540,.166),P(.712,.557),P(.676,.557)],"#e2e4c82b");
    rule(.438,.164,.748,.164,"#b5ccbe",1.3);
    rule(.443,.584,.745,.584,"#c8c6a9",2);
    // Tape counter, fine tuning scale, recording key and directional symbols cut into metal.
    panel(.806,.123,.951,.262,"#506360",ink,1.5);
    panel(.817,.136,.942,.241,"#d1c6a3");
    for(let i=0;i<16;i++)rule(.822+i*.0075,.145,.822+i*.0075,i%4?.164:.192,"#565958",.75);
    rule(.862,.227,.900,.149,"#aa6654",1.6);
    panel(.826,.326,.950,.406,"#394a4c");
    for(let i=0;i<3;i++) {
      const u=.841+i*.033;panel(u,.338,u+.022,.393,"#777d6e");
      rule(u+.006,.351,u+.016,.349,"#cdc7ac",.9);
      rule(u+.016,.351,u+.012,.381,"#cdc7ac",.95);
    }
    for(let j=0;j<2;j++){
      const v=.490+j*.121;
      rule(.816,v,.953,v,"#52605b",3.1);rule(.821,v+.012,.949,v+.012,"#d5c4a6",1);
      const u=j?.909:.856;panel(u,v-.027,u+.022,v+.032,"#65817b",ink,1.1);
      rule(u+.004,v-.016,u+.019,v-.016,"#d6cfb2",1);
    }
    panel(.398,.715,.959,.918,"#34484a","#7c8377",2);
    const keyColors=["#a97668","#dad1b5","#d1c8ac","#c6bda1","#b8b29a","#b1ac99"];
    for(let i=0;i<6;i++){
      const u=.410+i*.091;
      panel(u,.735,u+.081,.884,keyColors[i],"#5b625c",1.2);
      panel(u,.870,u+.081,.897,i===0?"#83594e":"#828574");
      rule(u+.004,.741,u+.077,.741,"#efe1c1",1.4);
      const m=u+.041;
      if(i===0)dial(P,m,.791,.0048,.010,"#694e48");
      if(i===1)shape([P(m-.006,.779),P(m+.008,.791),P(m-.006,.805)],"#59625a");
      if(i===2 || i===3)for(let j=0;j<2;j++){
        const n=m-.009+j*.011,s=i===2?-1:1;
        shape([P(n-s*.004,.779),P(n+s*.005,.790),P(n-s*.004,.803)],"#5e645a");
      }
      if(i===4)panel(m-.006,.781,m+.006,.802,"#5b6257");
      if(i===5){rule(m-.004,.78,m-.004,.805,"#546058",1.3);rule(m+.005,.78,m+.005,.805,"#546058",1.3);}
    }
    for(const [u,v] of [[.022,.050],[.973,.048],[.025,.920],[.976,.919]]){
      dial(P,u,v,.0065,.013,"#596660");rule(u-.003,v+.006,u+.003,v-.007,"#c4bea3",1.2);
    }
    // A small coil of loose oxide ribbon catches apricot light beside an unlabeled cassette.
    stroke(1212,646,1313,608,1378,663,1327,693,"#4b494a63",6);
    stroke(1327,693,1284,721,1155,706,1184,751,"#50464a65",5);
    stroke(1184,751,1220,795,1375,751,1447,782,"#50464a65",5);
    stroke(1211,643,1310,606,1372,656,1324,689,"#503c3c",4);
    stroke(1324,689,1276,717,1148,701,1181,746,"#563c3d",4);
    stroke(1181,746,1220,789,1375,747,1446,777,"#634445",3.8);
    stroke(1212,642,1311,607,1373,657,1324,689,"#c28e69",1.25);
    stroke(1180,745,1223,786,1375,747,1446,776,"#d59f74",1.15);
    const tape=[[1081,617],[1199,595],[1257,659],[1126,687]];
    const T=(u,v)=>project(tape,u,v);
    const tp=(l,t,r,b,col)=>shape([T(l,t),T(r,t),T(r,b),T(l,b)],col);
    shape(tape.map(([x,y])=>[x+5,y+6]),"#4d4b4980");
    shape(tape,"#414e50","#3b4445",2.3); tp(.035,.043,.963,.937,"#6d7770");
    tp(.065,.108,.938,.717,"#e0c79e");tp(.065,.115,.938,.179,"#a56357");
    tp(.124,.308,.876,.575,"#54625d");
    for(const u of [.258,.748]){
      dial(T,u,.448,.078,.128,"#c6bb96");dial(T,u,.448,.052,.088,"#4d5855");
      for(let i=0;i<6;i++){let a=i*Math.PI/3;line(...T(u+.032*Math.cos(a),.448+.051*Math.sin(a)),...T(u+.055*Math.cos(a),.448+.087*Math.sin(a)),"#e2cba4",1.4);}
    }
    tp(.398,.369,.614,.509,"#6e5149");
    shape([T(.147,.939),T(.211,.761),T(.800,.761),T(.871,.939)],"#5c6863");
    for(const u of [.257,.779])dial(T,u,.855,.021,.029,"#2f4246");
    for(const [u,v] of [[.04,.064],[.956,.064],[.057,.917],[.945,.917]])dial(T,u,v,.014,.024,"#b0b099");
    // Two stubby wax pencils, a turn of string, and crumbs of pigment on the scratched table.
    function deskPencil(x,y,dx,dy,color) {
      const length=Math.hypot(dx,dy), nx=-dy/length*3,ny=dx/length*3;
      shape([[x+nx+3,y+ny+4],[x+dx+nx+3,y+dy+ny+4],[x+dx-nx+3,y+dy-ny+4],[x-nx+3,y-ny+4]],"#4a49454f");
      shape([[x+nx,y+ny],[x+dx+nx,y+dy+ny],[x+dx-nx,y+dy-ny],[x-nx,y-ny]],color);
      pencil(x+nx,y+ny,x+dx+nx,y+dy+ny,"#f1cea3a6",1.1);
      shape([[x+nx,y+ny],[x-nx,y-ny],[x-dx/length*13,y-dy/length*13]],"#d2ac80");
      line(x-dx/length*11,y-dy/length*11,x-dx/length*14,y-dy/length*14,"#575250",1.8);
    }
    deskPencil(343,723,135,-54,"#a86656");deskPencil(368,738,115,-57,"#78887e");
    // Airborne chalk and golden dust are brightest beside the deck; they thin into shade.
    for(let i=0;i<112;i++) {
      const x=rand(80,1280),y=rand(72,585);
      oval(x,y,rand(.45,1.3),rand(.4,1.1),pick(["#f4e2b778","#fff2c999","#c5d5c55e"]));
    }
    // Unified paper tooth. Fine, correlated pigment variation breaks flat digital fills.
    const pixels=ctx.getImageData(0,0,W,H), data=pixels.data;
    const coarseWidth=Math.ceil(W/4)+1, coarseHeight=Math.ceil(H/4)+1;
    const tooth=new Float32Array(coarseWidth*coarseHeight);
    for(let i=0;i<tooth.length;i++)tooth[i]=rand(-2.8,2.8);
    for(let y=0;y<H;y++){
      for(let x=0;x<W;x++) {
        const i=(y*W+x)*4, cx=x>>2, cy=y>>2;
        const shade=1-data[i+1]/310;
        const grain=(unit()+unit()-1)*(15+shade*8)+tooth[cy*coarseWidth+cx];
        // Indigo lives in the deepest graphite, terracotta in the lit wood and plaster.
        const value=(data[i]*.22+data[i+1]*.63+data[i+2]*.15)/255;
        const dark=Math.max(0,.54-value),warm=Math.max(0,(data[i]-data[i+2])/255);
        data[i]+=grain*1.07-dark*19+warm*12;data[i+1]+=grain-dark*16-warm*3;data[i+2]+=grain*.94+dark*6-warm*5;
      }
    }
    ctx.putImageData(pixels,0,0);
  }
  window.drawCaseArt = drawCaseArt;
  drawCaseArt(document.getElementById("scene"));
})();
