import Constants from 'expo-constants';
export async function pushToken(){
  const projectId=Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if(!projectId||Constants.executionEnvironment==='storeClient')throw Error('Use a RecMate iOS development build with an EAS project ID.');
  const notifications=await import('expo-notifications');
  const result=await notifications.requestPermissionsAsync();
  if(!result.granted)throw Error('Enable notifications in iPhone Settings.');
  return (await notifications.getExpoPushTokenAsync({projectId})).data;
}
