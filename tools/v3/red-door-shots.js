// Staged review only. Copy to shots/red-door.js in a private tools/media
// kit, then shoot red-door/ on the ordinary /one/ server. The two gallery
// views have exactly C8's opening lens, in the open city's coordinates.
// See src/fall/red-door/gallery.ts and src/one/m6/across.ts.
MEDIA_SECTIONS['red-door']=['From the gallery','Inspection lenses before and after the change.'];
function fixed(name,title,eye,aim,fov,why,{late=false,portrait}={}) {
  MEDIA_SHOTS.push({
    id:'red-door/'+name,title,what:title,where:'Red Door',why,
    from:late?'m7.lift':'m5.meter',stand:late?[134.18,192.1,14.9]:[163.79,192.05,42.66],
    hud:false,measure:true,detail:true,quality:89,hour:18.25,
    setup:(M,A)=>MS.lens(M,A,eye,aim,{fov,secs:1.75,p:portrait??{fov:62}}),
  });
}
const rad=132.8125*Math.PI/180, s=Math.sin(rad), c=Math.cos(rad);
const over=(u,v,y)=>[172.6662+u*c+v*s,250+y,38.8649-u*s+v*c];
const eye=over(-50,-59.8,-52.3), at=over(-2,-7,-33);
const dx=at[0]-eye[0], dz=at[2]-eye[2], distance=Math.hypot(dx,dz);
const yaw=Math.atan2(-dx,-dz)+.015, pitch=Math.atan2(at[1]-eye[1],distance);
const aim=drop=>[eye[0]-distance*Math.sin(yaw),eye[1]+distance*Math.tan(pitch-drop),eye[2]-distance*Math.cos(yaw)];
function gallery(late){
  fixed(late?'after':'standing',late?'The missing volume':'The block intact',eye,aim(.115),31,
    'Compare with the first frame of the unmodified gallery shot.',{late,portrait:{fov:52,at:aim(.01)}});
}
gallery(false);
fixed('before-eye','An eye at the two cuts',[134.18,193.61,14.9],[157.51,224.1,34.71],46,
  'Check alignment of the two physical cuts separately from the player camera.');
const box=(x,up,z)=>[177.397+x*.6795-z*.7337,192.7+up,48.991+x*.7337+z*.6795];
fixed('customer','From the queue',box(-1.93,1.56,-.81),box(-.18,1.24,0),58,
  'Check the front of the ticket window against the old grille.');
fixed('drawer','Behind the grille',box(.754,1.76,1.52),box(.19,1.06,-.02),53,
  'Check the handle, cards and ledger from the clerk’s side.');
fixed('braces','The deck edge seen from below',[149.7,185,42.1],[160.89,190.57,49.79],57,
  'Inspect the joints from beneath, including the narrow deck.');
for(const [i,[x,z,face]] of [[169.26,64.15,-48.65],[165.13,56.95,-47.94],[160.89,49.79,-47.19],
  [156.49,42.67,-46.37],[152,35.63,-45.63]].entries()) {
  const turn=face*Math.PI/180;
  const from=(v,y)=>[x+Math.sin(turn)*v,y,z+Math.cos(turn)*v];
  fixed('under-'+(i+1),'Facing the lip of deck '+(i+1),from(3.62,188.04),from(.19,190.44),61,
    'Check the two exposed cheek plates and the work on the outer edge.');
  fixed('inside-'+(i+1),'Behind the arch of deck '+(i+1),from(-3.2,186.18),from(-2.1,190.4),61,
    'Look up past the stone to check the rear shoe and the fixings underneath.');
}
fixed('cage','A note in the wire',[135.45,159.64,22.1],[133.95,159.36,20.225],47,
  'Check the swing clear of the handrail on the barred landing.');
gallery(true);
fixed('after-eye','An eye at the two cuts after the change',[134.18,193.61,14.9],[157.51,224.1,34.71],46,
  'Check what physically survives at the same bearing.',{late:true});
