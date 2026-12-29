import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Card } from 'heroui-native/card';
import { Button } from 'heroui-native/button';
import { PressableFeedback } from 'heroui-native/pressable-feedback';
import { Tabs } from 'heroui-native/tabs';
import { requireOptionalNativeModule } from 'expo';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { days, type Partner } from './lib/partners';
import { Icon, Portrait, s, usePalette } from './ui';

const haptics = requireOptionalNativeModule<{selectionAsync?:()=>Promise<void>}>('ExpoHaptics');
export function tick() {
  haptics?.selectionAsync?.().catch(()=>{});
}

const tabs = ['Discover','Matches','Workouts','Messages','Profile'] as const;
export type Tab = typeof tabs[number];

export function Dock({tab,select}:{tab:Tab;select:(name:Tab)=>void}) {
  const c = usePalette();
  const bottom = useSafeAreaInsets().bottom;
  const compact = useWindowDimensions().width < 375;
  return <View style={{position:'absolute',bottom:Math.max(10,bottom-12),width:compact?'96%':'93%',
    maxWidth:480,alignSelf:'center',shadowColor:'#000',shadowOpacity:0.16,shadowRadius:16,shadowOffset:{width:0,height:5}}}>
    <Tabs value={tab} onValueChange={value=>{if(value!==tab){tick();select(value as Tab);}}}>
      <Tabs.List style={{alignSelf:'stretch',gap:0,padding:4,backgroundColor:c.fill,borderColor:c.line,borderWidth:1,borderRadius:36}}>
        <Tabs.Indicator style={{backgroundColor:c.bg,borderRadius:30}}/>
        {tabs.map(name=>{
          const active = name===tab;
          const color = active ? c.ink : c.muted;
          return <Tabs.Trigger key={name} value={name} accessibilityLabel={name}
            style={{flex:1,flexDirection:'column',gap:3,paddingHorizontal:0,height:54}}>
            <Icon name={name} size={23} active={active} color={color}/>
            <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.1}
              style={{fontSize:compact?10:11,color,fontWeight:active?'700':'500'}}>{name}</Text>
          </Tabs.Trigger>;
        })}
      </Tabs.List>
    </Tabs>
  </View>;
}

const me = {gym:'Central Fitness', goals:['Strength','Muscle gain'],level:'Intermediate',
  days:[1,3,5,6],time:'Evening',start:'6:00 PM'};
function match(p:Partner) {
  const overlap = p.weekdays.filter(day=>me.days.includes(day));
  const sameTime = p.time===me.time && overlap.length>0;
  const sameGym = p.gym===me.gym;
  const goal = me.goals.includes(p.goal);
  const reasons = [sameGym && 'Same gym', sameTime && overlap.map(i=>days[i]).join(', ')+' evenings',
    goal && 'Shared goal',p.level===me.level && 'Same level'].filter(Boolean);
  return {score: Number(sameGym)*3 + Number(sameTime)*(2+overlap.length) + Number(goal)*2 + Number(p.level===me.level),
    reason: reasons.slice(0,2).join(' · ')};
}

export function recommendations(people:Partner[]){
 return people.map(p=>({p,...match(p)})).filter(item=>item.score>0)
    .sort((a,b)=>b.score-a.score).slice(0,5);
}

export function Recommended({people,open,pending,connect}:{
  people:Partner[];open:(p:Partner)=>void;pending:number[];connect:(id:number)=>void;
}) {
  const c = usePalette();
  const width = Math.min(208,Math.round(useWindowDimensions().width*0.46));
  const ranked = recommendations(people);
  if(!ranked.length) return null;
  return <View style={{marginTop:6,marginBottom:12}}>
    <Text style={[s.head,{color:c.ink,marginBottom:14}]}>For you</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={width+12}
      decelerationRate="fast" keyboardShouldPersistTaps="handled" style={{marginHorizontal:-20}}
      contentContainerStyle={{paddingHorizontal:20,gap:12}}>
      {ranked.map(({p,reason})=>{
        const sent = pending.includes(p.id);
        return <Card key={p.id} style={{width,backgroundColor:c.fill,borderRadius:23,padding:12,gap:10}}>
          <PressableFeedback onPress={()=>open(p)} accessibilityLabel={'View '+p.name} style={{alignItems:'center',gap:6}}>
            <Portrait id={p.id} size={width-54} round/>
            <Text style={[s.name,{color:c.ink,marginTop:4}]} numberOfLines={1}>{p.name}</Text>
            <Text style={[s.small,{color:c.muted,textAlign:'center',minHeight:34,lineHeight:17}]}>{reason}</Text>
            <View style={[s.row,{gap:5,paddingHorizontal:10,paddingVertical:5,borderRadius:16,backgroundColor:c.bg}]}>
              <Icon name="clock" size={14}/><Text style={[s.small,{color:c.ink}]}>{p.start}</Text>
            </View>
          </PressableFeedback>
          <Button size="sm" variant={sent?'secondary':'primary'} onPress={()=>connect(p.id)}
            accessibilityLabel={(sent?'Withdraw request to ':'Connect with ')+p.name}>{sent?'Requested':'Connect'}</Button>
        </Card>;
      })}
    </ScrollView>
  </View>;
}

export function Profile({settings}:{settings:()=>void}) {
  const c = usePalette();
  const card = {backgroundColor:c.fill,borderRadius:20,padding:18,gap:14};
  return <View style={{gap:20,paddingTop:10}}>
    <View style={[s.row,{justifyContent:'space-between'}]}>
      <Text style={[s.title,{color:c.ink}]}>Profile</Text>
      <Button size="sm" variant="secondary" onPress={settings}>Settings</Button>
    </View>
    <View style={[s.row,{gap:16}]}>
      <Portrait id={8} size={94} round/>
      <View style={{flex:1,gap:5}}>
        <Text style={[s.head,{color:c.ink}]}>Iwan Outmani</Text>
        <Text style={[s.body,{color:c.muted}]}>{me.level}</Text>
        <View style={[s.row,{gap:4}]}><Icon name="pin" size={16}/><Text style={[s.body,{color:c.ink}]}>{me.gym}</Text></View>
      </View>
    </View>
    <Text style={[s.body,{color:c.ink,fontSize:16,lineHeight:23}]}>I lift after class and follow an upper/lower split. Looking for a regular training partner and a spotter on bench days.</Text>
    <Card style={card}>
      <Text style={[s.name,{color:c.ink}]}>Training stats</Text>
      <View style={s.row}>
        {[['57','Workouts'],['4','Days/week'],['51 min','Last session']].map(([value,label])=>
          <View key={label} style={{flex:1,gap:4}}>
            <Text style={[s.head,{color:c.ink}]}>{value}</Text>
            <Text style={[s.small,{color:c.muted}]}>{label}</Text>
          </View>)}
      </View>
    </Card>
    <View style={{gap:10}}>
      <Text style={[s.name,{color:c.ink}]}>Training goals</Text>
      <View style={s.wrap}>{me.goals.map(goal=><Text key={goal}
        style={[s.body,{backgroundColor:c.fill,color:c.ink,paddingVertical:9,paddingHorizontal:16,borderRadius:20,overflow:'hidden'}]}>{goal}</Text>)}</View>
    </View>
    <Card style={card}>
      <Text style={[s.name,{color:c.ink}]}>Weekly availability</Text>
      <View style={[s.row,{gap:4}]}>{[1,2,3,4,5,6,0].map(i=>{
        const on = me.days.includes(i);
        return <View key={i} style={{flex:1,alignItems:'center',backgroundColor:on?c.ink:c.bg,paddingVertical:12,borderRadius:14}}>
          <Text adjustsFontSizeToFit numberOfLines={1} style={{fontWeight:'600',fontSize:12,color:on?c.bg:c.muted}}>{days[i]}</Text>
        </View>;
      })}</View>
      <View style={s.row}><Icon name="clock" size={17}/><Text style={[s.body,{color:c.ink}]}>Evenings around {me.start}</Text></View>
    </Card>
    <Text style={[s.small,{color:c.muted}]}>Preview profile · Sample photo and training data</Text>
  </View>;
}
