// React Native adaptation of Pedro's 21st.dev Liquid Glass Theme Toggle.
import {useRef} from 'react';
import {View,PanResponder,Platform,Pressable} from 'react-native';
import {Uniwind,useUniwind} from 'uniwind';
import Animated,{useSharedValue,useAnimatedStyle,withSpring} from 'react-native-reanimated';
import Svg,{Path} from 'react-native-svg';
import {usePalette} from './ui';
import {tick} from './Social';
import 'expo-sqlite/localStorage/install';

export function changeTheme(mode:'system'|'light'|'dark'){
  Uniwind.setTheme(mode);
  try {localStorage.setItem('appearance',mode)} catch {}
}
try {
  const mode=localStorage.getItem('appearance');
  if(mode==='light'||mode==='dark') Uniwind.setTheme(mode);
} catch {}

export function ThemeToggle(){
  const c=usePalette(), dark=useUniwind().theme==='dark';
  const drag=useSharedValue(-1);
  const current=useRef(dark);
  current.current=dark;
  function choose(next:boolean){tick();changeTheme(next?'dark':'light');drag.value=-1}
  const responder=useRef(PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onPanResponderMove:(_,g)=>{drag.value=Math.max(0,Math.min(36,(current.current?36:0)+g.dx))},
    onPanResponderRelease:(_,g)=>choose(Math.abs(g.dx)<4?!current.current:g.dx>0),
    onPanResponderTerminate:()=>{drag.value=-1}
  })).current;
  const motion=useAnimatedStyle(()=>({transform:[{translateX:drag.value<0?withSpring(dark?36:0,{damping:19,stiffness:230}):drag.value}]}));
  const webDrag = useRef<number|null>(null);
  const web = Platform.OS==='web';
  const track=<View {...(web?{}:responder.panHandlers)} accessible={!web} accessibilityRole={web?undefined:'switch'} accessibilityLabel={web?undefined:'Dark mode'}
    accessibilityState={web?undefined:{checked:dark}} onAccessibilityTap={web?undefined:()=>choose(!dark)}
    style={{height:44,width:80,borderRadius:24,backgroundColor:c.fill,borderWidth:1,borderColor:c.line,flexDirection:'row',alignItems:'center',justifyContent:'space-evenly'}}>
    <Animated.View pointerEvents="none" style={[{position:'absolute',left:3,width:36,height:36,borderRadius:19,backgroundColor:c.bg,borderColor:c.line,borderWidth:1,shadowOpacity:0.12,shadowRadius:4,shadowOffset:{width:0,height:2}},motion]}/>
    {['M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5M18.5 18.5L20 20M4 20l1.5-1.5M18.5 5.5L20 4','M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11Z'].map((d,i)=>
    <View key={d} pointerEvents="none" style={{width:30,alignItems:'center'}}><Svg width={19} height={19} viewBox="0 0 24 24"><Path d={d} fill="none" stroke={dark===!!i?c.ink:c.muted} strokeWidth={2} strokeLinecap="round"/></Svg></View>)}
  </View>;
  if(!web)return track;
  return <button type="button" role="switch" aria-label="Dark mode" aria-checked={dark}
    style={{padding:0,border:0,background:'transparent',cursor:'pointer',touchAction:'none'}}
    onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);webDrag.current=e.clientX}}
    onPointerMove={e=>{if(webDrag.current!==null)drag.value=Math.max(0,Math.min(36,(dark?36:0)+e.clientX-webDrag.current))}}
    onPointerCancel={()=>{webDrag.current=null;drag.value=-1}}
    onClick={e=>{
      const dx=webDrag.current===null?0:e.clientX-webDrag.current;
      webDrag.current=null;
      choose(Math.abs(dx)<4?!dark:dx>0)
    }}>{track}</button>
}
