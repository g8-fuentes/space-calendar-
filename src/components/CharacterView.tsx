import { useEffect, useRef } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { AuraParticle, characterGrid, feetRow, figureBox, paintAuraBack, paintAuraFront, stepAura } from '../art/characterArt';
import { withAlpha } from '../art/pen';
import { matrixDark, matrixGreen, paintGrid, paintRain } from '../art/pixelArt';
import { Transformation } from '../domain/transformations';
import { ArtCanvas, useTicker } from './Art';

const W = 120, H = 120, SC = 3;
const OX = W / 2 - 13 * SC, OY = H - 4 - (feetRow + 1) * SC;

/**
 * O dev grande, com a aura do nível, num fundo de terminal. [animate] liga a
 * animação (a lista de níveis mostra as figuras paradas, para poupar bateria).
 * [locked]: nível ainda não liberado, aparece inteiro mas apagado.
 */
export function CharacterView({
  form,
  locked = false,
  animate = true,
  style,
}: {
  form: Transformation;
  locked?: boolean;
  animate?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const aura = useRef<AuraParticle[]>([]);
  const box = figureBox(OX, OY, SC);
  useEffect(() => {
    aura.current = [];
  }, [form.index]);
  const tick = useTicker(30, () => stepAura(aura.current, box, form.aura), animate) + (animate ? 0 : 30);
  return (
    <View style={style} accessibilityLabel={`${form.name}${locked ? ', ainda bloqueado' : ''}`}>
      <ArtCanvas
        w={W}
        h={H}
        draw={(pen) => {
          pen.rect(0, 0, W, H, matrixDark);
          paintRain(pen, { x: 0, y: 0, w: W, h: H - 4 }, tick, { density: 0.35, cell: 4, alpha: 110 });
          pen.rect(0, H - 4, W, 4, 0xff1e2030);
          pen.rect(0, H - 4, W, 1, withAlpha(matrixGreen, 160));
          const bob = Math.floor(tick / 20) % 2 === 0 ? 0 : -1;
          const b = figureBox(OX, OY + bob, SC);
          if (locked) pen.layer(0.4);
          pen.oval(W / 2, H - 4, 44, 4, 0x55000000);
          paintAuraBack(pen, b, form, form.aura, aura.current, tick);
          paintGrid(pen, characterGrid(form, tick % 180 < 6, tick), OX, OY + bob, SC);
          paintAuraFront(pen, b, form, form.aura, tick);
          if (locked) pen.restore();
        }}
      />
    </View>
  );
}
