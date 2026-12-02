import { StyleProp, View, ViewStyle } from 'react-native';
import { paintLoading, paintPlaceThumb } from '../art/pixelArt';
import { Place } from '../domain/places';
import { Px } from '../theme';
import { withAlpha } from '../art/pen';
import { ArtCanvas, useTicker } from './Art';

/** Miniatura parada de um lugar da jornada. */
export function PlaceThumb({ place, locked, style }: { place: Place; locked?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ opacity: locked ? 0.6 : 1 }, style]}>
      <ArtCanvas w={140} h={84} style={{ width: '100%', height: '100%', aspectRatio: undefined }} draw={(pen) => paintPlaceThumb(pen, place, 140, 84, 0)} />
    </View>
  );
}

/** Terminal compilando, para a tela de carregamento. */
export function LoadingArt({ progress, tick }: { progress: number; tick: number }) {
  return <ArtCanvas w={160} h={90} draw={(pen) => paintLoading(pen, progress, tick)} />;
}

/** Nome da força da chama, para mostrar ao lado dela. */
export function flameLabel(level: number): string {
  if (level <= 0) return 'apagada';
  if (level < 0.25) return 'brasa';
  if (level < 0.5) return 'acesa';
  if (level < 0.8) return 'forte';
  return 'em labareda';
}

const FW = 20, FH = 28;

/**
 * Chama da disciplina em pixel art: cresce com as tarefas concluídas nos
 * últimos dias e vai baixando quando elas param.
 */
export function DisciplineFlame({ level, style }: { level: number; style?: StyleProp<ViewStyle> }) {
  const tick = useTicker(15);
  return (
    <View style={style} accessibilityLabel={`Chama da disciplina ${flameLabel(level)}`}>
      <ArtCanvas
        w={FW}
        h={FH}
        draw={(pen) => {
          const cell = (x: number, y: number, c: number) => pen.raw(x, y, 1.04, 1.04, c);
          const wood = 0xff7a4e2d, woodDark = 0xff4a2f1b;
          for (let x = 3; x < 17; x++) {
            cell(x, FH - 2, x % 2 === 0 ? wood : woodDark);
            cell(x + (x < 10 ? 1 : -1), FH - 1, woodDark);
          }
          const base = FH - 3;
          if (level <= 0) {
            // fumaça subindo da lenha apagada
            for (let i = 0; i < 4; i++) {
              const y = base - ((Math.floor(tick / 2) + i * 4) % 14);
              cell(9 + (i % 2 === 0 ? 0 : 1) + (Math.floor(y / 3) % 2), y, withAlpha(Px.fujiGray, 120 - (base - y) * 7));
            }
            return;
          }
          const height = 3 + level * (FH - 7);
          const half = 2.5 + level * 6.5;
          const layers: [number, number][] = [
            [1, Px.autumnRed],
            [0.8, Px.surimiOrange],
            [0.55, Px.carpYellow],
            ...(level > 0.6 ? ([[0.3, 0xfffff4d6]] as [number, number][]) : []),
          ];
          for (const [k, color] of layers) {
            const hw = half * k, hh = height * (k === 1 ? 1 : k + 0.1);
            for (let dx = -Math.floor(hw); dx <= Math.floor(hw); dx++) {
              const shape = 1 - Math.pow(Math.abs(dx) / (hw + 0.5), 1.6);
              const flicker = 0.8 + 0.2 * Math.sin(tick * 0.55 + dx * 1.9 + k * 3);
              const colH = Math.round(hh * shape * flicker);
              for (let y = 0; y < colH; y++) cell(10 + dx, base - y, color);
            }
          }
          // faíscas
          const sparks = Math.round(level * 6);
          for (let i = 0; i < sparks; i++) {
            const life = (tick + i * 7) % 18;
            const x = 10 + ((i * 5) % 9) - 4 + Math.floor(life / 6) * (i % 2 === 0 ? 1 : -1);
            cell(x, base - height - life * 0.6, withAlpha(i % 2 === 0 ? Px.carpYellow : Px.surimiOrange, 255 - life * 12));
          }
        }}
      />
    </View>
  );
}
