import { seasonColors } from './calendar.mjs';
// Small, non-pickable, shadow-free decorations in the gaps between chapters.
export function createCalendarScene(T,scene,track) {
    const group=new T.Group();scene.add(group);
    const material=(color,emissive=0)=>track(new T.MeshStandardMaterial({color,roughness:.8,emissive:color,emissiveIntensity:emissive}));
    const leaf=material(0x9ab780), trunk=material(0x795b43), stone=material(0xcac5b2), snow=material(0xe8eff4), flower=material(0xe6a8b7), warm=material(0xffd18a,.9), white=material(0xf0e7d3), gold=material(0xb79a61,.15), purple=material(0x8263a3), rose=material(0xd990aa), red=material(0xb64836), green=material(0x466c4c), black=material(0x46443e);
    const sphere=track(new T.SphereGeometry(1,16,12)), cube=track(new T.BoxGeometry(1,1,1)), cone=track(new T.ConeGeometry(1,1,24)), cyl=track(new T.CylinderGeometry(1,1,1,40)), torus=track(new T.TorusGeometry(1,.17,12,48));
    const bevel=track(new T.CylinderGeometry(.94,1,1,40)), taper=track(new T.CylinderGeometry(.65,1,1,16));
    const edge=material(0x52665a), soil=material(0x857a63), wick=material(0x302a27), evergreen=material(0x335942), firLight=material(0x507559), berry=material(0x9d443e);
    gold.roughness=.42; gold.metalness=.45;
    function plinth(g,r,height=.12){
        obj(g,bevel,edge,0,height*.25,0,r,height*.5,r);
        obj(g,cyl,gold,0,height*.54,0,r*.98,height*.12,r*.98);
        obj(g,bevel,stone,0,height*.78,0,r*.98,height*.44,r*.98);
    }
    function obj(parent,geometry,mat,x,y,z,sx,sy=sx,sz=sx) {const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m;}
    const gardens=[], petals=[], crowns=[], caps=[], crownScales=[];
    snow.transparent=true;snow.depthWrite=false;snow.opacity=0;
    let snowLevel=0;
    for(let i=0;i<7;i++) {
        const a=(i+.5)*Math.PI*2/7-Math.PI/2, g=new T.Group();g.position.set(Math.cos(a)*8.85,0,Math.sin(a)*8.85);g.rotation.y=-a;group.add(g);gardens.push(g);
        plinth(g,.69,.14);
        obj(g,cyl,soil,0,.144,0,.59,.018,.59);
        obj(g,taper,trunk,0,.52,0,.081,.76,.081);
        for(const [x,y,z,sx,sy,sz] of [[-.23,.88,0,.28,.30,.26],[.22,.96,.04,.30,.33,.28],[0,1.16,-.04,.34,.38,.31]]) {
            const branch=obj(g,taper,trunk,x*.5,y-.20,z,.031,.45,.031);
            branch.rotation.z=-Math.atan2(x,.34);
            const crown=obj(g,sphere,leaf,x,y,z,sx,sy,sz);crowns.push(crown);crownScales.push([sx,sy,sz]);
            caps.push(obj(g,sphere,snow,x,y+sy*.70,z,sx*.82,.095,sz*.82));
        }
        for(let j=0;j<4;j++) {
            const theta=j*Math.PI/2+.5,x=.44*Math.cos(theta),z=.44*Math.sin(theta);
            petals.push(obj(g,sphere,flower,x,.18,z,.073,.035,.073));
        }
    }
    const particleMat=material(0xb97846);const particleMesh=track(new T.InstancedMesh(cube,particleMat,28));particleMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);particleMesh.frustumCulled=false;group.add(particleMesh);const dummy=new T.Object3D();
    const particles=Array.from({length:28},(_,i)=>({a:i*2.39996,r:8.4+(i%5)*.24,y:(i*17%29)/29*1.25,rot:i*.61}));
    const lit=new T.Group(),culture=new T.Group();gardens[0].add(lit);gardens[3].add(culture);lit.position.set(1.02,0,0);culture.position.set(1.02,0,0);
    const adventDisplay=new T.Group();gardens[1].add(adventDisplay);adventDisplay.position.set(1.02,0,0);
    const variants=new Map();let wreathFlames=[];
    function variant(id, parent, build){const g=new T.Group();parent.add(g);build(g);g.visible=false;variants.set(id,g);return g;}
    function pedestal(g){plinth(g,.43,.12);}
    function candle(g,x,z,m=white,height=.48,lit=true){
        obj(g,cyl,gold,x,.134,z,.087,.028,.087);
        obj(g,cyl,m,x,.15+height/2,z,.073,height,.073);
        obj(g,bevel,m,x,.15+height,z,.072,.020,.072);
        obj(g,cyl,wick,x,.178+height,z,.009,.040,.009);
        const f=obj(g,sphere,warm,x,.243+height,z,.030,.064,.030);f.visible=lit;return f;
    }
    function cross(g){pedestal(g);obj(g,cube,trunk,0,.52,0,.10,.83,.10);obj(g,cube,trunk,0,.72,0,.58,.10,.10);}
    function flowers(g,m=white){pedestal(g);for(let i=0;i<5;i++){const a=i*2.4,x=.26*Math.cos(a),z=.26*Math.sin(a);obj(g,cyl,green,x,.27,z,.025,.34,.025);obj(g,sphere,m,x,.47,z,.11,.08,.11);}}
    // A five-point silhouette with a small bevel, shared by every festive star.
    const starShape=new T.Shape();
    for(let i=0;i<10;i++){
        const a=Math.PI/2+i*Math.PI/5,r=i%2?.43:1;
        if(i===0)starShape.moveTo(Math.cos(a)*r,Math.sin(a)*r);
        else starShape.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    starShape.closePath();
    const starGeometry=track(new T.ExtrudeGeometry(starShape,{depth:.13,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:2,steps:1,curveSegments:1}));
    function star(g,x,y,z){return obj(g,starGeometry,gold,x,y,z,.19,.19,.19);}
    variant('advent',adventDisplay,g=>{
        pedestal(g);const ring=obj(g,torus,evergreen,0,.20,0,.31,.31,.31);ring.rotation.x=-Math.PI/2;
        for(let i=0;i<24;i++){
            const a=i*Math.PI/12;
            const sprig=obj(g,sphere,i%3===0?firLight:evergreen,.31*Math.cos(a),.23,.31*Math.sin(a),.105,.036,.055);
            sprig.rotation.y=-a+.6;
            if(i%4===0)obj(g,sphere,berry,.36*Math.cos(a),.27,.36*Math.sin(a),.023);
        }
        for(let i=0;i<4;i++){
            const a=i*Math.PI/2+.4;
            wreathFlames.push(candle(g,.29*Math.cos(a),.29*Math.sin(a),i===2?rose:purple,.39,false));
        }
    });
    variant('nativity',lit,g=>{pedestal(g);obj(g,cube,trunk,0,.54,-.22,.65,.82,.08);const roof=obj(g,cone,trunk,0,.98,0,.54,.35,.54);roof.rotation.y=Math.PI/4;obj(g,cube,gold,0,.24,.05,.30,.14,.19);obj(g,sphere,white,0,.34,.05,.12,.07,.07);for(const x of [-.23,.23]){obj(g,cone,x<0?white:purple,x,.37,.03,.13,.43,.13);obj(g,sphere,white,x,.62,.03,.07);}star(g,0,1.2,0);});
    variant('lent',lit,cross);
    variant('tomb',lit,g=>{pedestal(g);obj(g,sphere,stone,0,.37,0,.36,.33,.30);obj(g,cyl,black,0,.36,.25,.16,.03,.16).rotation.x=Math.PI/2;obj(g,cyl,stone,.27,.25,.28,.16,.07,.16).rotation.x=Math.PI/2;candle(g,-.32,.2,white,.60);});
    variant('palms',lit,g=>{pedestal(g);for(const x of [-.18,.18]){obj(g,cyl,trunk,x,.45,0,.028,.65,.028);for(let i=0;i<4;i++){const m=obj(g,sphere,green,x+(i%2?.09:-.09),.4+i*.1,0,.17,.036,.055);m.rotation.z=i%2?.5:-.5;}}});
    variant('supper',lit,g=>{pedestal(g);obj(g,cube,trunk,0,.32,0,.63,.1,.39);obj(g,sphere,white,-.18,.43,0,.14,.07,.1);obj(g,cyl,gold,.17,.49,0,.075,.22,.075);obj(g,sphere,gold,.17,.62,0,.13,.09,.13);});
    variant('pentecost',lit,g=>{pedestal(g);for(let i=0;i<5;i++){const a=i*2.4;candle(g,.28*Math.cos(a),.28*Math.sin(a),red,.25+i%2*.16);}});
    variant('trinity',lit,g=>{pedestal(g);for(let i=0;i<3;i++){const a=i*2*Math.PI/3;candle(g,.25*Math.cos(a),.25*Math.sin(a),white,.50);}});
    variant('corpus',lit,g=>{pedestal(g);obj(g,cyl,gold,0,.38,0,.05,.55,.05);obj(g,sphere,white,0,.70,0,.20,.20,.05);star(g,0,.70,-.025);for(let i=0;i<4;i++)obj(g,sphere,gold,-.3+i*.06,.24+i*.06,.1,.05,.1,.04);});
    variant('heart',lit,g=>{pedestal(g);obj(g,sphere,red,-.1,.52,0,.15,.15,.10);obj(g,sphere,red,.1,.52,0,.15,.15,.10);obj(g,cone,red,0,.35,0,.19,.30,.10).rotation.z=Math.PI;obj(g,sphere,warm,0,.73,0,.05,.09,.05);});
    variant('crown',lit,g=>{pedestal(g);obj(g,torus,gold,0,.35,0,.27,.27,.27).rotation.x=Math.PI/2;for(let i=0;i<5;i++){const a=i*2*Math.PI/5;obj(g,cone,gold,.24*Math.cos(a),.49,.24*Math.sin(a),.065,.24,.065);}});
    variant('lilies',lit,g=>flowers(g));variant('rose',lit,g=>flowers(g,rose));
    variant('candles',lit,g=>{pedestal(g);for(let i=0;i<5;i++){const a=i*2.4;candle(g,.26*Math.cos(a),.26*Math.sin(a),white,.28+i%3*.08);}});
    variant('ascension',lit,g=>{pedestal(g);star(g,0,.80,0);candle(g,0,0,white,.44);});
    variant('star',lit,g=>{pedestal(g);star(g,0,.80,0);obj(g,cyl,gold,0,.37,0,.035,.61,.035);});
    variant('tree',culture,g=>{
        pedestal(g);obj(g,taper,trunk,0,.22,0,.095,.24,.095);
        const tiers=[{base:.24,r:.37,h:.51},{base:.48,r:.29,h:.49},{base:.72,r:.21,h:.47}];
        tiers.forEach(({base,r,h},i)=>{
            obj(g,cone,i===1?firLight:evergreen,0,base+h/2,0,r,h,r);
            for(let j=0;j<5;j++){
                const a=j*Math.PI*2/5+i*.67,t=.22+.12*(j%2),rr=r*(1-t)+.014;
                obj(g,sphere,(j+i)%2?red:gold,rr*Math.cos(a),base+h*t,rr*Math.sin(a),.036);
            }
        });
        star(g,0,1.23,0);
    });
    variant('new-year',culture,g=>{pedestal(g);for(let i=0;i<7;i++){const a=i*2.4;obj(g,sphere,warm,.30*Math.cos(a),.22+i*.085,.30*Math.sin(a),.055);}});
    variant('valentine',culture,g=>flowers(g,rose));variant('eggs',culture,g=>{pedestal(g);for(let i=0;i<5;i++){const a=i*2.4;obj(g,sphere,[rose,white,purple,gold,green][i],.25*Math.cos(a),.23,.25*Math.sin(a),.095,.13,.095);}});
    variant('pumpkins',culture,g=>{pedestal(g);for(const x of [-.18,.18]){obj(g,sphere,material(0xe29843),x,.24,0,.17,.13,.16);obj(g,cyl,green,x,.38,0,.028,.10,.028);}});
    variant('popular',culture,g=>{pedestal(g);for(const x of [-.32,.32])obj(g,cyl,trunk,x,.49,0,.025,.84,.025);for(let i=0;i<5;i++){obj(g,cone,[red,gold,green,rose,purple][i],-.26+i*.13,.81,0,.065,.18,.025).rotation.z=Math.PI;}obj(g,cyl,trunk,0,.23,0,.15,.23,.15);obj(g,sphere,green,0,.42,0,.19);});
    const litMap={advent:'advent',gaudete:'advent',christmas:'nativity',epiphany:'star',mary:'lilies',baptism:'lilies',lent:'lent',ash:'lent',laetare:'rose',palms:'palms',supper:'supper',cross:'lent','holy-saturday':'lent',easter:'tomb',triduum:'lent',ascension:'ascension',pentecost:'pentecost',trinity:'trinity',corpus:'corpus',heart:'heart','christ-king':'crown',saints:'candles',souls:'candles',joseph:'lilies',annunciation:'lilies',assumption:'lilies',immaculate:'lilies',fatima:'lilies',anthony:'lilies',john:'lilies','peter-paul':'candles'};
    const cultureMap={christmas:'tree','new-year':'new-year',valentine:'valentine',easter:'eggs',halloween:'pumpkins',popular:'popular'};
    const butterflies=new T.Group();group.add(butterflies);const wings=[];
    for(let i=0;i<5;i++){const b=new T.Group();butterflies.add(b);const left=obj(b,sphere,i%2?rose:gold,-.055,0,0,.065,.016,.085),right=obj(b,sphere,i%2?rose:gold,.055,0,0,.065,.016,.085);wings.push({b,left,right});}
    let summerClock=0,last='',state=null;
    function update(s,weather){state=s;const key=[s.season,s.liturgical?.event?.id,s.liturgical?.season.id,s.liturgical?.weeks,s.cultural?.id,weather].join(':');if(key===last)return;last=key;
        leaf.color.setHex(seasonColors[s.season]);crowns.forEach((m,i)=>{m.visible=s.season!=='winter'||(Math.floor(i/3)%2===0&&i%3===2);const f=s.season==='summer'?1.09:s.season==='winter'?.83:1;m.scale.set(...crownScales[i].map(v=>v*f));});caps.forEach((m,i)=>m.visible=weather==='snow'&&snowLevel>.005&&crowns[i].visible);petals.forEach(m=>m.visible=s.season==='spring'&&weather!=='snow');
        particleMat.color.setHex(s.season==='spring'?0xe6a8b7:0xb97846);particleMesh.visible=['spring','autumn'].includes(s.season)&&weather!=='snow';butterflies.visible=s.season==='summer'&&['clear','partly'].includes(weather);
        const l=s.liturgical?litMap[s.liturgical.event?.id]||litMap[s.liturgical.season.id]:null,c=cultureMap[s.cultural?.id];for(const [id,g] of variants)g.visible=id==='advent'?!!s.liturgical?.weeks:id===l||id===c;
        wreathFlames.forEach((m,i)=>m.visible=i<(s.liturgical?.weeks||0));
        // Sober seasonal accent on the liturgical pedestal only, not project lighting.
        lit.visible=!!l&&l!=='advent';culture.visible=!!c;adventDisplay.visible=!!s.liturgical?.weeks;
        tick(0,0,270,true);
    }
    function tick(dt,speed,direction,reduced){if(!state)return false;
        if(butterflies.visible){if(!reduced)summerClock+=dt;wings.forEach(({b,left,right},i)=>{const a=i*2.4+summerClock*.09;b.position.set(Math.cos(a)*8.55,.65+.16*Math.sin(summerClock*1.6+i),Math.sin(a)*8.55);b.rotation.y=-a;left.rotation.z=.55*Math.sin(summerClock*11+i);right.rotation.z=-left.rotation.z;});}
        if(!particleMesh.visible)return butterflies.visible&&!reduced;const wind=direction*Math.PI/180;for(let i=0;i<particles.length;i++){const p=particles[i];if(!reduced){p.y-=dt*(.16+speed*.006);p.a+=dt*.035*Math.sin(wind+p.a);p.rot+=dt*(.4+speed*.02);if(p.y<.10)p.y=1.35;}dummy.position.set(Math.cos(p.a)*p.r,p.y,Math.sin(p.a)*p.r);dummy.rotation.set(p.rot,p.a,p.rot*.5);dummy.scale.set(.075,.012,.045);dummy.updateMatrix();particleMesh.setMatrixAt(i,dummy.matrix);}particleMesh.instanceMatrix.needsUpdate=true;return !reduced;}
    function setSnowAmount(amount){snowLevel=amount;snow.opacity=amount*.97;caps.forEach((m,i)=>m.visible=amount>.005&&crowns[i].visible);}
    return {update,tick,setSnowAmount};
}
