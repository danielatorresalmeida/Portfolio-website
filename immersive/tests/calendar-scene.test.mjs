import assert from 'node:assert/strict';
import {createCalendarScene} from '../scene/calendar-scene.mjs';
import {parseDate,liturgicalCalendar,culturalCalendar,seasonFor} from '../scene/calendar.mjs';
// Object-graph test double, not a WebGL rendering test.
class Vec{set(x,y,z){Object.assign(this,{x,y,z});return this}setScalar(x){return this.set(x,x,x)}}
class Node{constructor(){this.children=[];this.position=new Vec();this.rotation=new Vec();this.scale=new Vec();this.visible=true;this.matrix={};}add(o){this.children.push(o)}updateMatrix(){this.matrix={position:{...this.position},scale:{...this.scale}}}}
class Mesh extends Node{constructor(geometry,material){super();Object.assign(this,{geometry,material})}}
class InstancedMesh extends Mesh{constructor(g,m,count){super(g,m);this.count=count;this.instanceMatrix={setUsage(){},needsUpdate:false};this.matrices=[]}setMatrixAt(i,m){this.matrices[i]=m}}
class Mat{constructor(p){Object.assign(this,p);this.color={hex:p.color,setHex(n){this.hex=n}}}}
class Geometry{}
class Shape{moveTo(){}lineTo(){}closePath(){}}
const T={Group:Node,Object3D:Node,Mesh,InstancedMesh,MeshStandardMaterial:Mat,SphereGeometry:Geometry,BoxGeometry:Geometry,ConeGeometry:Geometry,CylinderGeometry:Geometry,TorusGeometry:Geometry,Shape,ExtrudeGeometry:Geometry,DynamicDrawUsage:1};
const root=new Node(), calendar=createCalendarScene(T,root,x=>x);assert.equal(root.children.length,1);
const scene=root.children[0],garden=scene.children[1],advent= garden.children.at(-1),wreath=advent.children[0];
const state=(date,season,lit=true,culture=true)=>{const d=parseDate(date);return {season:season||seasonFor(d,38),liturgical:lit?liturgicalCalendar(d):null,cultural:culture?culturalCalendar(d):null};};
let count=0;const eq=(a,b)=>{assert.equal(a,b);count++};
for(const [date,weeks] of [['2026-11-29',1],['2026-12-06',2],['2026-12-13',3],['2026-12-20',4],['2026-12-08',2]]){calendar.update(state(date),'clear');eq(advent.visible,true);eq(wreath.children.filter(m=>m.material?.emissiveIntensity===.9&&m.visible).length,weeks);}
calendar.update(state('2026-12-25'),'clear');eq(advent.visible,false);eq(scene.children[0].children.at(-1).visible,true);eq(scene.children[3].children.at(-1).visible,true);
calendar.update(state('2026-12-25',null,false,false),'clear');eq(scene.children[0].children.at(-1).visible,false);eq(scene.children[3].children.at(-1).visible,false);
calendar.update(state('2027-07-01'),'clear');eq(calendar.tick(.1,5,270,false),true);eq(calendar.tick(.1,5,270,true),false);
calendar.update(state('2027-07-01'),'storm');eq(calendar.tick(.1,38,300,false),false);
calendar.update(state('2027-10-31'),'clear');eq(calendar.tick(.1,5,270,false),true);eq(calendar.tick(.1,5,270,true),false);
calendar.update(state('2027-10-31'),'snow');calendar.setSnowAmount(.8);const caps=scene.children[0].children.filter(m=>m.material?.transparent);assert.ok(caps.some(m=>m.visible));count++;calendar.setSnowAmount(0);assert.ok(caps.every(m=>!m.visible));count++;eq(calendar.tick(.1,5,270,false),false);
console.log(`PASS ${count} scene state assertions (mock objects; no WebGL)`);
