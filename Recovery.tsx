import React from 'react';
import {Text,View,Pressable} from 'react-native';

type Counters=Record<string,number>;
export function diagnostics():Counters{
 try{return JSON.parse(localStorage.getItem('recmate-metrics')||'{}')}catch{return {}}
}
export function countEvent(name:string){
 try{
  const stats=diagnostics();stats[name]=(stats[name]||0)+1;
  localStorage.setItem('recmate-metrics',JSON.stringify(stats));
 }catch{}
}
// Device-only counts. No account identifiers, message bodies or stack traces.
export class Recovery extends React.Component<React.PropsWithChildren,{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){countEvent('Render errors')}
 render(){
  if(!this.state.failed)return this.props.children;
  return <View style={{flex:1,backgroundColor:'#111',justifyContent:'center',alignItems:'center',gap:18}}>
   <Text style={{color:'white',fontSize:20}}>RecMate couldn't load this screen.</Text>
   <Pressable accessibilityRole="button" onPress={()=>this.setState({failed:false})} style={{backgroundColor:'white',borderRadius:22,padding:14}}><Text>Try again</Text></Pressable>
  </View>
 }
}
