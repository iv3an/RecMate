import { Pressable, Text, View, StyleSheet, Image, type ViewStyle } from 'react-native';
import { useUniwind } from 'uniwind';
import Svg, { Path } from 'react-native-svg';
import type { ReactNode } from 'react';

const light = {bg:'#ffffff', ink:'#101011', muted:'#606065', fill:'#f3f3f5', line:'#e6e6ea'};
const dark = {bg:'#080809', ink:'#fafafa', muted:'#b0b0b7', fill:'#202023', line:'#303034'};
export function usePalette() {
  return useUniwind().theme === 'dark' ? dark : light;
}

const paths = {
  back:'M15 5l-7 7 7 7', send:'M12 20V4m-7 7 7-7 7 7',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2M8 3v4m8-4v4M3 10h18M12 13v5m-2.5-2.5h5',
  bell:'M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21q2 2 4 0',
  Discover:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M16.5 7.5l-3 6-6 3 3-6z',
  Matches:'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 4a3.5 3.5 0 0 1 0 7 M17 14q5 1 5 6v1',
  Workouts:'M2 10v4m3-7v10m3-12v14m0-7h8m0-7v14m3-12v10m3-7v4',
  Messages:'M21.5 11.5c0 5-4.1 8.8-9.5 8.8a11 11 0 0 1-4.3-.9L2.5 21 4 16.3a8.4 8.4 0 0 1-1.5-4.8c0-5 4.2-9 9.5-9s9.5 4 9.5 9Z M8 10h8m-8 4h5',
  Profile:'M16.3 7.3a4.3 4.3 0 1 1-8.6 0 4.3 4.3 0 0 1 8.6 0 M4 21a8 6.5 0 0 1 16 0Z',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  down:'M6 9l6 6 6-6', close:'M6 6l12 12M6 18 18 6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6',
  filter:'M3 7h9m6 0h3M3 17h3m6 0h9M18 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  saved:'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5z',
  clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
  check:'M4 12l5 5L20 6', plus:'M12 5v14M5 12h14',
};
const filled:Partial<Record<keyof typeof paths,string>> = {
  Discover:paths.Discover,
  Profile:paths.Profile,
  Messages:paths.Messages.split(' M')[0]+' M7 9h10v2H7z M7 13h7v2H7z',
  Matches:'M13 7a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M1 21v-1a7.5 6 0 0 1 15 0v1z M15 4a4 4 0 1 1 0 7q2-3 0-7M16 14q7 0 7 7h-5q0-5-2-7',
  Workouts:'M1 9h2v6H1z M4 5h4v14H4z M8 10.5h8v3H8z M16 5h4v14h-4z M21 9h2v6h-2z',
};
export type IconName = keyof typeof paths;
export function Icon({name, size=22, color, active=false}:{
  name:IconName; size?:number; color?:string; active?:boolean;
}) {
  const c = usePalette();
  return <Svg width={size} height={size} viewBox="0 0 24 24">
    {active && filled[name] ? <Path d={filled[name]} fill={color??c.ink} fillRule="evenodd"/> : <Path d={paths[name]} stroke={color ?? c.ink} strokeWidth={active ? 2.35 : 1.8}
      fill={active && name==='saved' ? c.ink : 'none'} strokeLinecap="round" strokeLinejoin="round"/>}
  </Svg>;
}

export function Tap({label, children, onPress, style, selected, tab}:{
  label:string; children:ReactNode; onPress:()=>void; style?:ViewStyle; selected?:boolean; tab?:boolean;
}) {
  return <Pressable accessibilityLabel={label} accessibilityRole={tab?'tab':'button'}
    accessibilityState={{selected}} hitSlop={3} onPress={onPress}
    style={({pressed})=>[style, pressed && {opacity:0.55, transform:[{scale:0.98}]}]}>
    {children}
  </Pressable>;
}

export function Chip({label,selected,onPress}:{label:string; selected:boolean; onPress:()=>void}) {
  const c = usePalette();
  return <Tap label={label} selected={selected} onPress={onPress}
    style={{backgroundColor:selected?c.ink:c.fill, borderRadius:22, paddingHorizontal:16, minHeight:38, justifyContent:'center'}}>
    <Text style={{fontSize:14,fontWeight:'600',color:selected?c.bg:c.ink}}>{label}</Text>
  </Tap>;
}

export function Portrait({id,size=72,round=false}:{id:number; round?:boolean; size?:number}) {
  return <View style={{width:size,height:size,overflow:'hidden',borderRadius:round?size/2:size*0.27,backgroundColor:'#ddd'}}>
    <Image accessible={false} source={require('./assets/people.png')} resizeMode="stretch"
      style={{width:size*3,height:size*3,left:-(id%3)*size,top:-Math.floor(id/3)*size}}/>
  </View>;
}

export const s = StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',gap:10},
  wrap:{flexDirection:'row',flexWrap:'wrap',gap:8},
  circle:{width:42,height:42,borderRadius:21,alignItems:'center',justifyContent:'center'},
  title:{fontSize:36,letterSpacing:-1.4,fontWeight:'700'},
  head:{fontSize:21,letterSpacing:-0.6,fontWeight:'700'},
  name:{fontSize:18,letterSpacing:-0.4,fontWeight:'600'},
  body:{fontSize:15,lineHeight:21},
  small:{fontSize:13,fontWeight:'500'},
});

