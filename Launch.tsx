import { useEffect, useState } from 'react';
import { Image, StatusBar, StyleSheet, Text, useWindowDimensions } from 'react-native';
import Animated, {
  cancelAnimation, Easing, FadeOut, useAnimatedStyle, useReducedMotion,
  useSharedValue, withDelay, withTiming,
} from 'react-native-reanimated';

const hold = 550;
const reveal = 350;
const pause = 530;
const exit = FadeOut.duration(115);

export function Launch() {
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const reduced = useReducedMotion();
  const progress = useSharedValue(reduced ? 1 : 0);
  const scale = Math.min(1, useWindowDimensions().width / 360);
  const travel = 100 * scale;

  useEffect(() => {
    if (!visible) return;
    if (ready && !reduced) {
      progress.value = withDelay(hold, withTiming(1, {
        duration: reveal, easing: Easing.bezier(0.28, 0, 0.18, 1),
      }));
    }
    // Even a failed image decode must never block the app.
    const timer = setTimeout(() => setVisible(false),
      !ready ? 2000 : reduced ? 400 : hold + reveal + pause);
    return () => {
      clearTimeout(timer);
      cancelAnimation(progress);
    };
  }, [visible, ready, reduced, progress]);

  const mark = useAnimatedStyle(() => ({
    transform: [{ translateX: -travel * progress.value }],
  }));
  // Reveal the name from behind the mark while keeping the pair centered.
  const mask = useAnimatedStyle(() => ({
    width: 2 * travel * progress.value,
    transform: [{ translateX: 48 * scale }],
  }));

  if (!visible) return null;
  return (
    <Animated.View style={styles.cover} exiting={reduced ? undefined : exit}
      accessible accessibilityLabel="RecMate" accessibilityViewIsModal>
      <StatusBar barStyle="light-content" />
      <Animated.View style={[styles.clip, mask]}>
        <Text allowFontScaling={false} numberOfLines={1}
          style={[styles.name, { width: travel * 2, fontSize: 35 * scale, letterSpacing: 3 * scale }]}>
          RECMATE
        </Text>
      </Animated.View>
      <Animated.View style={[{ width: 94 * scale, overflow: 'hidden', alignItems: 'center' }, mark]}>
        <Image source={require('./assets/recmate.png')} fadeDuration={0}
          style={{ width: 132 * scale, height: 132 * scale }}
          onLoadEnd={() => setReady(true)} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFill, backgroundColor: '#000', alignItems: 'center', justifyContent: 'center' },
  clip: { position: 'absolute', overflow: 'hidden', alignItems: 'flex-end' },
  name: { color: '#fff', fontWeight: '800', textAlign: 'center' },
});

