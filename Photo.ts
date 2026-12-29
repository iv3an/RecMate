import {requireOptionalNativeModule} from 'expo';
export async function photo():Promise<string|undefined>{
  const picker=requireOptionalNativeModule<{launchImageLibraryAsync:(settings:object)=>Promise<{assets?:{base64?:string}[]}>}>('ExponentImagePicker');
  if(!picker)throw Error('Photo selection unavailable in this build. Use the web app to add a photo.');
  const result=await picker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:0.25,base64:true});
  const data=result.assets?.[0]?.base64;
  if(data && data.length>119900) throw Error('Try a smaller photo or upload it through the web app.');
  return data?'data:image/jpeg;base64,'+data:undefined;
}
