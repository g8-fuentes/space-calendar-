import { MaterialIcons } from '@expo/vector-icons';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { CharacterView } from '../components/CharacterView';
import { DisciplineFlame, flameLabel } from '../components/smallArt';
import { Body, CheckBox, Gap, GhostButton, PixelBar, PixelButton, PixelInput, PixelPanel, Row, TextInputRef, Title } from '../components/ui';
import { sfx } from '../core/sound';
import { ymd } from '../core/week';
import { Category } from '../domain/catalog';
import { Todo } from '../domain/gameState';
import { GameRules } from '../domain/rules';
import { todoPoints } from '../domain/stats';
import { namedTransformations, Quote, Transformation, transformationAt } from '../domain/transformations';
import { apply, showToast, useStats, useStore } from '../store';
import { ink, K, T } from '../theme';

/** Personagem: o nível atual, os atributos, a Disciplina (chama e tarefas do dia) e todos os níveis. */
export function CharacterScreen() {
  const t = useStats();
  const name = useStore((s) => s.game.name);
  const form = t.form, next = t.nextForm;
  const top = Math.max(1, ...Object.values(t.attributes));
  const last = Math.max(namedTransformations - 1, t.formIndex + 2);
  const levels: number[] = [];
  for (let i = 0; i <= last; i++) levels.push(i);
  return (
    <ScrollView contentContainerStyle={{ padding: 12, paddingTop: 16, paddingBottom: 32, gap: 14 }}>
      <PixelPanel padding={0}>
        <CharacterView form={form} />
        <View style={{ padding: 14 }}>
          <Body>{(name || 'Personagem').toUpperCase()}</Body>
          <Title size={13} color={K.carpYellow}>
            {form.title.toUpperCase()}
          </Title>
          <Gap h={4} />
          <Text style={T.body(15)}>{form.description}</Text>
          <Gap h={8} />
          <QuoteText quote={form.quote} size={15} />
          <Gap h={12} />
          <Row>
            <View style={{ flex: 1 }}>
              <Title size={8} color={K.springViolet1}>
                PONTOS TOTAIS
              </Title>
            </View>
            <Title size={11}>{t.power}</Title>
          </Row>
          <Gap h={10} />
          <Title size={8}>{`PRÓXIMO: ${next.title.toUpperCase()}`}</Title>
          <Gap h={6} />
          <PixelBar value={t.formProgress} color={K.carpYellow} height={14} />
          <Gap h={4} />
          <Body color={K.carpYellow}>
            {`Faltam ${t.powerMissing} ${t.powerMissing === 1 ? 'ponto' : 'pontos'} (${t.power}/${next.power})`}
          </Body>
          <Gap h={8} />
          <Body size={13}>
            A cada nível o dev sobe dentro da Matrix: roupa, acessórios e aura novos e uma frase de quem vive de código. Os
            níveis não têm fim.
          </Body>
        </View>
      </PixelPanel>

      <PixelPanel>
        <Title>ATRIBUTOS</Title>
        <Gap h={4} />
        <Body size={13}>
          Só aparecem os atributos das suas missões. Cada missão concluída dá pontos ao atributo da categoria dela: 1 ponto a
          cada 10 minutos, de 3 a 24. Cada tarefa do dia concluída dá 4 pontos de Disciplina.
        </Body>
        <Gap h={12} />
        {t.shown.length === 0 ? (
          <Text style={T.body(14)}>Importe a agenda: os atributos aparecem conforme as categorias das suas missões.</Text>
        ) : (
          t.shown.map((c) => <AttributeRow key={c.key} category={c} points={t.attributes[c.key] ?? 0} top={top} />)
        )}
      </PixelPanel>

      <DisciplineSection />

      <PixelPanel>
        <Title>NÍVEIS DO DEV</Title>
        <Gap h={4} />
        <Body size={13}>Todos os níveis aparecem; os que faltam ficam apagados até você chegar lá.</Body>
        <Gap h={10} />
        {levels.map((i) => (
          <FormTile
            key={i}
            form={transformationAt(i)}
            reached={i <= t.formIndex}
            current={i === t.formIndex}
            next={i === t.formIndex + 1}
            missing={t.powerMissing}
          />
        ))}
      </PixelPanel>
    </ScrollView>
  );
}

function AttributeRow({ category, points, top }: { category: Category; points: number; top: number }) {
  const color = ink(category.color);
  return (
    <Row style={{ marginBottom: 8 }} gap={8}>
      <View style={{ width: 10, height: 10, backgroundColor: color }} />
      <Text style={[T.display(7), { width: 112 }]}>{category.name.toUpperCase()}</Text>
      <View style={{ flex: 1 }}>
        <PixelBar value={points / top} color={color} height={12} />
      </View>
      <Text style={[T.body(15, color), { width: 48, textAlign: 'right' }]}>{points}</Text>
    </Row>
  );
}

function FormTile({ form, reached, current, next, missing }: { form: Transformation; reached: boolean; current: boolean; next: boolean; missing: number }) {
  return (
    <View
      style={{
        marginBottom: 8,
        opacity: reached ? 1 : 0.75,
        padding: 8,
        flexDirection: 'row',
        backgroundColor: current ? K.waveBlue1 : K.sumiInk5,
        borderWidth: 3,
        borderColor: current ? K.carpYellow : K.sumiInk0,
      }}
    >
      <CharacterView form={form} locked={!reached} animate={false} style={{ width: 72 }} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={T.display(8, reached ? K.fujiWhite : K.springViolet1)}>{form.title.toUpperCase()}</Text>
        <Gap h={4} />
        <Body size={13}>{form.description}</Body>
        <Gap h={4} />
        <QuoteText quote={form.quote} size={13} />
        {current && <Body size={13} color={K.carpYellow}>nível atual</Body>}
        {reached && !current && <Body size={13} color={K.springGreen}>✓ liberado</Body>}
        {next && <Body size={13} color={K.carpYellow}>{`🔒 faltam ${missing} ${missing === 1 ? 'ponto' : 'pontos'}`}</Body>}
        {!reached && !next && <Body size={13} color={K.fujiGray}>{`🔒 libera com ${form.power} pontos`}</Body>}
      </View>
    </View>
  );
}

/** Frase do nível, com o autor embaixo. */
function QuoteText({ quote, size }: { quote: Quote; size: number }) {
  return (
    <Text>
      <Text style={T.body(size, K.fujiWhite)}>{`"${quote.text}"\n`}</Text>
      <Text style={T.body(size - 2, K.springBlue)}>{`— ${quote.author}`}</Text>
    </Text>
  );
}

/**
 * Disciplina: a chama e as tarefas do dia (anotar, editar, excluir e marcar).
 * Cada tarefa concluída dá pontos de Disciplina e alimenta a chama.
 */
function DisciplineSection() {
  const s = useStore((x) => x.game);
  const t = useStats();
  const [text, setText] = useState('');
  const input = useRef<TextInputRef>(null);
  const [editing, setEditing] = useState<Todo | null>(null);
  const today = ymd(new Date());
  const pending = s.todos.filter((x) => x.doneAt == null);
  // concluídas de outros dias somem da lista (os pontos continuam)
  const doneToday = s.todos
    .filter((x) => x.doneAt != null && ymd(new Date(x.doneAt)) === today)
    .sort((a, b) => (b.doneAt ?? 0) - (a.doneAt ?? 0));
  const points = t.attributes.disciplina ?? 0;

  const add = () => {
    const ok = apply((g) => GameRules.addTodo(g, text));
    if (ok) {
      sfx('click');
      setText('');
      input.current?.focus();
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <PixelPanel>
        <Row gap={14}>
          <DisciplineFlame level={t.flame} style={{ width: 86 }} />
          <View style={{ flex: 1 }}>
            <Title color={K.surimiOrange}>DISCIPLINA</Title>
            <Gap h={4} />
            <Title size={12}>{`${points} pontos`}</Title>
            <Gap h={4} />
            <Text style={T.body(16, K.carpYellow)}>{`Chama ${flameLabel(t.flame)}`}</Text>
            <Gap h={6} />
            <Body size={13}>
              {`Cada tarefa concluída dá ${todoPoints} pontos de Disciplina. A chama cresce com as tarefas dos últimos 7 dias e vai baixando se você parar.`}
            </Body>
          </View>
        </Row>
      </PixelPanel>
      <PixelPanel>
        <Title>O QUE FAZER HOJE</Title>
        <Gap h={10} />
        <Row gap={8} style={{ alignItems: 'flex-end' }}>
          <View style={{ flex: 1 }}>
            <PixelInput
              ref={input}
              label="Nova tarefa"
              placeholder="Ex.: pagar a conta de luz"
              value={text}
              onChangeText={setText}
              maxLength={120}
              returnKeyType="done"
              onSubmitEditing={add}
              submitBehavior="submit"
            />
          </View>
          <PixelButton label="Adicionar" sound={false} onPress={add} />
        </Row>
        <Gap h={14} />
        {!pending.length && !doneToday.length && (
          <Body>Nenhuma tarefa ainda. Anote acima o que você precisa fazer hoje.</Body>
        )}
        {pending.map((x) => (
          <TodoRow key={x.id} todo={x} onEdit={() => setEditing(x)} />
        ))}
        {doneToday.length > 0 && (
          <>
            <Gap h={8} />
            <Title size={7} color={K.springViolet1}>
              CONCLUÍDAS HOJE
            </Title>
            <Gap h={6} />
            {doneToday.map((x) => (
              <TodoRow key={x.id} todo={x} onEdit={() => setEditing(x)} />
            ))}
          </>
        )}
      </PixelPanel>
      {editing && <EditTodo todo={editing} onClose={() => setEditing(null)} />}
    </View>
  );
}

function TodoRow({ todo, onEdit }: { todo: Todo; onEdit: () => void }) {
  const done = todo.doneAt != null;
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={todo.text}
      onPress={() => {
        const marked = apply((g) => GameRules.toggleTodo(g, todo.id, new Date()));
        if (marked) {
          sfx('done');
          showToast(`+${todoPoints} Disciplina`);
        } else sfx('undo');
      }}
      style={({ pressed }) => ({
        marginBottom: 8,
        backgroundColor: pressed ? K.waveBlue2 : K.sumiInk5,
        borderLeftWidth: 4,
        borderLeftColor: K.surimiOrange,
        paddingLeft: 10,
        paddingVertical: 4,
        flexDirection: 'row',
        alignItems: 'center',
      })}
    >
      <CheckBox done={done} />
      <Text style={[T.body(17), { flex: 1, marginLeft: 12, opacity: done ? 0.6 : 1 }, done && { textDecorationLine: 'line-through' }]}>
        {todo.text}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Editar" onPress={onEdit} style={{ padding: 10 }} hitSlop={4}>
        <MaterialIcons name="edit" size={20} color={K.springViolet1} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Excluir"
        onPress={() => {
          apply((g) => GameRules.deleteTodo(g, todo.id));
          sfx('delete');
        }}
        style={{ padding: 10 }}
        hitSlop={4}
      >
        <MaterialIcons name="delete-outline" size={20} color={K.sakuraPink} />
      </Pressable>
    </Pressable>
  );
}

function EditTodo({ todo, onClose }: { todo: Todo; onClose: () => void }) {
  const [text, setText] = useState(todo.text);
  const save = () => {
    if (text.trim()) {
      apply((g) => GameRules.editTodo(g, todo.id, text));
      sfx('save');
    }
    onClose();
  };
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(22,22,29,0.84)', justifyContent: 'center', padding: 20 }}>
        <View style={{ backgroundColor: K.sumiInk4, borderWidth: 4, borderColor: K.sumiInk0, padding: 20, gap: 14 }}>
          <Title>EDITAR TAREFA</Title>
          <PixelInput label="Tarefa" value={text} onChangeText={setText} autoFocus maxLength={120} onSubmitEditing={save} />
          <Row gap={8} style={{ justifyContent: 'flex-end' }}>
            <GhostButton label="Cancelar" onPress={onClose} />
            <PixelButton label="Salvar" sound={false} onPress={save} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}
