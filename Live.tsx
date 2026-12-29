import {countEvent,diagnostics} from './Recovery';
import {Progress} from './Progress';
import {key,week,repeats} from './lib/week';
import {exportAccount,exportCalendar,inviteFriend} from './AccountActions';
import {GymSearch} from './GymSearch';
import {Share} from 'react-native';
import {Switch} from 'heroui-native/switch';
import {Tabs} from 'heroui-native/tabs';
import {Conversation,dateLabel} from './Conversation';
import {compatibility,directory,matches,normalize,trainingToday as isToday} from './lib/discovery';
import {SignIn} from './SignIn';
import React,{useState,useEffect,useRef} from 'react';
import {View,Text,Image,TextInput,ScrollView,StatusBar,RefreshControl,KeyboardAvoidingView,Platform,AppState} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Button} from 'heroui-native/button';
import {Card} from 'heroui-native/card';
import Animated,{FadeIn} from 'react-native-reanimated';
import {supabase as db} from './lib/supabase';
import {goals,levels,days} from './lib/partners';
import {Chip,Tap,Icon,s,usePalette} from './ui';
import {Dock,tick,type Tab} from './Social';
import {ThemeToggle,changeTheme} from './ThemeToggle';
import {photo} from './Photo';
import {pushToken} from './Push';

type OpenSession={id:string;host:string;starts:string;gym:string;title:string};
type Member={discoverable?:boolean;split?:string;pace?:string;style?:string;id:string;name:string;gym:string;goal:string;level:string;days:number[];start_hour:number;bio:string;today:string|null;avatar:string|null};
type Link={id:string;sender:string;recipient:string;accepted:boolean;created:string};
export type EventRow=Omit<Link,'accepted'>&{scheduled:string|null;body:string;status:string};
type Gym={id:string;name:string};
const hour=(h:number)=>(h%12||12)+(h<12?' AM':' PM');
const time=(t:string)=>new Date(t).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
const dayKey=(d:Date)=>d.toDateString();
const message=(e:unknown)=>e instanceof Error?e.message:String((e as any)?.message||'Please try again.');
function Avatar({p,size=54}:{p:Member;size?:number}){
 const c=usePalette(),style={width:size,height:size,borderRadius:size/2,backgroundColor:c.line};
 return p.avatar?<Image source={{uri:p.avatar}} style={style}/>:<View style={[style,{alignItems:'center',justifyContent:'center'}]}><Text style={{fontSize:size*.36,fontWeight:'700',color:c.ink}}>{p.name[0]?.toUpperCase()}</Text></View>
}
function Field({label,value,set,secret=false,multi=false}:{label:string;value:string;set:(v:string)=>void;secret?:boolean;multi?:boolean}){
 const c=usePalette();
 return <TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={c.muted} value={value} onChangeText={set} autoCapitalize="none" secureTextEntry={secret} multiline={multi} style={{fontSize:16,padding:15,borderRadius:16,backgroundColor:c.fill,color:c.ink,minHeight:multi?80:48}}/>
}
function Choices({items,value,set}:{items:string[];value:string;set:(v:string)=>void}){
 return <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{gap:6}}>{items.map(v=><Chip key={v} label={v} selected={value===v} onPress={()=>set(v)}/>)}</ScrollView>
}
export function Gate({preview}:{preview:()=>React.ReactNode}){
 return <SignIn preview={preview} live={uid=><Live key={uid} id={uid}/>}/>
}
function Live({id}:{id:string}){
 const c=usePalette();
 const [profiles,people]=useState<Member[]>([]),[gyms,locations]=useState<Gym[]>([]),[links,pairs]=useState<Link[]>([]),[events,activity]=useState<EventRow[]>([]);
 const [home,setHome]=useState(true),[weekly,repeat]=useState(false),[sessionName,setSessionName]=useState('');
 const [offline,isOffline]=useState(false);
 const [verified,setVerified]=useState<boolean|null>(null);
 const [blocks,setBlocks]=useState<string[]>([]);
 const [confirm,confirmText]=useState('');
 const [open,setOpen]=useState<OpenSession[]>([]);
 const [joins,setJoins]=useState<{session_id:string;member:string}[]>([]);
 const [checks,setChecks]=useState<{invite:string;member:string}[]>([]);
 const [progress,setProgress]=useState<{logs:string[];targets:Record<string,number>}>(()=>{
   try{return JSON.parse(localStorage.getItem('progress:'+id)||'null')||{logs:[],targets:{}}}catch{return {logs:[],targets:{}}}
 });
 const synced=profiles.some(p=>p.id===id&&typeof p.discoverable==='boolean');
 const [loaded,ready]=useState(false),[busy,wait]=useState(false),[note,say]=useState(''),[tab,select]=useState<Tab>('Discover');
 const [page,go]=useState(''),[peer,pick]=useState(''),[query,search]=useState(''),[filter,choose]=useState('My gym'),[section,group]=useState('Received');
 const [stage,advance]=useState(0),[selectedGym,focusGym]=useState('');
 const [body,type]=useState(''),[gym,place]=useState(''),[day,date]=useState(0),[slot,start]=useState(18);
 const [draft,edit]=useState<Member>({id,name:'',bio:'',gym:'',level:levels[0],goal:goals[0],days:[],start_hour:18,today:null,avatar:null});
 const [seen,read]=useState<Record<string,string>>(()=>JSON.parse(localStorage.getItem('seen:'+id)||'{}'));
 const drafts=useRef<Record<string,string>>({});
 const fromChat=useRef(false);
 const revision=useRef(0);
 const me=profiles.find(p=>p.id===id),person=profiles.find(p=>p.id===peer);
 const [push,setPush]=useState<boolean|null>(null);
 const [mode,setMode]=useState('system');
 useEffect(()=>{
   if(page!=='settings')return;
   let active=true;
   setMode(localStorage.getItem('appearance')||'system');setPush(null);
   db.auth.getUser().then(({data})=>{if(active)setVerified(!!data.user?.email_confirmed_at)});
   db.from('blocks').select('target').then(({data})=>{if(active)setBlocks((data||[]).map(v=>v.target))});
   db.from('push_devices').select('owner').eq('owner',id).maybeSingle().then(({data,error})=>{
    if(!active)return;
    if(error)say('Could not check notification settings.');else setPush(!!data)
   });
   return ()=>{active=false}
 },[page,id]);

 const gymName=(key:string)=>gyms.find(g=>g.id===key)?.name||'';
 const other=(r:Link|EventRow)=>r.sender===id?r.recipient:r.sender;
 const link=(key:string)=>links.find(l=>other(l)===key);
 const thread=(key:string)=>events.filter(e=>other(e)===key);
 const inbox=events.filter(e=>e.recipient===id && e.created>(seen[e.sender]||''));
 const requests=links.filter(l=>!l.accepted&&l.recipient===id);
 async function refresh(){

  const n=++revision.current;
  const [p,g,l,a]=await Promise.all([db.from('profiles').select('*').eq('id',id).maybeSingle(),db.from('gyms').select('*').order('name'),db.from('links').select('*'),db.from('activity').select('*').order('created',{ascending:false}).order('id').range(0,999)]);
  for(const r of [p,g,l,a])if(r.error)throw r.error;
  if(a.data?.length===1000){
   for(let start=1000;;start+=500){
    const more=await db.from('activity').select('*').order('created',{ascending:false}).order('id').range(start,start+499);
    if(more.error)throw more.error;
    a.data.push(...more.data);if(more.data.length<500||n!==revision.current)break
   }
  }
  const rest:Member[]=[];
  if(p.data){
   for(let start=0;;start+=60){
    const batch=await db.from('profiles').select('*').neq('id',id).order('id').range(start,start+59);
    if(batch.error)throw batch.error;
    rest.push(...batch.data);
    if(batch.data.length<60||n!==revision.current)break;
   }
  }
  if(p.data&&typeof p.data.discoverable==='boolean'){
   const [logs,goals,open,joins,checks]=await Promise.all([
    db.from('training_log').select('trained').order('trained',{ascending:false}),
    db.from('week_targets').select('monday,target'),
    db.from('open_sessions').select('*').gte('starts',new Date().toISOString()).order('starts'),
    db.from('rsvps').select('*'),db.from('attendance').select('*')
   ]);
   for(const r of [logs,goals,open,joins,checks])if(r.error)throw r.error;
   if(n!==revision.current)return;
   const snapshot={logs:logs.data!.map(v=>v.trained),targets:Object.fromEntries(goals.data!.map(v=>[v.monday,v.target]))};
   setProgress(snapshot);
   try{localStorage.setItem('progress:'+id,JSON.stringify(snapshot))}catch{}
   setOpen(open.data!);setJoins(joins.data!);setChecks(checks.data!)
  }
  if(n!==revision.current)return;
  people(p.data?[p.data,...rest]:[]);locations(g.data!);pairs(l.data!);activity(a.data!);isOffline(false);ready(true)
 }
 useEffect(()=>{
  const sync=()=>refresh().catch(e=>{isOffline(true);countEvent('Sync errors');say(message(e))});
  sync();
  const channel=db.channel('rec-'+id).on('postgres_changes',{event:'*',schema:'public',table:'activity'},change=>{
     if(change.eventType==='DELETE'){sync();return}
     const row=change.new as EventRow;
     if(row.sender!==id&&row.recipient!==id)return;
     activity(prev=>[row,...prev.filter(v=>v.id!==row.id)].sort((a,b)=>b.created.localeCompare(a.created)));
   })
   .on('postgres_changes',{event:'*',schema:'public',table:'links'},sync).subscribe();
  const resume=AppState.addEventListener('change',v=>{if(v==='active')sync()});
  const timer=setInterval(()=>{if(AppState.currentState!=='background')sync()},90000);
  return ()=>{clearInterval(timer);resume.remove();void db.removeChannel(channel)}
 },[id]);
 useEffect(()=>{
  if(page==='chat'&&inbox.some(e=>e.sender===peer)){
   const next={...seen,[peer]:thread(peer)[0].created};read(next);localStorage.setItem('seen:'+id,JSON.stringify(next))
  }
 },[events,page,peer]);
 async function run(fn:()=>Promise<void>){
  if(busy)return;wait(true);say('');
  try{await fn()}catch(e){say(message(e))}finally{wait(false)}
 }
 async function write(q:PromiseLike<{error:unknown}>,after?:()=>void){
  const r=await q;if(r.error)throw r.error;tick();after?.();await refresh()
 }
 function navigate(next:Tab){countEvent(next);setHome(next==='Discover');repeat(false);confirmText('');fromChat.current=false;focusGym('');select(next);go('');say('');search('');type('');pick('')}
 function visit(key:string,destination='person'){repeat(false);fromChat.current=page==='chat';pick(key);go(destination);type('');say('')}
 function save(){return run(async()=>{
   let key=gyms.find(g=>normalize(g.name)===normalize(gym))?.id;
   if(!draft.name.trim()||draft.name.trim().length>40||!draft.days.length||normalize(gym).length<3||gym.trim().length>80||draft.bio.length>240)throw Error('Enter a name, gym, training days and a bio under 241 characters.');
   if(!key){
    const result=await db.from('gyms').insert({name:gym.trim()}).select().single();
    if(result.error?.code==='23505'){
      await refresh();throw Error('This gym was just added. Select it and save again.')
    }
    if(result.error)throw result.error;key=result.data.id
   }
   await write(db.from('profiles').upsert({...draft,name:draft.name.trim(),gym:key}),()=>go(''))
 })}
 const signout=()=>run(async()=>{localStorage.removeItem('progress:'+id);if(Platform.OS==='ios')await db.from('push_devices').delete().eq('owner',id);const {error}=await db.auth.signOut({scope:'local'});if(error)throw error});
 const heading=(v:string)=><Text style={[s.head,{color:c.ink}]}>{v}</Text>;
 const sub=(v:string)=><Text style={[s.body,{color:c.muted}]}>{v}</Text>;
 const btn=(title:string,action:()=>void,primary=false)=><Button isDisabled={busy} variant={primary?'primary':'secondary'} onPress={action}>{title}</Button>;
 const card={padding:16,gap:10,borderRadius:20,backgroundColor:c.fill};
 const hours=Array.from({length:24},(_,i)=>hour(i));
 const segment=(items:string[],value:string,onChange:(v:string)=>void)=><Tabs value={value} onValueChange={onChange}>
 <Tabs.List style={{backgroundColor:c.fill,borderRadius:16,padding:4,alignSelf:'stretch'}}>
 <Tabs.Indicator style={{backgroundColor:c.bg,borderRadius:12}}/>
 {items.map(item=><Tabs.Trigger key={item} value={item} style={{flex:1,paddingHorizontal:0,minHeight:40}}><Text style={{color:item===value?c.ink:c.muted,fontWeight:'600',fontSize:14}}>{item}</Text></Tabs.Trigger>)}
 </Tabs.List></Tabs>;
 const empty=(icon:'Matches'|'Messages'|'Discover'|'calendar',title:string,detail:string,action?:React.ReactNode)=><View style={{alignItems:'center',paddingVertical:30,gap:12}}>
 <View style={{height:64,width:64,borderRadius:32,backgroundColor:c.fill,alignItems:'center',justifyContent:'center'}}><Icon name={icon} size={28}/></View>
 {heading(title)}<Text style={[s.body,{textAlign:'center',color:c.muted,maxWidth:300}]}>{detail}</Text>{action}</View>;

 const gymOptions=directory(gyms.map(g=>g.name),gym);
 const validate=()=>{
  if(stage===0&&(!draft.name.trim()||draft.name.trim().length>40||draft.bio.length>240))return say('Use a name up to 40 characters and a bio up to 240.');
  if(stage===5&&!draft.days.length)return say('Select at least one training day.');
  if(stage===2&&(normalize(gym).length<3||gym.trim().length>80))return say('Choose a gym or enter its name and city.');
  say('');advance(stage+1)
 };
 const prompts=[
  ['What should we call you?', 'This name appears on your profile and in messages.'],
  ['Add a profile photo', 'Help your partner recognize you at the gym. You can skip this for now.'],
  ['Where do you train?', 'Search by gym or city. If yours is missing, enter its name and city.'],
  ['What’s your goal?', 'Choose the main reason you train.'],
  ['How long have you trained?', 'Choose the level that feels right for you.'],
  ['When do you train?', 'Select your usual training days.'],
  ['What time works best?', 'Choose a typical start time in your gym’s local time.'],
 ];
 const options=(values:string[],field:'goal'|'level')=>values.map((v,i)=>{
  const selected=v===draft[field];
  return <Tap key={v} label={v} selected={selected} onPress={()=>{tick();edit({...draft,[field]:v})}}
    style={{...s.row,borderRadius:18,borderWidth:selected?2:1,borderColor:selected?c.ink:c.line,padding:selected?17:18,backgroundColor:selected?c.fill:c.bg}}>
    <View style={{flex:1,gap:4}}><Text style={[s.name,{color:c.ink}]}>{v}</Text>
     {sub((field==='level'?['I’m learning the basics','I’m comfortable with a routine','I follow a structured program']:['Lift heavier','Build muscle','Improve endurance','Stay active'])[i])}
    </View>
    <View style={{width:24,height:24,borderRadius:12,borderWidth:1,borderColor:selected?c.ink:c.line,backgroundColor:selected?c.ink:c.bg,alignItems:'center',justifyContent:'center'}}>{selected&&<Icon name="check" color={c.bg} size={15}/>}</View>
   </Tap>
 });
 const setup=<> 
   <View style={[s.row,{gap:5}]}>{prompts.map(([title],i)=><View key={title} style={{height:4,borderRadius:4,flex:1,backgroundColor:i<=stage?c.ink:c.line}}/>)}</View>
   <View style={{gap:9,marginVertical:12}}>
    <Text style={[s.small,{color:c.muted}]}>Step {stage+1} of {prompts.length}</Text>
    <Text accessibilityRole="header" style={[s.title,{fontSize:32,color:c.ink}]}>{prompts[stage][0]}</Text>
    {sub(prompts[stage][1])}
   </View>
   {stage===0&&<><Field label="First name or nickname" value={draft.name} set={name=>edit({...draft,name})}/>{sub('Your profile, gym and schedule are visible to signed-in members.')}</>}
   {stage===1&&<View style={{alignItems:'center',gap:18,paddingVertical:12}}><Avatar p={draft} size={142}/>
    {btn(draft.avatar?'Change photo':'Choose photo',()=>run(async()=>{const avatar=await photo();if(avatar)edit({...draft,avatar})}))}</View>}
   {stage===2&&<>
    <Field label="Search gyms or cities" value={gym} set={place}/><GymSearch select={place}/>
    {gymOptions.slice(0,8).map(name=><Tap key={name} label={name} selected={name===gym} onPress={()=>place(name)} style={{...s.row,paddingVertical:16,borderBottomWidth:1,borderColor:c.line}}>
     <Icon name="pin"/><Text style={[s.body,{flex:1,color:c.ink}]}>{name}</Text>{name===gym&&<Icon name="check"/>}</Tap>)}
    {gym.trim().length>=3&&!gymOptions.some(n=>normalize(n)===normalize(gym))&&sub('Saving your profile adds this gym to the shared directory.')}
   </>}
   {stage===3&&options(goals,'goal')}
   {stage===4&&options(levels,'level')}
   {stage===5&&<View style={s.wrap}>{[1,2,3,4,5,6,0].map(i=><Chip key={i} label={['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][i]} selected={draft.days.includes(i)} onPress={()=>edit({...draft,days:draft.days.includes(i)?draft.days.filter(d=>d!==i):[...draft.days,i]})}/>)}</View>}
   {stage===6&&<>{['Morning','Afternoon','Evening','Late night'].map((period,i)=><View key={period} style={{gap:8}}>
    {sub(period)}<View style={s.wrap}>{Array.from({length:6},(_,j)=>(i*6+j+6)%24).map(h=><Chip key={h} label={hour(h)} selected={draft.start_hour===h} onPress={()=>edit({...draft,start_hour:h})}/>)}</View></View>)}</>}
 </>;
 const editor=<>
 {sub(me?.discoverable===false?'Your accepted partners can see your profile.':'Signed-in members can see your profile, gym and usual schedule.')}
 <View style={s.row}><Avatar p={draft}/>{btn('Choose photo',()=>run(async()=>{const avatar=await photo();if(avatar)edit({...draft,avatar})}))}</View>
 <Field label="Display name" value={draft.name} set={name=>edit({...draft,name})}/>
 <Field label="About you" value={draft.bio} set={bio=>edit({...draft,bio})} multi/>
 {heading('Home gym')}{sub('Search by gym, neighborhood or city. If yours is missing, type its full name and city.')}
 <Field label="Gym and city" value={gym} set={place}/><GymSearch select={place}/>
 {gymOptions.slice(0,8).map(name=><Tap key={name} label={name} onPress={()=>place(name)} style={{...s.row,padding:13,backgroundColor:c.fill,borderRadius:16}}>
 <Icon name="pin" size={19}/><Text style={[s.body,{color:c.ink,flex:1}]}>{name}</Text>{gym===name&&<Icon name="check"/>}</Tap>)}
 {gym.trim().length>=3&&!gymOptions.some(name=>normalize(name)===normalize(gym))&&sub('Saving adds this gym to the shared directory.')}
 {heading('Goal')}<Choices items={goals} value={draft.goal} set={goal=>edit({...draft,goal})}/>
 {synced&&<>
 {heading('Training split')}<Choices items={['Flexible','Full body','Upper / lower','Push pull legs','Body part']} value={draft.split||'Flexible'} set={split=>edit({...draft,split})}/>
 {heading('Intensity')}<Choices items={['Flexible','Easy','Moderate','Hard']} value={draft.pace||'Flexible'} set={pace=>edit({...draft,pace})}/>
 {heading('Partner style')}<Choices items={['Flexible','Quiet focus','Social','Push each other']} value={draft.style||'Flexible'} set={style=>edit({...draft,style})}/>
 </>}
 {heading('Experience')}<Choices items={levels} value={draft.level} set={level=>edit({...draft,level})}/>
 {heading('Weekly availability')}<View style={s.wrap}>{days.map((d,i)=><Chip key={d} label={d} selected={draft.days.includes(i)} onPress={()=>edit({...draft,days:draft.days.includes(i)?draft.days.filter(j=>j!==i):[...draft.days,i]})}/>)}</View>
 {sub('Usual start time · local gym time')}<Choices items={hours} value={hour(draft.start_hour)} set={v=>edit({...draft,start_hour:hours.indexOf(v)})}/>
 {btn('Save profile',save,true)}</>;

 function content(){
  if(!loaded&&offline)return <>{heading('Last saved progress')}{sub('Sync unavailable. Only your saved training days are shown.')}
  <Progress logged={progress.logs} targets={progress.targets} fallback={3} change={()=>{}} log={()=>{}} busy offline/>
  {btn('Reconnect',()=>run(refresh),true)}{btn('Sign out',signout)}</>;
  if(!loaded)return note?btn('Try again',()=>run(refresh)):sub('Loading your profile…');
  if(!me)return setup;
  if(page==='edit')return editor;
  const partners=profiles.filter(p=>link(p.id)?.accepted);
  const workout=events.filter(e=>e.scheduled&&e.status!=='declined').sort((a,b)=>Date.parse(a.scheduled!)-Date.parse(b.scheduled!));
  const today=new Date();
  const dates=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(today.getDate()+i);return d});
  const chosen=dates[day];const when=new Date(chosen);when.setHours(slot,0,0,0);
  const w=week(today,progress.logs,progress.targets,me.days.length);
  async function updateProgress(target:number,d?:string,undo=false){
   if(synced){
    if(!progress.targets[w.monday]||!d){
     const r=await db.from('week_targets').upsert({owner:id,monday:w.monday,target});
     if(r.error)throw r.error
    }
    if(d){
     const r=await (undo?db.from('training_log').delete().eq('owner',id).eq('trained',d):db.from('training_log').insert({trained:d}));
     if(r.error)throw r.error
    }
   }
   const next={logs:d?undo?progress.logs.filter(v=>v!==d):Array.from(new Set([...progress.logs,d])):progress.logs,targets:{...progress.targets,[w.monday]:target}};
   setProgress(next);try{localStorage.setItem('progress:'+id,JSON.stringify(next))}catch{}tick();
   if(synced)await refresh()
  }
  const names=dates.map(d=>days[d.getDay()]+' '+d.getDate());
  const calendar=<View style={{...s.row,gap:4}}>{dates.map((d,i)=>{
   const active=i===day,ink=active?c.bg:c.ink;
   const booked=open.some(v=>(v.host===id||joins.some(j=>j.session_id===v.id&&j.member===id))&&dayKey(new Date(v.starts))===dayKey(d))||workout.some(e=>dayKey(new Date(e.scheduled!))===dayKey(d));
   return <Tap key={names[i]} selected={active} label={names[i]+(booked?', session scheduled':'')} onPress={()=>{date(i);tick()}} style={{flex:1,alignItems:'center',paddingVertical:10,gap:6,borderRadius:16,backgroundColor:active?c.ink:c.fill}}>
   <Text style={{color:active?ink:c.muted,fontSize:11}}>{days[d.getDay()]}</Text>
   <Text style={{fontWeight:'700',fontSize:17,color:ink}}>{d.getDate()}</Text>
   <View style={{height:5,width:5,borderRadius:3,backgroundColor:booked?ink:'transparent'}}/></Tap>
  })}</View>;
  const recur=<View style={s.row}><Text style={[s.body,{color:c.ink,flex:1}]}>Repeat weekly for 4 weeks</Text><Switch accessibilityLabel="Repeat weekly" isSelected={weekly} onSelectedChange={repeat}/></View>
  const sessionCard=(v:OpenSession)=>{
   const host=v.host===id;
   const attendees=joins.filter(j=>j.session_id===v.id);
   const joined=attendees.some(j=>j.member===id);
   return <Card key={v.id} style={card}>
    {heading(v.title)}{sub(time(v.starts))}{sub(gymName(v.gym)+' · '+(host?'Hosted by you':profiles.find(p=>p.id===v.host)?.name||'Member'))}
    {host&&sub(attendees.length?attendees.map(j=>profiles.find(p=>p.id===j.member)?.name||'Member').join(', '):'Open for partners')}
    {host?(confirm===v.id?<View style={s.row}>{btn('Keep',()=>confirmText(''))}{btn('Confirm cancel',()=>run(()=>write(db.from('open_sessions').delete().eq('id',v.id))))}</View>:btn('Cancel session',()=>confirmText(v.id))):
     btn(joined?'Leave session':'Join session',()=>run(()=>write(joined?db.from('rsvps').delete().eq('session_id',v.id).eq('member',id):db.from('rsvps').insert({session_id:v.id}))),!joined)}
    {(joined||host)&&btn('Add to calendar',()=>run(()=>exportCalendar(v.id,v.starts,v.title)))}
   </Card>
  };
  function connection(p:Member){
   const l=link(p.id);
   if(!l&&me?.discoverable===false)return sub('Turn on Discover in Settings to connect.');
   if(!l)return btn('Connect',()=>run(()=>write(db.from('links').insert({recipient:p.id}))),true);
   if(l.accepted)return <>{btn('Message',()=>visit(p.id,'chat'),true)}{btn('Invite to workout',()=>visit(p.id,'invite'))}</>;
   return <>{l.recipient===id&&btn('Accept',()=>run(()=>write(db.from('links').update({accepted:true}).eq('id',l.id),()=>group('Partners'))),true)}
   {btn(l.sender===id?'Withdraw request':'Decline',()=>run(()=>write(db.from('links').delete().eq('id',l.id))))}</>
  }
  const row=(p:Member,detail:string,dest='person')=><Tap key={p.id} label={p.name} onPress={()=>visit(p.id,dest)} style={{...s.row,paddingVertical:8}}>
    <Avatar p={p}/><View style={{flex:1,gap:4}}><Text style={[s.name,{color:c.ink}]}>{p.name}</Text>
    <Text numberOfLines={2} style={[s.small,{color:c.muted}]}>{detail}</Text></View>
    {dest==='invite'?<Icon name="calendar"/>:inbox.some(e=>e.sender===p.id)&&<View style={{backgroundColor:c.ink,width:9,height:9,borderRadius:5}}/>}
  </Tap>;
  function event(e:EventRow){
    const p=profiles.find(m=>m.id===other(e));const mine=e.sender===id;
    return <Card key={e.id} style={card}>
     {e.scheduled&&heading(time(e.scheduled))}
     <Text style={[s.body,{color:c.ink}]}>{e.body}</Text>
     {sub((mine?'With '+(p?.name||'partner'):p?.name||'Partner')+' · '+(e.scheduled?e.status:time(e.created)))}
     {e.status==='accepted'&&e.scheduled&&Date.parse(e.scheduled)>Date.now()&&btn('Add to calendar',()=>run(()=>exportCalendar(e.id,e.scheduled!,e.body)))}
     {synced&&e.status==='accepted'&&e.scheduled&&Date.parse(e.scheduled)<=Date.now()&&<>
      {sub(checks.filter(v=>v.invite===e.id).length===2?'Both checked in':checks.some(v=>v.invite===e.id&&v.member!==id)?'Partner checked in':'Awaiting partner check-in')}
      {Date.now()-Date.parse(e.scheduled)<172800000&&(checks.some(v=>v.member===id&&v.invite===e.id)?
       btn('Undo attendance',()=>run(()=>write(db.from('attendance').delete().eq('member',id).eq('invite',e.id)))):
       btn('I attended',()=>run(async()=>{const r=await db.from('attendance').insert({invite:e.id});if(r.error)throw r.error;
        const d=key(new Date(e.scheduled!));if(!progress.logs.includes(d)&&d>=w.monday)await updateProgress(w.target,d);else await refresh()
       }),true))}
     </>}
     {!!e.scheduled&&!mine&&e.status==='pending'&&Date.parse(e.scheduled)>Date.now()&&<View style={s.row}>
       {['accepted','declined'].map(status=><View key={status}>{btn(status==='accepted'?'Accept':'Decline',()=>run(()=>write(db.from('activity').update({status}).eq('id',e.id))),status==='accepted')}</View>)}
     </View>}
    </Card>
  }
  const editSelf=()=>{edit(me);place(gymName(me.gym));go('edit')};
  if(page==='settings')return <>
   {heading('Account')}
   <Card style={card}><Tap label="Edit profile" onPress={editSelf} style={s.row}><Avatar p={me} size={54}/><View style={{flex:1}}>{heading(me.name)}{sub('Edit profile and schedule')}</View><Icon name="Profile"/></Tap></Card>
   {verified!==null&&sub(verified?'Email verified':'Email not verified')}
   {heading('Appearance')}
   {segment(['System','Light','Dark'],mode[0].toUpperCase()+mode.slice(1),v=>{const next=v.toLowerCase() as 'system'|'dark'|'light';changeTheme(next);setMode(next)})}
   {heading('Notifications')}
   <Card style={card}><View style={s.row}><Icon name="bell"/><Text style={[s.name,{color:c.ink,flex:1}]}>Push alerts</Text>
   <Switch accessibilityLabel="Push alerts" isDisabled={busy||push===null||(!push&&Platform.OS!=='ios')} isSelected={!!push} onSelectedChange={v=>run(async()=>{
    if(v){const token=await pushToken();await write(db.from('push_devices').upsert({owner:id,token}),()=>setPush(true))}
    else await write(db.from('push_devices').delete().eq('owner',id),()=>setPush(false))
   })}/></View>
   {sub(Platform.OS==='ios'?'Get partner requests, messages and workout invites in the iPhone build.':push?'Alerts are enabled on your registered phone. Switching off disables them there.':'Enable push on the RecMate iPhone build. In-app alerts still appear here.')}
   <Button variant="ghost" onPress={()=>go('alerts')}>View notifications</Button></Card>
   {heading('Privacy')}
   <Card style={card}>{sub('Signed-in members can see your gym and training schedule. To block or report someone, open their profile.')}</Card>
   {synced&&<Card style={card}><View style={s.row}><Text style={[s.name,{color:c.ink,flex:1}]}>Show in Discover</Text>
   <Switch isDisabled={busy} accessibilityLabel="Show in Discover" isSelected={!!me.discoverable} onSelectedChange={discoverable=>run(()=>write(db.from('profiles').update({discoverable}).eq('id',id)))}/></View>
   {sub('When off, only accepted partners can see your profile. Your hosted sessions are hidden from others. Existing invitations and RSVPs remain.')}</Card>}
   {!!blocks.length&&<Card style={card}>{heading('Blocked members')}
   {blocks.map(target=><View key={target} style={s.row}><Text style={[s.body,{color:c.ink,flex:1}]}>Member {target.slice(0,6)}</Text>
    {btn('Unblock',()=>run(()=>write(db.from('blocks').delete().eq('owner',id).eq('target',target),()=>setBlocks(blocks.filter(v=>v!==target)))))}</View>)}</Card>}
   {btn('Device diagnostics',()=>go('metrics'))}
   {btn('Export my data',()=>run(()=>exportAccount(id,synced)))}
   {synced&&btn('Delete account',()=>{confirmText('');go('delete')})}
   <Button variant="outline" isDisabled={busy} onPress={signout}>Sign out</Button></>;






  if(page==='metrics')return <>{heading('On this device')}{sub('Screen visits and errors since the last reset. No data is sent to analytics services.')}
    <Card style={card}>{Object.entries(diagnostics()).map(([label,n])=><View key={label} style={[s.row,{justifyContent:'space-between'}]}>{sub(label)}{heading(String(n))}</View>)}</Card>
    {btn('Reset counts',()=>{localStorage.removeItem('recmate-metrics');go('settings')})}</>;
  if(page==='delete')return <>{heading('Permanently delete account?')}{sub('Your profile, workouts, connections and shared chats will be erased for both sides. This cannot be undone. Sign in within the last 10 minutes and type DELETE.')}
   <Field label="Type DELETE" value={confirm} set={confirmText}/>
   {btn('Keep account',()=>go('settings'))}
   {confirm==='DELETE'&&btn('Permanently delete',()=>run(async()=>{
    const r=await db.rpc('remove_my_account',{confirmation:confirm});if(r.error)throw r.error;
    for(const prefix of ['progress:','seen:'])localStorage.removeItem(prefix+id);
    await db.auth.signOut({scope:'local'})
   }))}</>;
  if(page==='alerts')return <>{heading('Notifications')}
   {requests.length>0&&btn(requests.length+' partner requests',()=>{group('Received');navigate('Matches')})}
   {partners.filter(p=>inbox.some(e=>e.sender===p.id)).map(p=>row(p,thread(p.id)[0]?.body,'chat'))}
   {!requests.length&&!inbox.length&&sub('You’re all caught up.')}</>;
  if(page==='chat'&&person&&!link(peer)?.accepted)return sub('This chat is unavailable.');
  if(page&&page!=='host'&&!person)return sub('This partner is no longer available.');
  if(person&&page==='report')return <>{heading('Report '+person.name)}
    <Field label="What happened?" value={body} set={type} multi/>
    {btn('Submit report',()=>run(()=>write(db.from('reports').insert({target:peer,reason:body.trim()}),()=>{go('person');say('Report submitted.')})),true)}</>;
  if(person&&page==='block')return <>{heading('Block '+person.name+'?')}{sub('You will no longer see each other or receive messages from each other.')}
    {btn('Block partner',()=>run(()=>write(db.from('blocks').insert({target:peer}),()=>navigate('Discover'))),true)}</>;
  if(person&&page==='person')return <>
   <Avatar p={person} size={104}/>{heading(person.name)}{sub(gymName(person.gym)+' · '+person.level)}
   <Card style={card}>{heading(person.goal)}{sub(person.days.map(d=>days[d]).join(', ')+' · '+hour(person.start_hour))}{isToday(person)&&sub('Training today')}</Card>
   {synced&&sub([person.split,person.pace,person.style].filter(v=>v&&v!=='Flexible').join(' · '))}{sub(person.bio)}{connection(person)}
   <View style={s.row}>{btn('Report',()=>visit(peer,'report'))}{btn('Block',()=>go('block'))}</View>
  </>;
  if(person&&page==='invite'){
   if(!link(peer)?.accepted)return sub('You must be partners first.');
   return <>{row(person,gymName(person.gym))}{heading('Schedule a workout')}{calendar}
    <Choices items={hours} value={hour(slot)} set={v=>start(hours.indexOf(v))}/>
    {sub(time(when.toISOString())+' · Your local time')}
    <Field label="Workout and meeting place" value={body} set={type}/>
    {recur}
   {btn(weekly?'Send 4 invitations':'Send invitation',()=>run(async()=>{
      if(!body.trim())throw Error('Please add some details.');
      if(when<=new Date())throw Error('Choose a future time.');
      await write(db.from('activity').insert(repeats(when,weekly).map(scheduled=>({recipient:peer,body:body.trim(),scheduled}))),()=>visit(peer,'chat'))
    }),true)}
   </>
  }
  if(tab==='Profile'){
    const sessions=workout.filter(e=>e.status==='accepted');
    const upcoming=sessions.filter(e=>new Date(e.scheduled!)>=today);
    const pastConfirmed=sessions.filter(e=>Date.parse(e.scheduled!)<Date.now());
    const mutual=pastConfirmed.reverse().filter(e=>checks.filter(v=>v.invite===e.id).length===2);
    const totals=dates.map(d=>upcoming.filter(e=>dayKey(new Date(e.scheduled!))===dayKey(d)).length);
    return <>
     <View style={{...s.row,gap:18}}><Avatar p={me} size={94}/><View style={{flex:1,gap:5}}>
     <Text style={[s.title,{fontSize:28,color:c.ink}]}>{me.name}</Text>{sub(me.level+' · '+me.goal)}
     <View style={s.row}><Icon name="pin" size={16}/><Text style={[s.body,{flex:1,color:c.ink}]}>{gymName(me.gym)}</Text></View></View></View>
     {me.bio?<Text style={[s.body,{color:c.ink}]}>{me.bio}</Text>:<Tap label="Add bio" onPress={editSelf}>{sub('+ Add a short bio')}</Tap>}
     <View style={s.row}><Button style={{flex:1}} onPress={editSelf}>Edit profile</Button>
     <Button style={{flex:1}} variant="secondary" onPress={()=>go('settings')}>Settings</Button></View>
     {Platform.OS==='ios'&&<Button variant="ghost" onPress={()=>run(async()=>{await Share.share({message:me.name+' on RecMate · '+me.goal+' · '+gymName(me.gym)})})}>Share profile</Button>}
     <Card style={{...card,gap:18}}><View style={s.row}>{[[partners.length,'Partners'],[me.days.length,'Days/week'],[upcoming.length,'Upcoming']].map(([n,label])=><View key={label} style={{flex:1,alignItems:'center',gap:3}}>{heading(String(n))}{sub(String(label))}</View>)}</View>
     <View style={{height:1,backgroundColor:c.line}}/>
     <Text style={[s.name,{color:c.ink}]}>Weekly availability</Text>
     <View style={{...s.row,gap:4}}>{days.map((d,i)=><View key={d} style={{flex:1,alignItems:'center',paddingVertical:12,borderRadius:12,backgroundColor:me.days.includes(i)?c.ink:c.bg}}><Text style={{color:me.days.includes(i)?c.bg:c.muted,fontSize:12}}>{d}</Text></View>)}</View>
     <View style={s.row}><Icon name="clock" size={17}/>{sub(hour(me.start_hour)+' · Local gym time')}</View></Card>
     <Card style={card}>{heading('Accountability')}
      <View style={s.row}>{[[w.streak,'Week streak'],[progress.logs.length,'Days logged'],[mutual.length,'Together']].map(([n,label])=><View key={label} style={{flex:1}}>{heading(String(n))}{sub(String(label))}</View>)}</View>
      {sub('Together counts workouts both partners checked into. Check in from Workouts within 48 hours.')}
      {mutual.length>0&&sub('Last trained with '+(profiles.find(p=>p.id===other(mutual[0]))?.name||'a partner')+' · '+time(mutual[0].scheduled!))}
     </Card>
     {heading('Next seven days')}
     <Card style={card}>{totals.some(Boolean)?<View style={s.row}>{totals.map((n,i)=><View key={i} style={{flex:1,gap:6,alignItems:'center',justifyContent:'flex-end',height:110}}>
     {n>0&&sub(String(n))}<View style={{height:4+54*n/Math.max(...totals),width:'65%',borderRadius:6,backgroundColor:n?c.ink:c.line}}/>{sub(days[dates[i].getDay()])}</View>)}</View>:sub('No confirmed sessions this week.')}
     <Button variant="ghost" onPress={()=>navigate('Workouts')}>Plan a workout</Button></Card>
    </>








  }
  if(tab==='Matches'){
    const list=profiles.filter(p=>{const l=link(p.id);return l&&(l.accepted?section==='Partners':section===(l.sender===id?'Sent':'Received'))});
    return <>{segment(['Received','Sent','Partners'],section,group)}
     {list.map(p=><View key={p.id} style={{gap:8}}>{row(p,p.goal+' · '+gymName(p.gym))}{connection(p)}</View>)}
     {!list.length&&empty('Matches',section==='Partners'?'Find your first partner':section==='Sent'?'No outgoing requests':'No new requests',section==='Received'?'Invitations from other lifters will appear here.':'Find someone who trains on your schedule.',btn('Discover partners',()=>navigate('Discover'),true))}</>
  }
  if(tab==='Messages'){
   const conversations=partners.filter(p=>matches(p.name+' '+thread(p.id).map(e=>e.body).join(' '),query))
    .sort((a,b)=>(thread(b.id)[0]?.created||'').localeCompare(thread(a.id)[0]?.created||''));
   return <><Field label="Search conversations" value={query} set={search}/>
    {conversations.map(p=>{
     const latest=thread(p.id)[0],count=inbox.filter(e=>e.sender===p.id).length;
     const stamp=latest?new Date(latest.created):null;
     return <Tap key={p.id} label={'Chat with '+p.name} onPress={()=>visit(p.id,'chat')} style={{...s.row,gap:13}}>
      <Avatar p={p} size={62}/>
      <View style={{flex:1,borderBottomWidth:0.5,borderColor:c.line,paddingVertical:14,gap:6}}>
       <View style={s.row}><Text numberOfLines={1} style={[s.name,{color:c.ink,flex:1}]}>{p.name}</Text>
       {stamp&&<Text style={[s.small,{color:c.muted}]}>{dateLabel(stamp)==='Today'?stamp.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):dateLabel(stamp)}</Text>}</View>
       <View style={s.row}><Text numberOfLines={1} style={[s.body,{flex:1,color:count?c.ink:c.muted,fontWeight:count?'600':'400'}]}>
        {drafts.current[p.id]?'Draft: '+drafts.current[p.id]:latest?(latest.sender===id?'You: ':'')+(latest.scheduled?'Workout · ':'')+latest.body:'Start a conversation'}
       </Text>{!!count&&<Text style={{fontSize:12,fontWeight:'700',color:c.bg,backgroundColor:c.ink,borderRadius:12,overflow:'hidden',paddingHorizontal:7,paddingVertical:3}}>{count}</Text>}</View>
      </View></Tap>
    })}
    {!partners.length?empty('Messages','No chats yet','Accept a partner request to start a conversation.',btn('See requests',()=>navigate('Matches'),true)):!conversations.length&&sub('No conversations found.')}
   </>
  }
  if(page==='host'&&synced)return <>
    {heading('Open workout')}{sub(gymName(me.gym))}{calendar}
    <Field label="What are you training?" value={sessionName} set={setSessionName}/>
    <Choices items={hours} value={hour(slot)} set={v=>start(hours.indexOf(v))}/>
    {sub(time(when.toISOString())+' · Your local time')}{recur}
    {sub('Signed-in members can see your name, gym and session time. Only you can see who joins.')}
    {btn(weekly?'Post 4 sessions':'Post session',()=>run(async()=>{
     if(!sessionName.trim()||sessionName.trim().length>100)throw Error('Enter a session name up to 100 characters.');
     if(when<=new Date())throw Error('Select a future time.');
     await write(db.from('open_sessions').insert(repeats(when,weekly).map(starts=>({title:sessionName.trim(),starts,gym:me.gym}))),()=>{setSessionName('');navigate('Workouts')})
    }),true)}
   </>;
  if(tab==='Workouts'){
   const onDay=workout.filter(e=>dayKey(new Date(e.scheduled!))===dayKey(chosen));
   const mine=open.filter(v=>v.host===id||joins.some(j=>j.session_id===v.id&&j.member===id));
   const groupDay=mine.filter(v=>dayKey(new Date(v.starts))===dayKey(chosen));
   const later=workout.filter(e=>new Date(e.scheduled!)>=today&&!onDay.includes(e));
   const past=workout.filter(e=>e.status==='accepted'&&new Date(e.scheduled!)<today&&!onDay.includes(e)).reverse();
   return <>{heading(chosen.toLocaleDateString(undefined,{month:'long',year:'numeric'}))}{calendar}
   {heading(day===0?'Today':day===1?'Tomorrow':names[day])}
   {onDay.map(event)}{groupDay.map(sessionCard)}{!onDay.length&&!groupDay.length&&<Card style={card}><View style={s.row}><Icon name="calendar"/>{sub('No sessions scheduled')}</View></Card>}
   {synced&&me.discoverable&&btn('Host an open workout',()=>{repeat(false);go('host')},true)}
   {heading('Invite a partner')}{partners.length?<Card style={card}>{partners.map(p=>row(p,gymName(p.gym),'invite'))}</Card>:btn('Find a training partner',()=>navigate('Discover'),true)}
   {(later.length>0||mine.length>groupDay.length)&&heading('Coming up')}{later.map(event)}{mine.filter(v=>!groupDay.includes(v)).map(sessionCard)}
   {!!past.length&&heading('Past sessions')}{past.slice(0,10).map(event)}</>



  }
  const gymResults=directory(gyms.map(g=>g.name),query);
  const ranked=profiles.filter(p=>p.id!==id&&!link(p.id)&&
    (!selectedGym||gymName(p.gym)===selectedGym)&&
    (filter!=='My gym'||!!query.trim()||p.gym===me.gym)&&
    (filter!=='Training today'||isToday(p))&&
    matches([p.name,gymName(p.gym),p.goal,p.level].join(' '),query))
    .map(p=>({p,...compatibility(me,p)})).sort((a,b)=>b.score-a.score||a.p.name.localeCompare(b.p.name));
  const currentGym=selectedGym||gymName(me.gym);
  const local=open.filter(v=>gymName(v.gym)===currentGym);
  const next=workout.find(e=>e.status==='accepted'&&new Date(e.scheduled!)>today);
  const upcomingGroup=open.find(v=>v.host===id||joins.some(j=>j.member===id&&j.session_id===v.id));
  const training=profiles.filter(p=>p.id!==id&&p.gym===me.gym&&isToday(p));
  const showGym=()=>{setHome(false);focusGym(gymName(me.gym));choose('Everyone');search('')};
  const toggle=segment(['Today','Explore'],home?'Today':'Explore',v=>{setHome(v==='Today');search('');focusGym('');choose('My gym')});
  const friends=()=>run(async()=>{const result=await inviteFriend(currentGym);if(result)say(result)});
  if(home)return <>
    {toggle}
    <View style={{...s.row,justifyContent:'space-between'}}>
     <View style={{flex:1,gap:5}}><Text style={[s.small,{color:c.muted}]}>{today.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</Text>
      <Text style={[s.title,{fontSize:30,color:c.ink}]}>Hi, {me.name.split(' ')[0]}</Text></View>
     <Tap label="Open profile" onPress={()=>navigate('Profile')}><Avatar p={me} size={52}/></Tap>
    </View>
    <Progress logged={progress.logs} targets={progress.targets} fallback={me.days.length} busy={busy} offline={!synced}
     change={n=>run(()=>updateProgress(n))} log={(d,undo)=>run(()=>updateProgress(w.target,d,undo))}/>
    {heading('Up next')}
    {requests.length>0&&btn('Review partner requests ('+requests.length+')',()=>{group('Received');navigate('Matches')})}
    {workout.some(e=>e.recipient===id&&e.status==='pending'&&Date.parse(e.scheduled!)>Date.now())&&btn('Review workout invites',()=>navigate('Workouts'))}
    {upcomingGroup&&(!next||upcomingGroup.starts<next.scheduled!)?sessionCard(upcomingGroup):next?event(next):
     <Card style={card}><View style={s.row}><Icon name="calendar"/><Text style={[s.name,{color:c.ink,flex:1}]}>Plan your next workout</Text></View>
      {sub(partners.length?'Pick a day and invite a partner.':'Connect with a lifter or train on your own and log it here.')}
      {btn(partners.length?'Schedule together':'Explore partners',()=>partners.length?navigate('Workouts'):setHome(false))}
     </Card>}
    <Tap label="Open gym community" onPress={showGym} style={{...s.row,paddingVertical:10}}><Icon name="pin"/><View style={{flex:1,gap:4}}>{heading(currentGym)}{sub(training.length+' training today · '+local.length+' open sessions')}</View><Icon name="down"/></Tap>
    {training.slice(0,3).map(p=>row(p,p.goal+' · '+hour(p.start_hour)))}
    {local.filter(v=>v.id!==upcomingGroup?.id).slice(0,2).map(sessionCard)}
    {synced&&me.discoverable&&btn('Host an open workout',()=>{repeat(false);go('host')})}
    {(!me.avatar||!me.bio)&&<Card style={card}>{heading('Finish your profile')}{sub('Help a new partner recognize you and understand how you train.')}{btn('Edit profile',editSelf)}</Card>}
    {btn('Invite a friend',friends)}
   </>;
  const top=ranked.filter(item=>item.score>=25).slice(0,4);
  const rest=ranked.filter(item=>!top.includes(item));
  return <>
    {toggle}
    <Field label="Search partners, gyms or goals" value={query} set={v=>{search(v);focusGym('');if(v.trim()&&filter==='My gym')choose('Everyone')}}/>
    <Choices items={['My gym','Training today','Everyone','Gyms']} value={filter} set={v=>{choose(v);focusGym('');search('')}}/>
    {(filter==='Gyms'||!!query.trim())&&<>
     {heading('Gyms')}<GymSearch select={name=>{focusGym(name);search('');choose('Everyone')}}/>
     {gymResults.slice(0,12).map(name=>{
       const count=profiles.filter(p=>p.id!==id&&gymName(p.gym)===name).length;
       return <Tap key={name} label={name} onPress={()=>{focusGym(name);search('');choose('Everyone')}} style={{...s.row,backgroundColor:c.fill,borderRadius:16,padding:14}}>
        <Icon name="pin"/><View style={{flex:1}}><Text style={[s.body,{fontWeight:'600',color:c.ink}]}>{name}</Text>{sub(count+' other '+(count===1?'member':'members'))}</View>
        <Icon name="down" size={16}/>
       </Tap>})}
     {!gymResults.length&&sub('No matching gym. Add yours in Edit profile.')}
    </>}
    {!!selectedGym&&<>{local.map(sessionCard)}<Card style={card}>{heading(selectedGym)}{!ranked.length&&sub('No new partners at this gym yet.')}
     {selectedGym!==gymName(me.gym)&&btn('Use as home gym',()=>{edit(me);place(selectedGym);go('edit')})}
     {btn('Invite a friend',friends)}{btn('Clear gym',()=>focusGym(''))}</Card></>}
    {filter!=='Gyms'&&<>
    {!query.trim()&&!selectedGym&&
    <Card style={card}><Text style={[s.name,{color:c.ink}]}>{gymName(me.gym)}</Text>
     {sub(isToday(me)?'Visible as training today · '+hour(me.start_hour):'Planning to train today at '+hour(me.start_hour)+'?')}
     {btn(isToday(me)?'Remove today’s availability':'I’m training today',()=>run(()=>write(db.from('profiles').update({today:isToday(me)?null:new Date().toISOString()}).eq('id',id))),!isToday(me))}
    </Card>}
    {!!top.length&&<>{heading(filter==='Training today'?'Training today':'For you')}<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12}}>{top.map(({p,reasons})=>
      <Card key={p.id} style={[card,{width:184,padding:12}]}>
        <Tap label={p.name} onPress={()=>visit(p.id)} style={{alignItems:'center',gap:7,flex:1}}>
         <Avatar p={p} size={104}/><Text numberOfLines={1} style={[s.name,{color:c.ink}]}>{p.name}</Text>
         <Text style={[s.small,{textAlign:'center',color:c.muted}]}>{reasons.slice(0,2).join(' · ')}</Text>
         {sub((isToday(p)?'Today · ':'')+hour(p.start_hour))}
        </Tap>{connection(p)}
      </Card>)}</ScrollView></>}
    {!!rest.length&&heading(filter==='My gym'?'At your gym':'More partners')}
    {rest.map(({p})=>row(p,gymName(p.gym)+' · '+p.goal+' · '+hour(p.start_hour)))}
    {!ranked.length&&!selectedGym&&empty('Discover',query?'No matching partners':'No new partners here',filter==='My gym'?'Try another gym or check your existing connections.':'Try a different search or explore the gym directory.',btn(filter==='My gym'?'See all partners':'Browse gyms',()=>{choose(filter==='My gym'?'Everyone':'Gyms');focusGym('');search('')},true))}
    </>}
  </>
 }
 if(page==='chat'&&person&&link(peer)?.accepted)return <Conversation key={peer} peer={peer} rows={thread(peer)}
   name={person.name} gym={gymName(person.gym)} avatar={<Avatar p={person} size={42}/>}
   notice={note} initialDraft={drafts.current[peer]||''} remember={v=>{drafts.current[peer]=v}}
   profile={()=>visit(peer)} back={()=>navigate(tab)} invite={()=>visit(peer,'invite')}
   posted={e=>activity(prev=>prev.some(item=>item.id===e.id)?prev:[e,...prev])}
   renderInvite={e=><View style={{marginVertical:8,alignItems:e.sender===id?'flex-end':'flex-start'}}>
    <Card style={{...card,maxWidth:'96%',borderWidth:1,borderColor:c.line}}>
     <View style={s.row}><Icon name="calendar" size={19}/>{sub(e.sender===id?'You invited '+person.name:'Workout invitation')}</View>
     {heading(time(e.scheduled!))}<Text style={[s.body,{color:c.ink}]}>{e.body}</Text>
     {e.sender!==id&&e.status==='pending'&&Date.parse(e.scheduled!)>Date.now()?<View style={[s.row,{flexWrap:'wrap'}]}>
      {['accepted','declined'].map(status=><View key={status}>{btn(status==='accepted'?'Accept':'Decline',()=>run(()=>write(db.from('activity').update({status}).eq('id',e.id))),status==='accepted')}</View>)}
     </View>:sub(e.status==='pending'?(Date.parse(e.scheduled!)<=Date.now()?'Expired':'Awaiting reply'):e.status==='accepted'?'Accepted':'Declined')}
    </Card>
   </View>}/>;
 const onboarding=loaded&&!me;
 const title=page?({person:'Partner',chat:'Chat',invite:'Invite',settings:'Settings',delete:'Account',metrics:'Diagnostics',host:'Schedule',alerts:'Notifications',edit:'Profile',block:'Safety',report:'Safety'} as Record<string,string>)[page]:me?tab==='Discover'&&home?'RecMate':tab:'RecMate';
 return <SafeAreaView style={{flex:1,backgroundColor:c.bg}}>
  <StatusBar barStyle={c.bg==='#ffffff'?'dark-content':'light-content'}/>
  <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
   <View style={[s.row,{width:'100%',maxWidth:640,alignSelf:'center',paddingHorizontal:18,paddingVertical:10}]}>
    {onboarding&&stage>0&&<Tap label="Previous step" onPress={()=>{say('');advance(stage-1)}} style={s.circle}><Icon name="back"/></Tap>}
    {!!page&&<Tap label="Back" onPress={()=>fromChat.current?visit(peer,'chat'):navigate(tab)} style={{...s.circle,backgroundColor:c.fill}}><Icon name="close"/></Tap>}
    <Text numberOfLines={1} adjustsFontSizeToFit style={[s.title,{flex:1,fontSize:29,color:c.ink}]}>{title}</Text>
    {me&&!page&&<Tap label="Notifications" onPress={()=>go('alerts')} style={{...s.circle,backgroundColor:c.fill}}>
     <Icon name="bell"/>{!!(requests.length+inbox.length)&&<View style={{position:'absolute',top:4,right:5,width:9,height:9,borderRadius:5,backgroundColor:c.ink}}/>}</Tap>}
    {!page&&tab==='Discover'&&<ThemeToggle/>}
   </View>

   {!!note&&<Tap label="Dismiss notice" onPress={()=>say('')} style={{padding:14,backgroundColor:c.fill}}>{sub(note)}</Tap>}
   <Animated.View key={tab+page+(onboarding?stage:'')} entering={FadeIn.duration(190)} style={{flex:1}}>
   <ScrollView keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={busy} onRefresh={()=>run(refresh)}/>}
     contentContainerStyle={{padding:18,paddingBottom:onboarding?24:120,gap:16,width:'100%',maxWidth:640,alignSelf:'center'}}>
    {content()}
   </ScrollView></Animated.View>
  {onboarding&&<View style={{alignSelf:'center',width:'100%',maxWidth:640,paddingHorizontal:20,paddingVertical:12,borderTopWidth:0.5,borderColor:c.line}}>
   <Button size="lg" isDisabled={busy} onPress={stage===6?save:validate}>{busy?'Please wait…':stage===6?'Finish setup':stage===1&&!draft.avatar?'Skip for now':'Continue'}</Button>
   {stage===0&&btn('Sign out',signout)}
  </View>}
  </KeyboardAvoidingView>
  {!!me&&!page&&<Dock tab={tab} select={navigate}/>}
 </SafeAreaView>
}
