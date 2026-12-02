import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { sfx } from '../core/sound';
import { placeAt } from '../domain/places';
import { transformationAt } from '../domain/transformations';
import { finishLoading, hideToast, shiftNotice, useStore } from '../store';
import { K, T } from '../theme';
import { useTicker } from './Art';
import { CharacterView } from './CharacterView';
import { LoadingArt, PlaceThumb } from './smallArt';
import { Gap, PixelBar, PixelButton } from './ui';

/** Aviso rápido no rodapé, com DESFAZER quando a ação pode ser desfeita. */
export function ToastHost() {
  const toast = useStore((s) => s.toast);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => hideToast(toast.id), toast.undo ? 4500 : 2600);
    return () => clearTimeout(t);
  }, [toast]);
  if (!toast) return null;
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 12, right: 12, bottom: insets.bottom + 76, alignItems: 'center' }}
    >
      <View
        style={{
          backgroundColor: K.carpYellow,
          borderWidth: 4,
          borderColor: K.sumiInk0,
          paddingVertical: 10,
          paddingHorizontal: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          maxWidth: 520,
        }}
      >
        <Text style={[T.display(8, K.sumiInk0), { flexShrink: 1 }]}>{toast.text}</Text>
        {toast.undo && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              hideToast(toast.id);
              toast.undo?.();
            }}
            hitSlop={8}
          >
            <Text style={[T.display(8, K.sumiInk0), { textDecorationLine: 'underline' }]}>DESFAZER</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

/** Mostra, um de cada vez, os avisos grandes da fila (nível novo, destino, agenda). */
export function NoticeHost() {
  const n = useStore((s) => s.notices[0]);
  const played = useRef<object | null>(null);
  useEffect(() => {
    if (!n || played.current === n) return;
    played.current = n;
    if (n.sound === 'chest') sfx('chest');
    else if (n.sound !== 'none') sfx('level');
  }, [n]);
  if (!n) return null;
  return (
    <Modal transparent animationType="fade" visible onRequestClose={shiftNotice}>
      <View style={{ flex: 1, backgroundColor: 'rgba(22,22,29,0.84)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: K.sumiInk4, borderWidth: 4, borderColor: K.sumiInk0, maxHeight: '90%' }}>
          <ScrollView contentContainerStyle={{ padding: 20, alignItems: 'center' }}>
            <Text style={[T.display(12, K.carpYellow), { textAlign: 'center' }]}>{n.title}</Text>
            {n.form != null ? (
              <>
                <Gap h={14} />
                <CharacterView form={transformationAt(n.form)} style={{ width: 160 }} />
              </>
            ) : n.place != null ? (
              <>
                <Gap h={14} />
                <PlaceThumb place={placeAt(n.place)} style={{ width: 220, height: 130 }} />
              </>
            ) : null}
            <Gap h={14} />
            <Text style={[T.body(16), { textAlign: 'center' }]}>{n.text}</Text>
            <Gap h={16} />
            <PixelButton label="Continuar" onPress={shiftNotice} style={{ alignSelf: 'center' }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const STEPS = [
  'Lendo a agenda...',
  'Encontrando os eventos...',
  'Transformando eventos em missões...',
  'Compilando a rota...',
  'Conectando à Matrix...',
];

/** Tela de carregamento com um terminal compilando. Fecha sozinha. */
export function LoadingHost() {
  const loading = useStore((s) => s.loading);
  if (!loading) return null;
  return <LoadingScreen key={loading.title + loading.ms} title={loading.title} ms={loading.ms} />;
}

function LoadingScreen({ title, ms }: { title: string; ms: number }) {
  const [start] = useState(() => Date.now());
  const tick = useTicker(30);
  const p = Math.min(1, (Date.now() - start) / ms);
  const closed = useRef(false);
  useEffect(() => {
    // fecha pelo relógio, mesmo se a animação estiver parada
    const t = setTimeout(() => {
      if (!closed.current) {
        closed.current = true;
        finishLoading();
      }
    }, ms + 250);
    return () => clearTimeout(t);
  }, [ms]);
  return (
    <Modal visible animationType="fade" onRequestClose={() => {}}>
      <View style={{ flex: 1, backgroundColor: K.sumiInk0, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ width: '100%', maxWidth: 440, alignItems: 'center' }}>
          <View style={{ width: 320, maxWidth: '100%' }}>
            <LoadingArt progress={p} tick={Math.floor(tick / 2)} />
          </View>
          <Gap h={18} />
          <Text style={[T.display(11, K.carpYellow), { textAlign: 'center' }]}>{title}</Text>
          <Gap h={16} />
          <View style={{ width: '100%' }}>
            <PixelBar value={p} height={14} />
          </View>
          <Gap h={10} />
          <Text style={T.body(15, K.springViolet1)}>{STEPS[Math.min(STEPS.length - 1, Math.floor(p * STEPS.length))]}</Text>
        </View>
      </View>
    </Modal>
  );
}
