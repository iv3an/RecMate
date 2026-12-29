export type Point={latitude:number;longitude:number};
export type GymHit={name:string;address:string;distance:number;url:string};
type Feature={type:string;id:number;lat?:number;lon?:number;center?:{lat:number;lon:number};tags?:Record<string,string>};
export function nearbyQuery({latitude,longitude}:Point){
 if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||Math.abs(latitude)>90||Math.abs(longitude)>180)throw Error('Invalid location');
 const around='(around:12000,'+latitude.toFixed(2)+','+longitude.toFixed(2)+')';
 return '[out:json][timeout:18];(nwr["leisure"="fitness_centre"]["name"]'+around+';nwr["amenity"="gym"]["name"]'+around+';nwr["leisure"="sports_centre"]["sport"~"fitness|weightlifting|bodybuilding"]["name"]'+around+';);out center 180;';
}
export function gymHits(features:Feature[],origin:Point){
 const hits:GymHit[]=[];
 for(const f of features){
  const t=f.tags,lat=f.center?.lat??f.lat,lon=f.center?.lon??f.lon;
  if(!t?.name||lat==null||lon==null||!['node','way','relation'].includes(f.type))continue;
  const distance=69.09*Math.hypot(lat-origin.latitude,(lon-origin.longitude)*Math.cos(origin.latitude*Math.PI/180));
  const street=[t['addr:housenumber'],t['addr:street']].filter(Boolean).join(' ');
  const address=[street,t['addr:city'],t['addr:state']].filter(Boolean).join(', ');
  const name=[t.name,street,t['addr:city']].filter(Boolean).join(', ').slice(0,80);
  if(!hits.some(h=>h.name===name&&Math.abs(h.distance-distance)<0.05))
    hits.push({name,address,distance,url:'https://www.openstreetmap.org/'+f.type+'/'+f.id});
 }
 return hits.sort((a,b)=>a.distance-b.distance);
}