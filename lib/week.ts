export function key(d:Date){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function offset(d:Date,n:number){const result=new Date(d);result.setDate(result.getDate()+n);return result}
export function week(now:Date,logged:string[],targets:Record<string,number>,fallback:number){
 const start=offset(now,-((now.getDay()+6)%7));
 const dates=Array.from({length:7},(_,i)=>offset(start,i));
 const done=new Set(logged.filter(d=>d<=key(now)));
 const count=(d:Date)=>Array.from({length:7},(_,i)=>done.has(key(offset(d,i)))).filter(Boolean).length;
 const target=targets[key(start)]||fallback;
 const completed=count(start);
 let streak=completed>=target?1:0;
 for(let d=offset(start,-7);targets[key(d)]&&count(d)>=targets[key(d)];d=offset(d,-7))streak++;
 return {dates,done,completed,target,streak,monday:key(start)}
}
export function repeats(d:Date,weekly:boolean){
 return Array.from({length:weekly?4:1},(_,i)=>offset(d,i*7).toISOString())
}
export function calendarFile(id:string,start:string,title:string){
 const stamp=(d:Date)=>d.toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const clean=title.slice(0,120).replace(/[\r\n]+/g,' ').replace(/[\\,;]/g,'\\$&');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RecMate//Training//EN','BEGIN:VEVENT','UID:'+id+'@recmate','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(new Date(start)),'DTEND:'+stamp(new Date(Date.parse(start)+3600000)),'SUMMARY:'+clean,'BEGIN:VALARM','TRIGGER:-PT30M','ACTION:DISPLAY','DESCRIPTION:Workout in 30 minutes','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
