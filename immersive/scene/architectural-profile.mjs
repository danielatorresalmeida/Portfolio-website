// Rounded circular plinth: explicit radial profile, exact original bounds.
export function plinthProfile(radius,height,bevel,segments=5){
 if(![radius,height,bevel].every(Number.isFinite)||radius<=0||height<=0||bevel<=0||!Number.isInteger(segments)||segments<2||segments>16)throw new RangeError('Invalid plinth dimensions');
 const r=Math.min(bevel,radius*.25,height*.25), h=height/2, c=radius-r;
 const points=[[0,-h],[c,-h]];
 for(let i=1;i<=segments;i++){const a=i/segments*Math.PI/2;points.push([c+r*Math.sin(a),-h+r*(1-Math.cos(a))]);}
 points.push([radius,h-r]);
 for(let i=1;i<=segments;i++){const a=i/segments*Math.PI/2;points.push([c+r*Math.cos(a),h-r+r*Math.sin(a)]);}
 points.push([0,h]);return points;
}
