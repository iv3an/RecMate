import {Recovery} from './Recovery';
import {directory} from './lib/discovery';
import {Gate} from './Live';
import {ThemeToggle,changeTheme} from './ThemeToggle';
import { useState } from 'react';
import { Keyboard, Modal, ScrollView, StatusBar, Text, TextInput, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import Animated, { FadeIn, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { HeroUINativeProviderRaw } from 'heroui-native/provider-raw';
import { Button } from 'heroui-native/button';
import { Uniwind, useUniwind } from 'uniwind';
import { Chip, Icon, Portrait, Tap, s, usePalette } from './ui';
import { Launch } from './Launch';
import { days, defaults, discover, goals, gyms, levels, partners, times, type Filters, type Partner } from './lib/partners';

import { Dock, Profile, Recommended, recommendations, tick, type Tab } from './Social';
type Panel = 'Settings' | 'Filters' | 'Choose a gym' | Partner | null;
const fade = FadeIn.duration(170).reduceMotion(ReduceMotion.System);
const fields: [keyof Filters, string, string[]][] = [
  ['day','Day of the week',[...days.slice(1), days[0]]],
  ['time','Time of day',times],
  ['goal','Training goal',goals],
  ['level','Experience',levels],
  ['gym','Gym',gyms],
];

export default function App() {
  return <GestureHandlerRootView style={{flex:1}}>
    <SafeAreaProvider>
      <Recovery><HeroUINativeProviderRaw><Gate preview={()=> <Home />}/></HeroUINativeProviderRaw></Recovery>
      <Launch />
    </SafeAreaProvider>
  </GestureHandlerRootView>;
}

function Home() {
  const c = usePalette();
  const [tab, setTab] = useState<Tab>('Discover');
  const [query, setQuery] = useState('');
  const [filters, setFilters] = useState(defaults);
  const [draft, setDraft] = useState(defaults);
  const [panel, setPanel] = useState<Panel>(null);
  const [saved, setSaved] = useState<number[]>([]);
  const [pending, setPending] = useState<number[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const searching = tab === 'Discover';
  const activeCount = Object.values(filters).filter(Boolean).length;
  const results = (f: Filters) => discover(f,query).filter(p => !savedOnly || saved.includes(p.id));
  const people = searching ? results(filters) : partners.filter(p => pending.includes(p.id));
  const matchingGyms=searching&&!savedOnly&&query.trim()?directory(gyms,query):[];
  const featured=searching&&!savedOnly&&!activeCount&&!query.trim()?recommendations(people):[];
  const listed=people.filter(p=>!featured.some(item=>item.p.id===p.id));
  const toggle = (ids:number[], id:number) => ids.includes(id) ? ids.filter(i=>i!==id) : [...ids,id];
  function open(value:Panel) {
    Keyboard.dismiss();
    setDraft(filters);
    setPanel(value);
  }
  function reset() {
    setFilters(defaults);
    setSavedOnly(false);
    setQuery('');
    setTab('Discover');
  }
  function connect(id:number) { tick(); setPending(prev=>toggle(prev,id)); }
  const selected = typeof panel === 'object' ? panel : null;
  const shown = results(draft).length;
  return <SafeAreaView style={{flex:1,backgroundColor:c.bg}}>
    <StatusBar barStyle={c.bg==='#ffffff'?'dark-content':'light-content'}/>
    <Animated.View key={tab} entering={fade} style={{flex:1}}>
      <ScrollView keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:20,paddingTop:10,paddingBottom:112}}>
        {searching && <View style={[s.row,{justifyContent:'space-between'}]}>
          <Tap label="Choose a gym" onPress={()=>open('Choose a gym')} style={{...s.row,gap:6,minHeight:42}}>
            <Icon name="pin" size={18}/>
            <Text style={[s.body,{fontWeight:'600',color:c.ink}]}>{filters.gym || 'All gyms'}</Text>
            <Icon name="down" size={15}/>
          </Tap>
          <ThemeToggle/><Tap label="Saved profiles" selected={savedOnly} onPress={()=>setSavedOnly(!savedOnly)}
            style={{...s.circle,backgroundColor:c.fill}}>
            <Icon name="saved" active={savedOnly} size={20}/>
          </Tap>
        </View>}
        {tab!=='Profile' && <Text accessibilityRole="header" style={[s.title,{color:c.ink,marginTop:10,marginBottom:19}]}>
          {searching && savedOnly?'Saved':tab}
        </Text>}
        {searching && <>
          <View style={s.row}>
            <View style={[s.row,{backgroundColor:c.fill,borderRadius:26,flex:1,paddingHorizontal:14,minHeight:50}]}>
              <Icon name="search" size={21} color={c.muted}/>
              <TextInput style={{flex:1,fontSize:16,color:c.ink,minHeight:48}} value={query}
                placeholder="Search partners or gyms" placeholderTextColor={c.muted} accessibilityLabel="Search partners or gyms"
                onChangeText={setQuery} clearButtonMode="while-editing" autoCorrect={false} returnKeyType="search"/>
            </View>
            <Tap label={'Filters, '+activeCount+' active'} onPress={()=>open('Filters')}
              style={{...s.circle,width:50,height:50,borderRadius:25,backgroundColor:c.ink}}>
              <Icon name="filter" color={c.bg}/>
            </Tap>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled"
            style={{marginHorizontal:-20}} contentContainerStyle={{paddingHorizontal:20,gap:7,paddingVertical:14}}>
            {['',...times].map(value=><Chip key={value} label={value || 'Any time'} selected={filters.time===value}
              onPress={()=>setFilters({...filters,time:value})}/>)}
          </ScrollView>
        </>}
        {searching && !savedOnly && !activeCount && !query.trim() && <Recommended people={people} pending={pending} open={open} connect={connect}/>}
        {!!matchingGyms.length&&<View style={{gap:8}}><Text style={[s.head,{color:c.ink}]}>Gyms</Text>
         {matchingGyms.map(name=><Tap key={name} label={name} onPress={()=>{setFilters(defaults);setQuery(name)}} style={{...s.row,padding:14,borderRadius:16,backgroundColor:c.fill}}><Icon name="pin"/><Text style={[s.body,{flex:1,color:c.ink}]}>{name}</Text><Text style={[s.small,{color:c.muted}]}>{partners.filter(p=>p.gym===name).length} in preview</Text></Tap>)}
        </View>}
        {(searching || tab==='Matches') && <>
          <View style={[s.row,{marginTop:12,marginBottom:5}]}>
            <Text style={[s.head,{color:c.ink}]}>{searching?(savedOnly?'Saved partners':query.trim()||activeCount?'Results':'Nearby partners'):'Sent requests'}</Text>
            <Text style={[s.body,{color:c.muted}]}>{listed.length}</Text>
            {searching && (activeCount>0 || query) ? <Tap label="Clear filters" onPress={()=>{setFilters(defaults);setQuery('');}}
              style={{marginLeft:'auto',paddingVertical:8}}><Text style={[s.small,{color:c.ink}]}>Clear</Text></Tap>:null}
          </View>
          {listed.map((p,i)=><Animated.View key={p.id}
            entering={FadeInDown.duration(210).delay(Math.min(i,4)*30).reduceMotion(ReduceMotion.System)}
            style={[s.row,{borderBottomWidth:0.5,borderColor:c.line,paddingVertical:17}]}>
            <Tap label={'View '+p.name+', '+p.goal+', '+p.level+', '+p.gym+', '+p.start}
              onPress={()=>open(p)} style={{...s.row,flex:1,gap:13}}>
              <Portrait id={p.id} size={80}/>
              <View style={{flex:1,gap:4}}>
                <Text style={[s.name,{color:c.ink}]}>{p.name}</Text>
                <Text style={[s.small,{color:c.muted}]}>{p.goal} · {p.level}</Text>
                <View style={[s.row,{gap:4}]}>
                  <Icon name="clock" size={14} color={c.muted}/>
                  <Text style={[s.small,{color:c.muted,flexShrink:1}]}>{p.start} · {p.gym}</Text>
                </View>
              </View>
            </Tap>
            <Tap label={(pending.includes(p.id)?'Withdraw request to ':'Connect with ')+p.name}
              onPress={()=>connect(p.id)}
              style={{...s.circle,backgroundColor:pending.includes(p.id)?c.ink:c.fill}}>
              <Icon name={pending.includes(p.id)?'check':'plus'} color={pending.includes(p.id)?c.bg:c.ink} size={20}/>
            </Tap>
          </Animated.View>)}
          {!!people.length && <Text style={[s.small,{color:c.muted,marginTop:20,textAlign:'center'}]}>Preview · Sample profiles only</Text>}
        </>}
        {tab==='Profile' ? <Profile settings={()=>open('Settings')}/> :
          ((!searching && tab!=='Matches') || !people.length) &&
            <Empty tab={tab} noSaved={savedOnly && !saved.length} reset={reset}/>}
      </ScrollView>
    </Animated.View>
    <Dock tab={tab} select={name=>{Keyboard.dismiss();setTab(name);}}/>
    <Modal presentationStyle="pageSheet" visible={!!panel} animationType="slide"
      onRequestClose={()=>setPanel(null)} allowSwipeDismissal>
      <SafeAreaView edges={['bottom']} style={{backgroundColor:c.bg,flex:1,paddingHorizontal:22}}>
        <View style={{width:36,height:5,backgroundColor:c.line,alignSelf:'center',marginVertical:10,borderRadius:4}}/>
        <View style={[s.row,{justifyContent:'space-between',marginBottom:18}]}>
          <Text style={[s.head,{color:c.ink}]}>{selected?'Partner profile':panel as string}</Text>
          <Tap label="Close" onPress={()=>setPanel(null)} style={{...s.circle,backgroundColor:c.fill}}><Icon name="close" size={18}/></Tap>
        </View>
        {panel==='Settings' ? <AppearanceSettings/> : selected ? <Preview person={selected} saved={saved.includes(selected.id)} pending={pending.includes(selected.id)}
          save={()=>setSaved(toggle(saved,selected.id))} connect={()=>connect(selected.id)}/> :
          panel==='Choose a gym' ? <View>{['', ...gyms].map(gym=>
            <Tap key={gym} label={gym||'All gyms'} selected={filters.gym===gym}
              style={{...s.row,paddingVertical:20,borderBottomWidth:0.5,borderColor:c.line}}
              onPress={()=>{setFilters({...filters,gym});setPanel(null);}}>
              <Icon name="pin"/><Text style={[s.name,{color:c.ink,flex:1}]}>{gym||'All gyms'}</Text>
              {filters.gym===gym && <Icon name="check"/>}
            </Tap>)}</View> : <>
            <ScrollView contentContainerStyle={{gap:24,paddingBottom:24}}>
              {fields.map(([key,title,choices])=><View key={key} style={{gap:12}}>
                <Text style={[s.name,{color:c.ink}]}>{title}</Text>
                <View style={s.wrap}>{choices.map(value=><Chip key={value} label={value} selected={draft[key]===value}
                  onPress={()=>setDraft({...draft,[key]:draft[key]===value?'':value})}/>)}</View>
              </View>)}
            </ScrollView>
            <View style={[s.row,{paddingVertical:12}]}>
              <Button variant="ghost" onPress={()=>setDraft(defaults)}>Reset</Button>
              <Button style={{flex:1}} onPress={()=>{setFilters(draft);setPanel(null);}}>
                {'Show '+shown+(shown===1?' partner':' partners')}
              </Button>
            </View>
          </>}
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

function Preview({person:p, saved, pending, save, connect}:{
  person:Partner; saved:boolean; pending:boolean; save:()=>void; connect:()=>void;
}) {
  const c = usePalette();
  return <>
    <ScrollView contentContainerStyle={{paddingTop:12,paddingBottom:28,gap:24}}>
      <View style={{alignItems:'center',gap:10}}>
        <Portrait id={p.id} size={132}/>
        <Text style={[s.title,{color:c.ink,fontSize:30}]}>{p.name}</Text>
        <View style={[s.row,{gap:5}]}>
          <Icon name="pin" color={c.muted} size={16}/>
          <Text style={[s.body,{color:c.muted}]}>{p.gym}</Text>
        </View>
      </View>
      <View style={{backgroundColor:c.fill,borderRadius:20,padding:18,gap:16}}>
        <View style={s.row}>
          {[['Goal',p.goal],['Experience',p.level]].map(([label,value])=>
            <View style={{flex:1,gap:4}} key={label}>
              <Text style={[s.small,{color:c.muted}]}>{label}</Text>
              <Text style={[s.body,{color:c.ink,fontWeight:'600'}]}>{value}</Text>
            </View>)}
        </View>
        <View style={{height:0.5,backgroundColor:c.line}}/>
        <View style={{gap:5}}>
          <Text style={[s.small,{color:c.muted}]}>Usually trains at {p.start}</Text>
          <Text style={[s.body,{color:c.ink,fontWeight:'600'}]}>{p.weekdays.map(d=>days[d]).join('   ·   ')}</Text>
        </View>
      </View>
      <View style={{gap:8}}>
        <Text style={[s.head,{color:c.ink}]}>About {p.name.split(' ')[0]}</Text>
        <Text style={[s.body,{fontSize:16,lineHeight:24,color:c.muted}]}>{p.bio}</Text>
      </View>
    </ScrollView>
    <Text style={[s.small,{color:c.muted,textAlign:'center',marginVertical:10}]}>Preview only · No request will be sent</Text>
    <View style={[s.row,{marginBottom:12}]}>
      <Button size="lg" style={{flex:1}} onPress={connect} variant={pending?'secondary':'primary'}>
        {pending?'Withdraw request':'Connect'}
      </Button>
      <Tap label={saved?'Unsave profile':'Save profile'} selected={saved} onPress={save}
        style={{...s.circle,width:50,height:50,borderRadius:25,backgroundColor:c.fill}}>
        <Icon name="saved" active={saved}/>
      </Tap>
    </View>
  </>;
}

function AppearanceSettings() {
  const c = usePalette();
  const {theme,hasAdaptiveThemes} = useUniwind();
  const current = hasAdaptiveThemes ? 'system' : theme;
  return <View style={{gap:16}}>
    <Text style={[s.head,{color:c.ink}]}>Appearance</Text>
    <View style={s.wrap}>
      {(['system','light','dark'] as const).map(mode=><Chip key={mode}
        label={mode[0].toUpperCase()+mode.slice(1)} selected={current===mode} onPress={()=>changeTheme(mode)}/>)}
    </View>
    <Text style={[s.body,{color:c.muted}]}>System follows your iPhone appearance.</Text>
    <Text style={[s.body,{color:c.muted}]}>RecMate preview uses sample profiles. Saved partners and requests reset when you reload.</Text>
  </View>;
}

function Empty({tab,noSaved,reset}:{tab:Tab;noSaved:boolean;reset:()=>void}) {
  const c = usePalette();
  const [title,detail] = {
    Discover:noSaved?['No saved partners','Tap the bookmark on a profile to save it here.']:
      ['No partners found','Try another gym or a wider training schedule.'],
    Matches:['No requests yet','Tap + beside a training partner to add a request here.'],
    Workouts:['No workouts planned','Your upcoming training sessions will appear here.'],
    Messages:['No conversations yet','Your chats with training partners will appear here.'],
    Profile:['',''],
  }[tab];
  return <View style={{alignItems:'center',gap:14,paddingVertical:52,paddingHorizontal:20}}>
    <View style={{...s.circle,width:72,height:72,borderRadius:36,backgroundColor:c.fill}}>
      <Icon name={noSaved && tab==='Discover'?'saved':tab} size={32}/>
    </View>
    <Text style={[s.head,{color:c.ink}]}>{title}</Text>
    <Text style={[s.body,{textAlign:'center',color:c.muted,marginBottom:8}]}>{detail}</Text>
    <Button onPress={reset}>Browse all partners</Button>
  </View>;
}
