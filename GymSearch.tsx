import React,{useEffect,useRef,useState} from 'react';
import {View,Text,Linking,Platform,TextInput} from 'react-native';
import {requireOptionalNativeModule} from 'expo';
import {Button} from 'heroui-native/button';
import {Tap,Icon,s,usePalette} from './ui';
import {gymHits,nearbyQuery,type GymHit,type Point} from './lib/nearby';

async function locate():Promise<Point>{
 if(Platform.OS==='web')return new Promise((resolve,reject)=>{
  if(!navigator.geolocation)return reject(Error('Location unavailable. Enter your city instead.'));
  navigator.geolocation.getCurrentPosition(p=>resolve(p.coords),()=>reject(Error('Location unavailable. Enter your city instead.')),{timeout:10000,maximumAge:300000});
 });
 const location=requireOptionalNativeModule<{
   requestForegroundPermissionsAsync:()=>Promise<{granted:boolean}>;
   getCurrentPositionAsync:(options:{accuracy:number})=>Promise<{coords:Point}>;
 }>('ExpoLocation');
 if(!location||!(await location.requestForegroundPermissionsAsync()).granted)throw Error('Location unavailable. Enter your city instead.');
 return (await location.getCurrentPositionAsync({accuracy:3})).coords;
}
export function GymSearch({select}:{select:(name:string)=>void}){
 const c=usePalette();
 const [city,setCity]=useState(''),[results,setResults]=useState<GymHit[]>([]);
 const [notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[area,setArea]=useState('');
 const pending=useRef<AbortController|null>(null);
 useEffect(()=>()=>pending.current?.abort(),[]);
 async function find(byCity:boolean){
  if(pending.current)return;
  const ctl=new AbortController();pending.current=ctl;
  const timer=setTimeout(()=>ctl.abort(),30000);
  setBusy(true);setResults([]);setNotice('');setArea('');
  try{
   let origin:Point, label='you';
   if(byCity){
    const response=await fetch('https://photon.komoot.io/api/?limit=1&q='+encodeURIComponent(city.trim()),{signal:ctl.signal});
    if(!response.ok)throw Error();
    const first=(await response.json()).features?.[0];
    if(!first){setNotice('Try a city and state, like Tampa, FL.');return}
    const [longitude,latitude]=first.geometry.coordinates;
    origin={latitude,longitude};label=[first.properties.name,first.properties.state,first.properties.country].filter(Boolean).join(', ');
   }else origin=await locate();
   const response=await fetch('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(nearbyQuery(origin)),{signal:ctl.signal});
   if(!response.ok)throw Error();
   const data=await response.json();
   if(data.remark||!Array.isArray(data.elements))throw Error();
   const list=gymHits(data.elements,origin);
   setResults(list);setArea(label);
   if(!list.length)setNotice('No mapped gyms nearby. Try a different city or enter your gym manually.');
  }catch(e){setNotice(e instanceof Error&&e.message.startsWith('Location unavailable')?e.message:'Search unavailable. Try again later or enter your gym manually.')}
  finally{clearTimeout(timer);pending.current=null;setBusy(false)}
 }
 return <View style={{gap:12,padding:14,borderRadius:18,backgroundColor:c.fill}}>
  <View style={s.row}><Icon name="pin"/><Text style={[s.name,{color:c.ink}]}>Find gyms nearby</Text></View>
  <View style={s.row}><TextInput accessibilityLabel="City or ZIP code" placeholder="City or ZIP code" placeholderTextColor={c.muted} value={city} editable={!busy} onChangeText={v=>{setCity(v);setResults([]);setNotice('');setArea('')}} style={{flex:1,minWidth:0,padding:12,fontSize:16,color:c.ink,backgroundColor:c.bg,borderRadius:12}}/>
  <Button isDisabled={busy} onPress={()=>find(!!city.trim())}>{busy?'Searching…':city.trim()?'Search':'Locate me'}</Button></View>
  <Text style={[s.small,{color:c.muted}]}>Search by city or share an approximate location with OpenStreetMap search services.</Text>
  {!!notice&&<Text accessibilityRole="alert" style={[s.body,{color:c.ink}]}>{notice}</Text>}
  {!!area&&<Text style={[s.small,{color:c.muted}]}>Distance from {area}</Text>}
  {results.slice(0,20).map(h=><View key={h.url} style={{...s.row,borderTopWidth:1,borderColor:c.line,paddingTop:10}}>
   <Tap label={'Select '+h.name} onPress={()=>{select(h.name);setResults([]);setArea('')}} style={{flex:1,gap:4,minHeight:44}}>
    <Text style={[s.body,{color:c.ink,fontWeight:'600'}]}>{h.name}</Text><Text style={[s.small,{color:c.muted}]}>~{h.distance.toFixed(1)} mi · Select gym</Text>
   </Tap><Tap label="Open map" onPress={()=>void Linking.openURL(h.url).catch(()=>setNotice('Could not open map.'))} style={{padding:10}}><Icon name="pin"/></Tap>
  </View>)}
  <Text accessibilityRole="link" onPress={()=>void Linking.openURL('https://www.openstreetmap.org/copyright').catch(()=>{})} style={[s.small,{color:c.muted,textDecorationLine:'underline'}]}>{"\u00a9"} OpenStreetMap contributors</Text>
 </View>
}