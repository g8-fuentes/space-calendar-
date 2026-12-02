import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { sfx } from './core/sound';
import { ymd } from './core/week';
import { parseCalendar, toMissions } from './domain/calendarImport';
import { GameRules } from './domain/rules';
import { apply, notify, runLoading } from './store';

/** Lê o arquivo escolhido como texto. null = cancelou. */
async function pickTextFile(): Promise<{ name: string; text: string } | null> {
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true, multiple: false });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  const text = await new File(a.uri).text();
  return { name: a.name ?? 'agenda.ics', text };
}

/**
 * Importa uma agenda .ics/.ical: escolher o arquivo, tela de carregamento,
 * trocar as missões e avisar o resultado. Com [heroName], conclui a tela
 * inicial. Devolve o erro, se houver. O arquivo é lido só no celular.
 */
export async function importCalendar(heroName?: string): Promise<string | null> {
  let picked: { name: string; text: string } | null;
  try {
    picked = await pickTextFile();
  } catch {
    sfx('error');
    return 'Não consegui ler esse arquivo. Tente exportar a agenda de novo.';
  }
  if (!picked) return null;
  const now = new Date();
  const result = parseCalendar(picked.name, picked.text, now);
  const missions = toMissions(result.events);
  const name = picked.name.length > 22 ? `${picked.name.slice(0, 22)}…` : picked.name;
  sfx('launch');
  await runLoading(`LENDO ${name.toUpperCase()}`, 2400);
  if (result.error || missions.length === 0) {
    sfx('error');
    return result.error ?? 'Nenhum evento com horário foi encontrado nessa agenda.';
  }
  apply((s) => {
    if (heroName != null) {
      s.name = heroName.trim() || 'Dev';
      s.onboarded = true;
      s.startDate = ymd(now);
    }
    GameRules.importMissions(s, missions);
  });
  sfx('save');
  const slots = missions.reduce((a, m) => a + m.days.length, 0);
  const info = result.info;
  const skipped = [
    info.skippedAllDay > 0 ? `${info.skippedAllDay} de dia inteiro` : null,
    info.skippedOld > 0 ? `${info.skippedOld} antigos` : null,
    info.skippedOther > 0 ? `${info.skippedOther} sem horário` : null,
  ].filter(Boolean);
  notify([
    {
      title: 'AGENDA CARREGADA!',
      text:
        `${missions.length} eventos viraram ${slots} missões por semana.` +
        (skipped.length ? ` Ignorei ${skipped.join(', ')}.` : '') +
        ' Marque cada missão concluída para levar o personagem mais longe.',
      sound: 'none',
    },
  ]);
  return null;
}

/** Passo a passo para tirar o arquivo .ics do Google Agenda. */
export const exportHelp =
  'No computador, abra calendar.google.com, vá em Configurações > Importar e exportar > Exportar. ' +
  'Vem um .zip: descompacte e mande o arquivo .ics da sua agenda para o celular.';
