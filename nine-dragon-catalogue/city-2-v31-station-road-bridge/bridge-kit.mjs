// Five modular, far-only replacements for the *existing* Station Road bridge row 237789.
// Dimensions and placement transforms are taken from native NEAR rows 2569, 156220..156247,
// and native shapes.ts joins() concrete stiffeners. No new route or collider.
// These box recipes deliberately use the runtime page/cells.ts joinMesh paint format.
// Bounds: normalized local cube [-1,+1], scaled to the matching source half extents.
const palette={deck:{as:18,tint:3},soffit:{as:16,tint:12},edge:{as:16,tint:7},
  flange:{as:16,tint:36},web:{as:16,tint:53},cap:{as:16,tint:73},rib:{as:16,tint:6},ribDark:{as:16,tint:23}};
const part=(lo,hi,colour,tone='wall')=>({lo,hi,paint:palette[colour],tone});
export const designs=[
 {id:'sr-01-deck-fascia',title:'Existing bridge deck / layered fascia',half:[14.115,.25,4],parts:[
    part([-1,.05,-1],[1,1,1],'deck','floor'),
    part([-1,-1,-.94],[1,.05,.94],'soffit'),
    part([-1,-.65,-1],[1,.05,-.94],'edge'),
    part([-1,-.65,.94],[1,.05,1],'edge')
 ]},
 {id:'sr-02-chord-profile',title:'Long reinforced concrete truss chord',half:[14.115,.36,.36],parts:[
    part([-1,-1,-1],[1,-.36,1],'flange'),
    part([-1,.36,-1],[1,1,1],'flange'),
    part([-1,-.36,-.48],[1,.36,.48],'web'),
 ]},
 {id:'sr-03-warren-brace',title:'Warren truss diagonal with stepped section',half:[3.118493225902529,.24,.24],parts:[
    part([-1,-1,-1],[1,-.37,1],'flange'),
    part([-1,.37,-1],[1,1,1],'flange'),
    part([-1,-.37,-.58],[1,.37,.58],'web'),
 ]},
 {id:'sr-04-upright-joint',title:'Vertical truss member with bearing collars',half:[2.05,.20,.20],parts:[
    part([-.84,-.77,-.77],[.84,.77,.77],'flange'),
    part([-1,-1,-1],[-.84,1,1],'cap'),
    part([.84,-1,-1],[1,1,1],'cap'),
 ]},
 {id:'sr-05-cast-stiffener',title:'Existing outer concrete rib, two-step face',half:[.16,2.2,.17],parts:[
    part([-1,-1,-1],[1,1,.20],'rib'),
    part([-.74,-.94,.20],[.74,.94,1],'ribDark'),
    part([-1,-1,.20],[1,-.87,1],'rib'),
    part([-1,.87,.20],[1,1,1],'rib'),
 ]},
];
// The actual cross-district candidate uses fewer parts; at 112m a 0.48 m brace
// is only a few pixels wide. The opening and chord profile matter more than collars.
designs[0].farParts=[part([-1,-1,-.96],[1,1,.96],'deck','floor'),part([-1,-.60,-1],[1,1,-.96],'edge'),part([-1,-.60,.96],[1,1,1],'edge')];
designs[1].farParts=[part([-1,-1,-1],[1,-.28,1],'flange'),part([-1,-.28,-.64],[1,1,.64],'flange')];
designs[2].farParts=[part([-1,-1,-1],[1,1,1],'flange')];
designs[3].farParts=[part([-1,-1,-1],[1,1,1],'cap')];
designs[4].farParts=[part([-1,-1,-1],[1,1,1],'rib')];
