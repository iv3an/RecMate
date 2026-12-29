import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {Card} from 'heroui-native/card';
import {Button} from 'heroui-native/button';
import Svg,{Circle} from 'react-native-svg';
import {Tap,Icon,s,usePalette} from './ui';
import {key,week} from './lib/week';

export function Progress({logged,targets,fallback,change,log,busy,offline}:{
 logged:string[];targets:Record<string,number>;fallback:number;change:(n:number)=>void;
 log:(d:string,undo:boolean)=>void;busy:boolean;offline:boolean;
}){
 const c=usePalette(),today=new Date(),date=key(today);
 const w=week(today,logged,targets,fallback);
 const [editing,edit]=useState(false),[selection,pick]=useState('');
 const selected=w.dates.some(d=>key(d)===selection)?selection:date;
 const recorded=w.done.has(selected);
 const ratio=Math.min(w.completed/w.target,1);
 return <Card style={{padding:20,backgroundColor:c.fill,borderRadius:26,gap:18}}>
  <View style={[s.row,{justifyContent:'space-between'}]}>
   <Text style={[s.name,{color:c.ink}]}>Weekly goal</Text>
   <Tap label="Change weekly goal" onPress={()=>{if(!busy)edit(!editing)}} style={{paddingVertical:6,paddingHorizontal:12,backgroundColor:c.bg,borderRadius:16}}>
    <Text style={[s.small,{color:c.ink}]}>{editing?'Close':'Edit goal'}</Text>
   </Tap>
  </View>
  {editing&&<View style={{gap:8}}>
   <Text style={[s.body,{color:c.muted}]}>How many days do you want to train this week?</Text>
   <View style={[s.row,{gap:4}]}>{[1,2,3,4,5,6,7].map(n=><Tap key={n} label={n+' training days'} selected={w.target===n} onPress={()=>{change(n);edit(false)}} style={{flex:1,alignItems:'center',paddingVertical:13,borderRadius:12,backgroundColor:w.target===n?c.ink:c.bg}}>
    <Text style={{fontWeight:'600',color:w.target===n?c.bg:c.ink}}>{n}</Text></Tap>)}</View>
  </View>}
  <View style={[s.row,{gap:20}]}>
   <View accessible accessibilityLabel={w.completed+' of '+w.target+' training days'} style={{width:112,height:112,justifyContent:'center',alignItems:'center'}}>
    <Svg width={112} height={112} style={{position:'absolute'}}><Circle cx={56} cy={56} r={49} stroke={c.line} strokeWidth={10} fill="none"/>
     {!!ratio&&<Circle cx={56} cy={56} r={49} stroke={c.ink} strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray={[308*ratio,308]} transform="rotate(-90 56 56)"/>}
    </Svg>
    <Text style={[s.title,{fontSize:29,color:c.ink}]}>{w.completed}/{w.target}</Text>
    <Text style={[s.small,{color:c.muted}]}>days</Text>
   </View>
   <View style={{flex:1,gap:6}}>
    <Text style={[s.head,{color:c.ink}]}>{ratio===1?'Goal reached':w.completed?(w.target-w.completed)+' to go':'Start your week'}</Text>
    <Text style={[s.body,{color:c.muted}]}>{w.streak?w.streak+' week'+(w.streak===1?'':'s')+' in a row':'Solo and partner workouts both count.'}</Text>
   </View>
  </View>
  <View style={[s.row,{gap:3}]}>{w.dates.map(d=>{
   const v=key(d),done=w.done.has(v),active=selected===v;
   return <Tap key={v} label={d.toDateString()+(done?' logged':'')} selected={active} onPress={()=>pick(v)} style={{flex:1,alignItems:'center',gap:6,paddingVertical:6,borderRadius:13,backgroundColor:active?c.bg:'transparent'}}>
    <Text style={{fontSize:11,color:active?c.ink:c.muted}}>{d.toLocaleDateString('en-US',{weekday:'short'})}</Text>
    <View style={{backgroundColor:done?c.ink:'transparent',width:25,height:25,borderRadius:13,justifyContent:'center',alignItems:'center'}}>
    {done?<Icon name="check" color={c.bg} size={16}/>:<Text style={{color:v>date?c.muted:c.ink,fontWeight:'600'}}>{d.getDate()}</Text>}</View>
   </Tap>
  })}</View>
  {selected>date?<Text style={[s.body,{color:c.muted}]}>Come back after training to log this day.</Text>:
   <Button isDisabled={busy} variant={recorded?'outline':'primary'} onPress={()=>log(selected,recorded)}>{(recorded?'Undo check-in':'Log workout')+' · '+(selected===date?'Today':selected.slice(5))}</Button>}
  {offline&&<Text style={[s.small,{color:c.muted}]}>Showing saved progress</Text>}
 </Card>
}
