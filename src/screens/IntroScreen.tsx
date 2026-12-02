import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExploreScene } from '../components/ExploreScene';
import { Body, ErrorText, Gap, PixelButton, PixelInput, PixelPanel } from '../components/ui';
import { sfx } from '../core/sound';
import { placeAt } from '../domain/places';
import { exportHelp, importCalendar } from '../importFlow';
import { useStore } from '../store';
import { K, T } from '../theme';

/** Primeira tela: nome e a agenda (.ics ou .ical). */
export function IntroScreen() {
  const [name, setName] = useState(useStore.getState().game.name);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const start = async () => {
    const n = name.trim();
    if (!n) {
      setError('Escreva o nome do personagem antes de continuar.');
      sfx('error');
      return;
    }
    setError(null);
    setBusy(true);
    const err = await importCalendar(n);
    setBusy(false);
    setError(err);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: K.sumiInk3 }}>
      <ScrollView contentContainerStyle={{ padding: 16, alignItems: 'center' }} keyboardShouldPersistTaps="handled">
        <View style={{ width: '100%', maxWidth: 520 }}>
          <Text style={[T.display(16, K.carpYellow), { textAlign: 'center' }]}>DEV ROUTINE</Text>
          <Gap h={4} />
          <Text style={[T.body(16, K.springViolet1), { textAlign: 'center' }]}>
            Sua agenda vira uma jornada no terminal, e você é o dev subindo de nível dentro da Matrix.
          </Text>
          <Gap h={14} />
          <PixelPanel padding={0}>
            <ExploreScene placeOverride={placeAt(0)} />
          </PixelPanel>
          <Gap h={16} />
          <PixelPanel>
            <PixelInput label="Seu nome" placeholder="Ex.: Gui" value={name} onChangeText={setName} maxLength={24} onSubmitEditing={start} />
            <Gap h={10} />
            <PixelButton label="Importar agenda (.ics ou .ical)" onPress={busy ? undefined : start} />
            <ErrorText text={error} />
            <Gap h={14} />
            <View style={{ backgroundColor: K.sumiInk0, padding: 12 }}>
              <Body>
                {`${exportHelp}\n\nCada evento com horário vira uma missão semanal.\n\nCada semana o dev entra num destino novo: começa na pasta ~ da sua máquina, passa pela rede e pela nuvem e termina dentro da Matrix, sem fim. Cumpra metade das missões da semana para explorar o destino e entrar no próximo na segunda-feira.\n\nTudo fica salvo só neste celular.`}
              </Body>
            </View>
          </PixelPanel>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
