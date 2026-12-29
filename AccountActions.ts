import {Platform,Share} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {supabase} from './lib/supabase';
import {calendarFile} from './lib/week';
export async function saveFile(name:string,body:string,mime:string){
 if(Platform.OS==='web'){
  const url=URL.createObjectURL(new Blob([body],{type:mime}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
 }else{
  const file=new File(Paths.cache,name);
  file.create({overwrite:true});file.write(body);
  try{await Share.share({url:file.uri})}finally{if(file.exists)file.delete()}
 }
}
export function exportCalendar(id:string,start:string,title:string){
 return saveFile('RecMate.ics',calendarFile(id,start,title),'text/calendar')
}
export async function exportAccount(id:string,enabled:boolean){
 const {data,error}=await supabase.auth.getUser();if(error)throw error;
 const archive:Record<string,unknown>={email:data.user.email};
 const tables=['profiles','links','activity','blocks',...(enabled?['week_targets','training_log','open_sessions','rsvps','attendance']:[])];
 for(const table of tables){
  const rows:unknown[]=[];
  const field:Record<string,string>={profiles:'id',blocks:'target',week_targets:'monday',training_log:'trained',attendance:'invite',rsvps:'session_id'};
  for(;;){
   let query=supabase.from(table).select('*').order(field[table]||'id').range(rows.length,rows.length+199);
   if(table==='profiles')query=query.eq('id',id);
   if(table==='open_sessions')query=query.eq('host',id);
   if(table==='rsvps'||table==='attendance')query=query.eq('member',id);
   const r=await query;if(r.error)throw r.error;
   rows.push(...r.data);if(r.data.length<200)break
  }
  archive[table]=rows;
 }
 if(!enabled)archive.localProgress=JSON.parse(localStorage.getItem('progress:'+id)||'{}');
 await saveFile('RecMate.json',JSON.stringify(archive,null,2),'application/json')
}
export async function inviteFriend(gym:string){
 const message='Join me at '+gym+' on RecMate. Search for our gym in Discover.';
 const url=process.env.EXPO_PUBLIC_INVITE_URL;
 const text=url?.startsWith('https://')?message+' '+url:message;
 if(Platform.OS==='web'){
  if(navigator.share)await navigator.share({text});
  else {await navigator.clipboard.writeText(text);return 'Invitation copied'}
 }else await Share.share({message:text});
 return '';
}
