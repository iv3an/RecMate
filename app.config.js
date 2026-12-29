// Expo Go can run the React Native launch transition without the native plugin.
// A standalone build uses the same artwork while the JS bundle loads.
module.exports = ({ config }) => {
  for(const plugin of ['expo-notifications','expo-image-picker']){
    try { require.resolve(plugin); if(!config.plugins.some(p=>(Array.isArray(p)?p[0]:p)===plugin)) config.plugins.push(plugin); } catch {}
  }
  config.ios={...config.ios,infoPlist:{...config.ios?.infoPlist,
    NSLocationWhenInUseUsageDescription:'RecMate uses your approximate location to find nearby gyms when you tap Locate me.'}};
  let hasSplash = false;
  try {
    require.resolve('expo-splash-screen');
    hasSplash = true;
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  if (!hasSplash) return config;
  return {
    ...config,
    plugins: [
      ...config.plugins,
      ['expo-splash-screen', {
        backgroundColor: '#000000',
        image: config.icon,
        imageWidth: 132,
        resizeMode: 'contain',
      }],
    ],
  };
};

