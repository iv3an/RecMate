// Starter directory. Members can also add gyms from other cities.
export const starterGyms=[
 'Crunch Fitness Carrollwood, Tampa FL',
 'Crunch Fitness South Tampa, Tampa FL',
 'Crunch Fitness Channelside, Tampa FL',
 'Crunch Fitness Tampa Palms, Tampa FL',
 'New Tampa Family YMCA, Tampa FL',
];
export function normalize(value:string){
 return value.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
export function matches(text:string,query:string){
 const target=normalize(text);
 return normalize(query).split(' ').every(word=>target.includes(word));
}
export function directory(names:string[],query:string){
 const unique=new Map<string,string>();
 for(const name of [...starterGyms,...names])unique.set(normalize(name),name);
 return [...unique.values()].filter(name=>matches(name,query)).sort((a,b)=>a.localeCompare(b));
}
type Preference={split?:string;style?:string;pace?:string;gym:string;days:number[];start_hour:number;goal:string;level:string;today:string|null};
export function trainingToday(p:Preference,now=new Date()){
 return !!p.today&&new Date(p.today).toDateString()===now.toDateString();
}
export function compatibility(me:Preference,p:Preference,now=new Date()){
 const overlap=me.days.filter(d=>p.days.includes(d));
 const gap=Math.abs(me.start_hour-p.start_hour);
 const sameGym=me.gym===p.gym;
 const bothToday=trainingToday(p,now)&&trainingToday(me,now);
 const reasons:string[]=[];
 let score=0;
 if(sameGym){score+=35;reasons.push('Same gym')}
 if(bothToday&&gap<=1){score+=30;reasons.push('Both training today')}
 if(overlap.length&&gap<=1){
  score+=15+Math.round(20*overlap.length/Math.max(me.days.length,p.days.length))-(gap*5);
  reasons.push(overlap.length+' shared '+(overlap.length===1?'day':'days'))
 }
 if(p.goal===me.goal){score+=15;reasons.push('Same goal')}
 if(p.level===me.level){score+=10;reasons.push('Same level')}
 if(trainingToday(p,now))score+=5;
 for(const field of ['split','pace','style'] as const){
  if(me[field]&&me[field]!=='Flexible'&&me[field]===p[field]){score+=8;reasons.push(me[field]!)}
 }
 return {score,reasons}
}
