import test from 'node:test';
import assert from 'node:assert/strict';
import {gymHits,nearbyQuery} from '../lib/nearby.ts';
const point={latitude:28.01234,longitude:-82.41234};
test('queries only send rounded coordinates',()=>{
 const q=nearbyQuery(point);
 assert.ok(q.includes('28.01,-82.41)'));
 assert.ok(!q.includes('01234'));
 assert.throws(()=>nearbyQuery({...point,latitude:91}));
});
test('sort mapped buildings and points by distance, suppress duplicates',()=>{
 const near={type:'way',id:3,center:{lat:28.012,lon:-82.41},tags:{name:'Club','addr:city':'Tampa'}};
 const far={type:'node',id:5,lat:28.08,lon:-82.41,tags:{name:'Second'}};
 assert.deepEqual(gymHits([far,near,near,{}],point).map(h=>h.name),['Club, Tampa','Second']);
});