import React,{useEffect,useRef,useState} from 'react';
import {KeyboardAvoidingView,Platform,ScrollView,Text,TextInput,View,Pressable,ActivityIndicator,StatusBar} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Icon,Tap,s,usePalette} from './ui';
import {supabase} from './lib/supabase';
import {tick} from './Social';
import type {EventRow} from './Live';

const clock=(date:Date)=>date.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
export function dateLabel(date:Date){
 const today=new Date(),yesterday=new Date();
 yesterday.setDate(today.getDate()-1);
 if(today.toDateString()===date.toDateString())return 'Today';
 if(yesterday.toDateString()===date.toDateString())return 'Yesterday';
 return date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:today.getFullYear()===date.getFullYear()?undefined:'numeric'});
}
export function Conversation({name,gym,avatar,peer,rows,back,profile,invite,renderInvite,posted,notice,initialDraft,remember}:{
 name:string;gym:string;avatar:React.ReactNode;peer:string;rows:EventRow[];back:()=>void;profile:()=>void;invite:()=>void;
 renderInvite:(e:EventRow)=>React.ReactNode;posted:(e:EventRow)=>void;notice:string;initialDraft:string;remember:(value:string)=>void;
}){
 const c=usePalette(),scroll=useRef<React.ComponentRef<typeof ScrollView>>(null),follow=useRef(true),sending=useRef(false);
 const [text,set]=useState(initialDraft),[error,alert]=useState(''),[busy,wait]=useState(false),[below,show]=useState(false);
 const history=[...rows].reverse();
 const end=(animated=false)=>scroll.current?.scrollToEnd({animated});
 useEffect(()=>{if(!follow.current)show(true)},[rows[0]?.id]);
 function update(value:string){set(value);remember(value);alert('')}
 async function send(){
  if(sending.current||!text.trim())return;
  sending.current=true;wait(true);alert('');
  try{
   const result=await supabase.from('activity').insert({recipient:peer,body:text.trim()}).select().single();
   if(result.error)throw result.error;
   follow.current=true;show(false);update('');posted(result.data);tick();
  }catch{alert('Couldn’t send. Check your connection and try again.')}
  finally{sending.current=false;wait(false)}
 }
 return <SafeAreaView style={{flex:1,backgroundColor:c.bg}}>
 <StatusBar barStyle={c.bg==='#ffffff'?'dark-content':'light-content'}/>
 <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1,width:'100%',maxWidth:680,alignSelf:'center'}}>
  <View style={[s.row,{borderBottomWidth:0.5,borderColor:c.line,paddingHorizontal:10,paddingVertical:9,gap:4}]}>
   <Tap label="Back" onPress={back} style={s.circle}><Icon name="back" size={26}/></Tap>
   <Tap label={'View '+name} onPress={profile} style={{...s.row,flex:1}}>
    {avatar}<View style={{flex:1,gap:2}}><Text numberOfLines={1} style={[s.name,{color:c.ink}]}>{name}</Text>
    <Text numberOfLines={1} style={[s.small,{color:c.muted}]}>{gym}</Text></View>
   </Tap>
   <Tap label="Invite to workout" onPress={invite} style={{...s.circle,backgroundColor:c.fill}}><Icon name="calendar"/></Tap>
  </View>
  <ScrollView ref={scroll} style={{flex:1}} contentContainerStyle={{padding:16,flexGrow:1,justifyContent:history.length?'flex-end':'center'}}
    keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" scrollEventThrottle={32}
    onScroll={({nativeEvent:e})=>{follow.current=e.contentSize.height-e.contentOffset.y-e.layoutMeasurement.height<70;if(follow.current)show(false)}}
    onLayout={()=>{if(follow.current)end()}} onContentSizeChange={()=>{if(follow.current)end()}}>
   {!history.length&&<View style={{alignItems:'center',gap:12}}>
    {avatar}<Text style={[s.head,{color:c.ink}]}>{name}</Text>
    <Text style={[s.body,{color:c.muted}]}>Break the ice with a training question.</Text>
    {['What are you training this week?','Want to lift together?'].map(q=><Tap key={q} label={q} onPress={()=>update(q)} style={{borderRadius:22,padding:12,backgroundColor:c.fill}}><Text style={{color:c.ink}}>{q}</Text></Tap>)}
   </View>}
   {history.map((e,i)=>{
    const mine=e.sender!==peer, date=new Date(e.created);
    const together=(other?:EventRow)=>!!other&&!other.scheduled&&!e.scheduled&&other.sender===e.sender&&new Date(other.created).toDateString()===date.toDateString()&&Math.abs(Date.parse(other.created)-date.getTime())<300000;
    const start=!together(history[i-1]),last=!together(history[i+1]);
    return <View key={e.id}>
     {(!i||new Date(history[i-1].created).toDateString()!==date.toDateString())&&<Text style={{color:c.muted,fontSize:12,textAlign:'center',marginVertical:16,fontWeight:'600'}}>{dateLabel(date)}</Text>}
     {e.scheduled?renderInvite(e):<View style={{alignItems:mine?'flex-end':'flex-start',marginTop:start?8:3}}>
      <View style={{backgroundColor:mine?c.ink:c.fill,borderRadius:21,borderBottomRightRadius:mine&&last?6:21,borderBottomLeftRadius:!mine&&last?6:21,maxWidth:'81%',paddingHorizontal:15,paddingVertical:9}}>
       <Text selectable style={{fontSize:16,lineHeight:22,color:mine?c.bg:c.ink}}>{e.body}</Text>
      </View>
      {last&&<Text style={{fontSize:11,color:c.muted,marginTop:4,marginHorizontal:5}}>{clock(date)}</Text>}
     </View>}
    </View>
   })}
  </ScrollView>
  {below&&<Tap label="New messages" onPress={()=>{follow.current=true;show(false);end(true)}} style={{alignSelf:'center',padding:10}}><Text style={{color:c.ink}}>New messages ↓</Text></Tap>}
  {!!(error||notice)&&<Text accessibilityRole="alert" style={{color:c.muted,textAlign:'center'}}>{error||notice}</Text>}
  <View style={[s.row,{paddingHorizontal:14,paddingVertical:10,alignItems:'flex-end'}]}>
   <View style={{flex:1,backgroundColor:c.fill,borderRadius:24,borderColor:c.line,borderWidth:0.5,paddingHorizontal:16}}>
    <TextInput accessibilityLabel="Message" placeholder="Message" placeholderTextColor={c.muted} value={text}
     maxLength={1200} editable={!busy} multiline onChangeText={update} onKeyPress={e=>{
      if(Platform.OS==='web'&&e.nativeEvent.key==='Enter'&&!(e.nativeEvent as any).shiftKey&&!(e.nativeEvent as any).isComposing){e.preventDefault();void send()}
     }} style={{fontSize:16,lineHeight:21,minHeight:44,maxHeight:126,paddingVertical:11,color:c.ink}}/>
   </View>
   <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!text.trim()||busy} onPress={send}
    style={({pressed})=>({...s.circle,width:44,height:44,borderRadius:22,opacity:pressed?0.7:1,backgroundColor:text.trim()?c.ink:c.fill})}>
    {busy?<ActivityIndicator color={c.bg}/>:<Icon name="send" color={text.trim()?c.bg:c.muted} size={24}/>}
   </Pressable>
  </View>
 </KeyboardAvoidingView></SafeAreaView>
}
