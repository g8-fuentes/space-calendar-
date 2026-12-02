import { useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';
import { Body, ConfirmBar, ErrorText, Gap, GhostButton, PixelButton, PixelInput, PixelPanel, Title } from '../components/ui';
import { requestAlertPermission } from '../core/alerts';
import { sfx } from '../core/sound';
import { exportHelp, importCalendar } from '../importFlow';
import { apply, resetGame, resyncAlerts, showToast, useStore } from '../store';
import { K, T } from '../theme';

export function SettingsScreen() {
  const s = useStore((x) => x.game);
  const [name, setName] = useState(s.name);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingTop: 16, paddingBottom: 32, gap: 14 }} keyboardShouldPersistTaps="handled">
      <PixelPanel>
        <Title>AGENDA</Title>
        <Gap h={6} />
        <Text style={T.body(15)}>
          {s.missions.length ? `${s.missions.length} eventos da agenda viram missões toda semana.` : 'Nenhuma agenda importada ainda.'}
        </Text>
        <Gap h={6} />
        <Body>{exportHelp}</Body>
        <Gap h={10} />
        <PixelButton
          label={s.missions.length ? 'Importar agenda atualizada' : 'Importar agenda (.ics ou .ical)'}
          onPress={async () => setImportError(await importCalendar())}
        />
        <ErrorText text={importError} />
        <Gap h={6} />
        <Body size={13}>O progresso da exploração continua ao trocar a agenda.</Body>
      </PixelPanel>

      <PixelPanel>
        <SwitchRow
          title="TEMA CLARO"
          subtitle="Fundo claro em vez do terminal escuro."
          value={s.light}
          onChange={(v) => {
            sfx('click');
            apply((g) => {
              g.light = v;
            });
          }}
        />
        <SwitchRow
          title="MÚSICA ELETRÔNICA"
          subtitle="Batidas instrumentais enquanto o app está aberto."
          value={s.music}
          onChange={(v) => {
            sfx('click');
            apply((g) => {
              g.music = v;
            });
          }}
        />
        <SwitchRow
          title="EFEITOS SONOROS"
          value={s.sound}
          onChange={(v) => {
            apply((g) => {
              g.sound = v;
            });
            if (v) sfx('click');
          }}
        />
        <SwitchRow
          title="NOTIFICAÇÕES"
          subtitle="Avisa no celular quando cada missão começa."
          value={s.alerts}
          onChange={async (v) => {
            sfx('click');
            apply((g) => {
              g.alerts = v;
            });
            if (v) {
              const ok = await requestAlertPermission();
              if (ok) resyncAlerts();
              else showToast('Libere as notificações do app nas configurações do celular.');
            }
          }}
        />
      </PixelPanel>

      <PixelPanel>
        <Title>PERSONAGEM</Title>
        <Gap h={12} />
        <PixelInput label="Nome" value={name} onChangeText={setName} maxLength={24} />
        <Gap h={8} />
        <PixelButton
          label="Salvar nome"
          sound={false}
          onPress={() => {
            const n = name.trim();
            if (!n) return;
            apply((g) => {
              g.name = n;
            });
            sfx('save');
            showToast('Nome salvo');
          }}
        />
        <Gap h={16} />
        {!confirmReset ? (
          <GhostButton label="Recomeçar a exploração" onPress={() => setConfirmReset(true)} />
        ) : (
          <ConfirmBar
            text="Apagar agenda e progresso e voltar para o começo?"
            yesLabel="Recomeçar"
            onNo={() => setConfirmReset(false)}
            onYes={async () => {
              setConfirmReset(false);
              sfx('delete');
              await resetGame();
            }}
          />
        )}
      </PixelPanel>

      <PixelPanel>
        <Title>SEUS DADOS</Title>
        <Gap h={6} />
        <Body>
          Tudo fica salvo só neste celular: agenda, missões marcadas, tarefas e progresso. O app não tem conta, nuvem nem
          sincronização. Se desinstalar o app, os dados são apagados junto.
        </Body>
      </PixelPanel>
    </ScrollView>
  );
}

function SwitchRow({ title, subtitle, value, onChange }: { title: string; subtitle?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 6 }}>
      <View style={{ flex: 1 }}>
        <Text style={T.display(8)}>{title}</Text>
        {subtitle ? <Body size={13}>{subtitle}</Body> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: K.waveBlue2, false: K.sumiInk5 }}
        thumbColor={value ? K.carpYellow : K.springViolet1}
      />
    </View>
  );
}
