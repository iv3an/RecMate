import React,{useEffect,useState} from 'react';
import {AppState,Image,Linking,Platform,ScrollView,StatusBar,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import {Button} from 'heroui-native/button';
import {InputOTP} from 'heroui-native/input-otp';
import {ThemeToggle} from './ThemeToggle';
import {supabase as db} from './lib/supabase';
import {s,usePalette,Tap,Icon} from './ui';

type Provider='google'|'apple';
const web=Platform.OS==='web';
const expoGo=!web&&Constants.executionEnvironment==='storeClient';
const callback=web?window.location.origin:'recmate://auth/callback';
const wrongPort=web&&/^(localhost|127\.0\.0\.1|\[::1\]|10\..*|192\.168\..*)$/.test(window.location.hostname)&&callback!=='http://localhost:8081';
const emailRedirectTo=expoGo?'http://localhost:8081':callback;
let exchanging=false;
export function SignIn({preview,live}:{preview:()=>React.ReactNode;live:(id:string)=>React.ReactNode}){
 const c=usePalette();
 const [uid,user]=useState<string|null>(null),[demo,show]=useState(false);
 const [visible,reveal]=useState(false);
 const [providers,enable]=useState<Partial<Record<Provider,boolean>>>({});
 useEffect(()=>{
  if(expoGo||uid!=='' )return;
  const controller=new AbortController();
  fetch(process.env.EXPO_PUBLIC_SUPABASE_URL+'/auth/v1/settings',{headers:{apikey:process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!},signal:controller.signal})
   .then(r=>r.ok?r.json():null).then(data=>enable(data?.external||{})).catch(()=>{});
  return ()=>controller.abort();
 },[uid]);
 const [useCode,toggleCode]=useState(false);
 const [step,mode]=useState<'login'|'signup'|'verify'>('login');
 const [email,mail]=useState(''),[password,pass]=useState(''),[code,enter]=useState('');
 const [note,say]=useState(''),[busy,wait]=useState(false);
 const credentials={email:email.trim().toLowerCase(),password};
 const signup=step==='signup', verify=step==='verify';
 const tell=(e:unknown)=>say(e instanceof Error?e.message:'Could not finish sign-in. Try again.');
 useEffect(()=>{
  const {data}=db.auth.onAuthStateChange((event,session)=>{
   user(session?.user.id||'');
   if(session||event==='SIGNED_OUT'){pass('');enter('');mode('login');say('');show(false)}
  });
  async function finish(url:string|null|undefined){
   if(!url||exchanging)return;
   const target=new URL(url);
   if(target.origin+target.pathname!==new URL(callback).origin+new URL(callback).pathname||target.protocol!==new URL(callback).protocol||target.host!==new URL(callback).host)return;
   const key=target.searchParams.get('code');
   const error=target.searchParams.get('error_description');
   if(!key&&!error)return;
   exchanging=true;
   try{
    if(web)window.history.replaceState(null,'',target.pathname);
    if(error)throw Error(error);
    if(key){const result=await db.auth.exchangeCodeForSession(key);if(result.error)throw Error('Return to the device where you started and sign in with your email and password. If needed, request a new confirmation email.')}
   }catch(e){tell(e)}finally{exchanging=false}
  }
  if(web)void finish(window.location.href);else void Linking.getInitialURL().then(finish).catch(tell);
  const listener=Linking.addEventListener('url',({url})=>void finish(url));
  const sub=AppState.addEventListener('change',v=>v==='active'?db.auth.startAutoRefresh():db.auth.stopAutoRefresh());
  return ()=>{listener.remove();sub.remove();data.subscription.unsubscribe()}
 },[]);
 async function run(fn:()=>Promise<void>){
  if(busy)return;wait(true);say('');
  try{await fn()}catch(e){tell(e)}finally{wait(false)}
 }
 function social(provider:Provider){return run(async()=>{
  if(!web&&Constants.executionEnvironment==='storeClient')throw Error('Use email in Expo Go. Social sign-in needs the RecMate build or web app.');
  const {data,error}=await db.auth.signInWithOAuth({provider,options:{redirectTo:callback,skipBrowserRedirect:true}});
  if(error)throw error;
  if(web)window.location.assign(data.url);else await Linking.openURL(data.url)
 })}
 function resend(){return run(async()=>{
  const {error}=await db.auth.resend({type:'signup',email:credentials.email,options:{emailRedirectTo}});
  if(error)throw error;mode('verify');enter('');say('Check your inbox for the latest confirmation email.')
 })}
 function submit(){return run(async()=>{
  if(verify&&!useCode){mode('login');pass('');return}
  if(verify){
   const {error}=await db.auth.verifyOtp({email:credentials.email,token:code,type:'email'});
   if(error)throw error;return
  }
  const {data,error}=signup?await db.auth.signUp({...credentials,options:{emailRedirectTo}}):await db.auth.signInWithPassword(credentials);
  if(error){
   if(error.code==='email_not_confirmed'){mode('verify');say('Open the latest email or request another one.');return}
   throw error
  }
  if(!data.session){mode('verify');pass('')}
 })}
 if(uid)return live(uid);
 if(demo)return <View style={{flex:1,backgroundColor:c.bg}}><SafeAreaView edges={['top']}><Button size="sm" variant="ghost" onPress={()=>show(false)}>Exit preview · Sign in</Button></SafeAreaView>{preview()}</View>;
 const field={fontSize:16,paddingVertical:12,color:c.ink,minHeight:48};
 const border={backgroundColor:c.fill,borderRadius:20,borderWidth:1,borderColor:c.line,paddingHorizontal:16};
 const providerButtons=!wrongPort&&!verify&&(providers.google||providers.apple);
 return <SafeAreaView style={{flex:1,backgroundColor:c.bg}}>
 <StatusBar barStyle={c.bg==='#ffffff'?'dark-content':'light-content'}/>
 <ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={{padding:24,paddingBottom:38,gap:14,width:'100%',maxWidth:470,alignSelf:'center'}}>
 <View style={[s.row,{justifyContent:'space-between'}]}>
  <View style={[s.row,{gap:7}]}><Image source={require('./assets/recmate.png')} style={{width:48,height:48,borderRadius:12}}/><Text style={[s.name,{color:c.ink,fontWeight:'800'}]}>RecMate</Text></View>
  <ThemeToggle/>
 </View>
 <View style={{gap:9,marginTop:26,marginBottom:10}}>
 <Text accessibilityRole="header" style={[s.title,{color:c.ink,fontSize:34}]}>{verify?'Check your email':signup?'Join RecMate':'Sign in to RecMate'}</Text>
 <Text style={[s.body,{color:c.muted,fontSize:16,lineHeight:23}]}>{verify?(useCode?'Enter the code sent to '+credentials.email+'.':'Open the link sent to '+credentials.email+(expoGo?' on your PC with RecMate running at localhost:8081. Then sign in here.':web?' in this browser.':' on this iPhone.')):signup?'Meet people who train at your gym, on your schedule.':'Check your messages and plan your next session.'}</Text>
 </View>
 {uid!==null&&<>
  {providerButtons&&<>
 {providers.google&&<Button size="lg" variant="outline" isDisabled={busy} onPress={()=>social('google')}>
 <Image source={{uri:'https://developers.google.com/identity/images/g-logo.png'}} style={{width:20,height:20}}/><Button.Label>Continue with Google</Button.Label></Button>}
 {providers.apple&&<Button size="lg" variant="outline" isDisabled={busy} onPress={()=>social('apple')}>Continue with Apple</Button>}
 <View style={[s.row,{marginVertical:4}]}><View style={{height:1,flex:1,backgroundColor:c.line}}/><Text style={[s.small,{color:c.muted}]}>or use email</Text><View style={{height:1,flex:1,backgroundColor:c.line}}/></View>
 </>}
 {expoGo&&!verify&&<Text style={[s.small,{color:c.muted}]}>Use email in Expo Go. Google sign-in is available on the web.</Text>}
 {wrongPort&&!verify&&<Tap label="Open RecMate on port 8081" onPress={()=>window.location.assign('http://localhost:8081')} style={{backgroundColor:c.fill,padding:16,borderRadius:16}}><Text style={[s.body,{color:c.ink}]}>Google sign-in needs the web server at localhost:8081. Start it there, then tap to open RecMate</Text></Tap>}
 {verify?useCode?<View style={{alignItems:'center'}}>
 <InputOTP maxLength={8} value={code} onChange={enter}><InputOTP.Group>{[0,1,2,3,4,5,6,7].map(i=><InputOTP.Slot key={i} style={{width:30}} index={i}/>)}</InputOTP.Group></InputOTP>
 </View>:null:<View style={border}>
 <Text style={[s.small,{color:c.muted,marginTop:11}]}>Email address</Text>
 <TextInput style={field} value={email} onChangeText={mail} autoCorrect={false} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="you@example.com" accessibilityLabel="Email" placeholderTextColor={c.muted}/>
 <View style={{height:1,backgroundColor:c.line}}/>
 <Text style={[s.small,{color:c.muted,marginTop:11}]}>Password</Text>
 <View style={s.row}>
 <TextInput style={[field,{flex:1}]} value={password} onChangeText={pass} secureTextEntry={!visible} autoCapitalize="none" autoComplete={signup?'new-password':'current-password'} placeholder={signup?'Choose a password':'Enter password'} accessibilityLabel="Password" placeholderTextColor={c.muted}/>
 <Tap label={visible?'Hide password':'Show password'} onPress={()=>reveal(!visible)} style={{paddingVertical:12}}><Text style={[s.small,{color:c.ink}]}>{visible?'Hide':'Show'}</Text></Tap></View></View>}

 {!!note&&<Text accessibilityRole="alert" style={[s.body,{color:c.ink}]}>{note}</Text>}
 <Button size="lg" isDisabled={busy||!credentials.email||(verify?useCode&&![6,8].includes(code.length):!password)} onPress={submit}>{busy?'Please wait…':verify?(useCode?'Verify email':'Continue to sign in'):signup?'Create account':'Sign in'}</Button>
 {verify&&<Button variant="ghost" onPress={()=>{toggleCode(!useCode);enter('');say('')}}>{useCode?'Use confirmation link':'I received a code'}</Button>}
 {verify&&<Button variant="secondary" isDisabled={busy} onPress={resend}>Resend email</Button>}
 <Button variant="ghost" isDisabled={busy} onPress={()=>{reveal(false);toggleCode(false);mode(step==='login'?'signup':'login');say('');enter('');pass('')}}>{verify?'Change email':signup?'Already a member? Sign in':'New to RecMate? Sign up'}</Button>
 {!verify&&<Button size="sm" variant="ghost" onPress={()=>show(true)}>Explore sample profiles</Button>}</>}
 </ScrollView></SafeAreaView>
}
