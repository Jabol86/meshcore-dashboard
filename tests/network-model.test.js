import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestRepeaters,traceToken,replaceTraceName,coordinates,mercator,distanceKm,traceSequence,hexMesh} from '../custom_components/meshcore_dashboard/frontend/model.js';
const list=[{id:'aabbccddeeff',name:'WPI Łąwki',type:2},{id:'abcdef123456',name:'RPT Dach',type:2},{id:'112233445566',name:'Osoba',type:1}];
test('name suggestions match Polish letters and exclude the target and people',()=>{
 assert.deepEqual(suggestRepeaters(list,'lawki').map(c=>c.id),['aabbccddeeff']);
 assert.equal(suggestRepeaters(list,'abcd','abcdef123456').length,0);
 assert.equal(suggestRepeaters(list,'Osoba').length,0);
});
test('route name completion replaces just the token at the caret',()=>{
 assert.equal(traceToken('aa, RPT Dach').query,'RPT Dach');
 assert.equal(replaceTraceName('999999999999','aa, RPT Dach','abcdef123456',1),'aa, ab');
 assert.equal(replaceTraceName('999999999999','aa, RPT Dach, bb','abcdef123456',1,12),'aa, ab, bb');
 assert.throws(()=>replaceTraceName('999999999999','invalid, RPT Dach','abcdef123456',1));
});
test('missing GPS is not coerced into a location and only real coordinates are mapped',()=>{
 for(const p of [{},{latitude:null,longitude:null},{adv_lat:0,adv_lon:0},{latitude:'',longitude:'21'},{latitude:91,longitude:10}])assert.equal(coordinates(p),null);
 assert.deepEqual(coordinates({adv_lat:52.1,adv_lon:21.2}),{lat:52.1,lon:21.2});
 assert.equal(mercator({lat:0,lon:0}).x,.5);assert.equal(mercator({lat:0,lon:0}).y,.5);
 assert.ok(Math.abs(distanceKm({lat:52,lon:21},{lat:53,lon:21})-111.19)<.1);
 assert.ok(distanceKm({lat:0,lon:179.9},{lat:0,lon:-179.9})<23);
});
test('full trace sequence mirrors the selected RPT route and serializes SDK comma groups',()=>{
 const p=traceSequence('24fb,2de8,1566',2,true);assert.deepEqual(p.roundtrip,['24fb','2de8','1566','2de8','24fb']);assert.equal(p.path,'24fb,2de8,1566,2de8,24fb');assert.equal(p.flags,1);
 assert.equal(p.bytesHex,'24fb2de815662de824fb');assert.match(p.bytesHex,/^(?:[a-f\d]{4})+$/);
 assert.deepEqual(traceSequence('24fb,2de8,1566',2,false).roundtrip,['24fb','2de8','1566']);
 assert.throws(()=>traceSequence('24fb,2d',2,true));assert.throws(()=>traceSequence('',2,true));
});
test('honeycomb consists of shared hexagon edges without triangular diagonals',()=>{
 const mesh=hexMesh(1000,150),neighbors=mesh.nodes.map(()=>new Set());for(const [a,b] of mesh.links){neighbors[a].add(b);neighbors[b].add(a);assert.ok(Math.abs(Math.hypot(mesh.nodes[a][0]-mesh.nodes[b][0],mesh.nodes[a][1]-mesh.nodes[b][1])-32)<1e-6);}
 assert.ok(mesh.cells.every(c=>c.length===6&&new Set(c).size===6));assert.ok(neighbors.every(n=>n.size<=3));
 for(const [a,b] of mesh.links)for(const c of neighbors[a])assert.equal(neighbors[b].has(c),false);
});
