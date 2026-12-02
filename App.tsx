import { MaterialIcons } from '@expo/vector-icons';
import { useTypeface } from '@shopify/react-native-skia';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { setTypeface } from './src/art/pen';
import { LoadingHost, NoticeHost, ToastHost } from './src/components/hosts';
import { requestAlertPermission } from './src/core/alerts';
import { MusicBox, sfx, SoundBoard } from './src/core/sound';
import { fetchBauruWeather } from './src/core/weather';
import { CharacterScreen } from './src/screens/CharacterScreen';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { IntroScreen } from './src/screens/IntroScreen';
import { MapModal } from './src/screens/MapScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { apply, loadGame, resyncAlerts, setNow, setTab, setWeather, useStore } from './src/store';
import { FONT, K, setLight, T } from './src/theme';

const fontFiles = {
  [FONT.regular]: require('./assets/fonts/JetBrainsMono-Regular.ttf'),
  [FONT.bold]: require('./assets/fonts/JetBrainsMono-Bold.ttf'),
  [FONT.extra]: require('./assets/fonts/JetBrainsMono-ExtraBold.ttf'),
};

export default function App() {
  const [fontsLoaded] = useFonts(fontFiles);
  const typeface = useTypeface(require('./assets/fonts/JetBrainsMono-ExtraBold.ttf'));
  setTypeface(typeface);
  const ready = useStore((s) => s.ready);
  const light = useStore((s) => s.game.light);
  const onboarded = useStore((s) => s.game.onboarded);

  useEffect(() => {
    loadGame();
    SoundBoard.init();
    MusicBox.init();
    // relógio da tela
    const clock = setInterval(() => setNow(new Date()), 15000);
    // tempo em Bauru, a cada 20 minutos
    const loadWeather = () => fetchBauruWeather().then((w) => w && setWeather(w));
    loadWeather();
    const weather = setInterval(loadWeather, 20 * 60000);
    // a música só toca com o app na tela; ao voltar, confere a semana nova
    const sub = AppState.addEventListener('change', (st) => {
      MusicBox.setForeground(st === 'active');
      if (st === 'active' && useStore.getState().ready) {
        setNow(new Date());
        apply(() => {});
      }
    });
    return () => {
      clearInterval(clock);
      clearInterval(weather);
      sub.remove();
    };
  }, []);

  // pede permissão de notificação uma vez, se a opção estiver ligada
  useEffect(() => {
    if (ready && onboarded && useStore.getState().game.alerts) {
      requestAlertPermission().then((ok) => ok && resyncAlerts());
    }
  }, [ready, onboarded]);

  // O tema vem do estado salvo; trocar remonta as telas com as cores novas.
  setLight(light);

  if (!fontsLoaded || !ready) {
    return <View style={{ flex: 1, backgroundColor: '#1B1D2B' }} />;
  }
  return (
    <SafeAreaProvider key={light ? 'day' : 'moon'}>
      <StatusBar style={light ? 'dark' : 'light'} />
      <View style={{ flex: 1, backgroundColor: K.sumiInk3 }}>
        {onboarded ? <GameShell /> : <IntroScreen />}
        <ToastHost />
        <NoticeHost />
        <LoadingHost />
        <MapModal />
      </View>
    </SafeAreaProvider>
  );
}

const TABS: { icon: keyof typeof MaterialIcons.glyphMap; label: string }[] = [
  { icon: 'terminal', label: 'EXPLORAR' },
  { icon: 'bolt', label: 'PERSONAGEM' },
  { icon: 'tune', label: 'AJUSTES' },
];

function GameShell() {
  const tab = useStore((s) => s.tab);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1 }}>
      <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1 }}>
        {tab === 0 ? <ExploreScreen /> : tab === 1 ? <CharacterScreen /> : <SettingsScreen />}
      </SafeAreaView>
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: K.sumiInk0,
          paddingBottom: insets.bottom,
          height: 64 + insets.bottom,
        }}
      >
        {TABS.map((t, i) => {
          const on = i === tab;
          return (
            <Pressable
              key={t.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t.label}
              onPress={() => {
                if (on) return;
                sfx('tab');
                setTab(i);
              }}
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}
            >
              <View style={{ backgroundColor: on ? K.waveBlue2 : 'transparent', paddingHorizontal: 18, paddingVertical: 3 }}>
                <MaterialIcons name={t.icon} size={22} color={on ? K.carpYellow : K.springViolet1} />
              </View>
              <Text style={T.display(7, on ? K.fujiWhite : K.springViolet1)}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
