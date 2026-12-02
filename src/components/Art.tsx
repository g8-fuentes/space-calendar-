import { Canvas, createPicture, Picture } from '@shopify/react-native-skia';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, StyleProp, View, ViewStyle } from 'react-native';
import { Pen } from '../art/pen';

/** true quando o sistema pede menos animação. */
export function useReduceMotion(): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setV).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setV);
    return () => sub.remove();
  }, []);
  return v;
}

/** true com o app na tela. */
export function useAppActive(): boolean {
  const [v, setV] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => setV(s === 'active'));
    return () => sub.remove();
  }, []);
  return v;
}

/**
 * Relógio de animação: [fps] quadros por segundo (pixel art de baixa
 * resolução não precisa de mais). Chama [step] a cada quadro e para com o
 * app em segundo plano ou com "reduzir movimento" ligado.
 */
export function useTicker(fps = 30, step?: (tick: number) => void, active = true): number {
  const [tick, setTick] = useState(0);
  const t = useRef(0);
  const stepRef = useRef(step);
  stepRef.current = step;
  const reduce = useReduceMotion();
  const appActive = useAppActive();
  useEffect(() => {
    if (!active || reduce || !appActive) return;
    let raf = 0, last = -1;
    const start = Date.now();
    const loop = () => {
      const frame = Math.floor((Date.now() - start) / (1000 / fps));
      if (frame !== last) {
        const steps = last < 0 ? 1 : Math.min(3, frame - last);
        last = frame;
        for (let i = 0; i < steps; i++) {
          t.current++;
          stepRef.current?.(t.current);
        }
        setTick(t.current);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fps, active, reduce, appActive]);
  return tick;
}

/**
 * Quadro de pixel art: [draw] desenha num sistema de coordenadas lógico de
 * [w] x [h], que é esticado para o tamanho real do quadro.
 */
export function ArtCanvas({
  w,
  h,
  draw,
  style,
}: {
  w: number;
  h: number;
  draw: (pen: Pen) => void;
  style?: StyleProp<ViewStyle>;
}) {
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  let pic = null;
  if (size && size.width > 0 && size.height > 0) {
    pic = createPicture(
      (canvas) => {
        const pen = new Pen(canvas);
        pen.scale(size.width / w, size.height / h);
        pen.clip(0, 0, w, h);
        draw(pen);
      },
      { width: size.width, height: size.height },
    );
  }
  return (
    <View
      style={[{ width: '100%', aspectRatio: w / h }, style]}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!size || Math.abs(size.width - width) > 0.5 || Math.abs(size.height - height) > 0.5) setSize({ width, height });
      }}
    >
      {pic && (
        <Canvas style={{ flex: 1 }}>
          <Picture picture={pic} />
        </Canvas>
      )}
    </View>
  );
}
