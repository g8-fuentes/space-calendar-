import { MaterialIcons } from '@expo/vector-icons';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PlaceThumb } from '../components/smallArt';
import { Body, Gap, PixelPanel, Title } from '../components/ui';
import { sfx } from '../core/sound';
import { namedPlaces, Place, placeAt } from '../domain/places';
import { setMapOpen, useStats, useStore } from '../store';
import { K, T } from '../theme';

/** Mapa da jornada numa tela própria (aberta pelo botão na tela Explorar). */
export function MapModal() {
  const open = useStore((s) => s.mapOpen);
  if (!open) return null;
  const close = () => {
    sfx('click');
    setMapOpen(false);
  };
  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: K.sumiInk3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: K.sumiInk0, padding: 12, gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={close} hitSlop={10}>
            <MaterialIcons name="arrow-back" size={24} color={K.fujiWhite} />
          </Pressable>
          <Title>MAPA DA JORNADA</Title>
        </View>
        <MapList />
      </SafeAreaView>
    </Modal>
  );
}

/**
 * Uma semana por destino, sem fim. Todos os destinos aparecem com nome e
 * curiosidade; os que ainda não chegaram ficam apagados.
 */
function MapList() {
  const t = useStats();
  const last = Math.max(namedPlaces - 1, t.placeIndex + 3);
  const items: React.ReactNode[] = [];
  let stage: number | null = null;
  for (let i = 0; i <= last; i++) {
    const p = placeAt(i);
    if (p.stage !== stage) {
      stage = p.stage;
      items.push(
        <View key={`s${i}`} style={{ paddingTop: 18, paddingBottom: 8 }}>
          <Title size={11} color={K.carpYellow}>
            {p.region.toUpperCase()}
          </Title>
        </View>,
      );
    }
    items.push(
      <PlaceTile
        key={i}
        place={p}
        reached={i <= t.placeIndex}
        current={i === t.placeIndex}
        next={i === t.placeIndex + 1}
        missing={t.missing}
      />,
    );
  }
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 32 }}>
      <PixelPanel>
        <Body>
          Cada semana o dev entra num destino. Cumpra metade das missões da semana para explorar e, na segunda-feira, você
          entra no próximo: primeiro a sua máquina, depois a rede e a nuvem e, por fim, o fundo da Matrix, sem fim.
        </Body>
      </PixelPanel>
      {items}
    </ScrollView>
  );
}

function PlaceTile({ place, reached, current, next, missing }: { place: Place; reached: boolean; current: boolean; next: boolean; missing: number }) {
  return (
    <View
      style={{
        marginBottom: 8,
        opacity: reached || next ? 1 : 0.55,
        padding: 8,
        backgroundColor: current ? K.waveBlue1 : K.sumiInk4,
        borderWidth: 3,
        borderColor: current ? K.carpYellow : K.sumiInk0,
        flexDirection: 'row',
      }}
    >
      <PlaceThumb place={place} locked={!reached} style={{ width: 84, height: 56 }} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={T.display(6, K.springBlue)}>{`SEMANA ${place.week}`}</Text>
        <Gap h={2} />
        <Text style={T.display(8, reached ? K.fujiWhite : K.springViolet1)}>{place.name.toUpperCase()}</Text>
        <Gap h={4} />
        <Body size={13}>{place.fact}</Body>
        {current && <Body size={13} color={K.carpYellow}>explorando nesta semana</Body>}
        {next && (
          <Body size={13} color={K.carpYellow}>
            {missing === 0
              ? 'Explorado! Na segunda-feira você entra aqui.'
              : `Próximo destino: faltam ${missing} ${missing === 1 ? 'missão' : 'missões'} nesta semana.`}
          </Body>
        )}
        {!reached && !next && <Body size={13} color={K.fujiGray}>🔒 ainda não chegou aqui</Body>}
      </View>
    </View>
  );
}
