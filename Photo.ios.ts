import * as Picker from 'expo-image-picker';
import {ImageManipulator, SaveFormat} from 'expo-image-manipulator';
export async function photo(){
 const result=await Picker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1]});
 if(result.canceled)return;
 const ctx=ImageManipulator.manipulate(result.assets[0].uri);
 ctx.resize({width:256,height:256});
 const resized=await ctx.renderAsync();
 const jpeg=await resized.saveAsync({format:SaveFormat.JPEG,compress:0.75,base64:true});
 return jpeg.base64?'data:image/jpeg;base64,'+jpeg.base64:undefined;
}
