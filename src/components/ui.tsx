import { MaterialIcons } from '@expo/vector-icons';
import { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, StyleProp, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { sfx } from '../core/sound';
import { K, T } from '../theme';

/** Painel com borda grossa e sombra dura, no estilo dos jogos 8-bit. */
export function PixelPanel({
  children,
  padding = 14,
  accent,
  color,
  style,
}: {
  children: ReactNode;
  padding?: number;
  accent?: string;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ marginRight: 3, marginBottom: 3 }, style]}>
      <View style={{ position: 'absolute', left: 3, top: 3, right: -3, bottom: -3, backgroundColor: 'rgba(0,0,0,0.4)' }} />
      <View
        style={{
          backgroundColor: color ?? K.sumiInk4,
          borderWidth: 3,
          borderColor: K.sumiInk0,
          borderLeftWidth: accent ? 5 : 3,
          borderLeftColor: accent ?? K.sumiInk0,
          padding,
        }}
      >
        {children}
      </View>
    </View>
  );
}

export function PixelBar({ value, color, height = 12 }: { value: number; color?: string; height?: number }) {
  const v = Number.isNaN(value) ? 0 : Math.max(0, Math.min(1, value));
  return (
    <View style={{ height, padding: 2, backgroundColor: K.sumiInk0 }}>
      <View style={{ width: `${v * 100}%`, height: '100%', backgroundColor: color ?? K.springBlue }} />
    </View>
  );
}

export function PixelButton({
  label,
  onPress,
  color,
  textColor,
  dense,
  sound = true,
  style,
}: {
  label: string;
  onPress?: () => void;
  color?: string;
  textColor?: string;
  dense?: boolean;
  /** Toca o clique. Desligue quando a própria ação já tem som. */
  sound?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const enabled = !!onPress;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !enabled }}
      disabled={!enabled}
      onPress={() => {
        if (sound) sfx('click');
        onPress?.();
      }}
      style={({ pressed }) => [
        {
          backgroundColor: enabled ? color ?? K.carpYellow : K.sumiInk5,
          borderWidth: 3,
          borderColor: K.sumiInk0,
          paddingHorizontal: dense ? 8 : 12,
          paddingVertical: dense ? 7 : 11,
          alignSelf: 'flex-start',
          transform: pressed ? [{ translateX: 1 }, { translateY: 1 }] : undefined,
          opacity: pressed ? 0.9 : 1,
        },
        style,
      ]}
    >
      <Text style={T.display(dense ? 7 : 8, enabled ? textColor ?? K.sumiInk0 : K.springViolet1)}>{label.toUpperCase()}</Text>
    </Pressable>
  );
}

/** Botão cinza (ação secundária). */
export const GhostButton = (p: Omit<Parameters<typeof PixelButton>[0], 'color' | 'textColor'>) => (
  <PixelButton {...p} color={K.sumiInk5} textColor={K.fujiWhite} />
);

export function Title({ children, size = 10, color }: { children: ReactNode; size?: number; color?: string }) {
  return <Text style={T.display(size, color)}>{children}</Text>;
}

export function Body({ children, size = 14, color, style }: { children: ReactNode; size?: number; color?: string; style?: any }) {
  return <Text style={[T.body(size, color ?? K.springViolet1), style]}>{children}</Text>;
}

export function Gap({ h = 8, w }: { h?: number; w?: number }) {
  return <View style={{ height: w ? undefined : h, width: w }} />;
}

export function ErrorText({ text }: { text: string | null }) {
  if (!text) return null;
  return <Text style={[T.body(15, K.sakuraPink), { marginTop: 6 }]}>{text}</Text>;
}

export function EmptyBox({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={{ backgroundColor: K.sumiInk0, padding: 16 }}>
      <Text style={T.body(16, K.springViolet1)}>{title}</Text>
      <Gap h={6} />
      <Text style={T.body(14, K.springViolet1)}>{subtitle}</Text>
    </View>
  );
}

/** Pergunta "tem certeza?" no lugar dos botões. */
export function ConfirmBar({ text, yesLabel = 'Sim', onYes, onNo }: { text: string; yesLabel?: string; onYes: () => void; onNo: () => void }) {
  return (
    <View style={{ backgroundColor: K.sumiInk0, padding: 10, gap: 8 }}>
      <Text style={T.body(15)}>{text}</Text>
      <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
        <PixelButton label={yesLabel} color={K.autumnRed} textColor={K.fujiWhite} onPress={onYes} sound={false} />
        <GhostButton label="Não" onPress={onNo} />
      </View>
    </View>
  );
}

export type TextInputRef = ComponentRef<typeof TextInput>;

/** Campo de texto com rótulo em cima. */
export function PixelInput({ label, ref, ...props }: TextInputProps & { label: string; ref?: Ref<TextInputRef> }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={T.body(15, K.springViolet1)}>{label}</Text>
      <TextInput
        ref={ref}
        placeholderTextColor={K.sumiInk6}
        {...props}
        style={[T.body(17), { backgroundColor: K.sumiInk0, paddingHorizontal: 10, paddingVertical: 10 }, props.style]}
      />
    </View>
  );
}

/** Caixinha de marcar: verde com ✓ quando feita. */
export function CheckBox({ done }: { done: boolean }) {
  return (
    <View
      style={{
        width: 22,
        height: 22,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: done ? K.springGreen : K.sumiInk0,
        borderWidth: 2,
        borderColor: done ? K.sumiInk0 : K.springViolet1,
      }}
    >
      {done && <MaterialIcons name="check" size={15} color={K.sumiInk0} />}
    </View>
  );
}

export function Row({ children, style, gap = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}
