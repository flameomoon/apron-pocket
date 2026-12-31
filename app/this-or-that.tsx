import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import { choose, deal, inPocket, pullTwoMore, seenBy, type Side } from '../src/data/deciding';
import type { Decision, Kitchen, Member } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { otherCook, PocketScreen, sawDinner, useDecision, type Who } from '../src/ui/deciding';
import { Button, goBack, Screen, Text } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function ThisOrThat() {
  const { one } = useLocalSearchParams<{ one?: string }>();
  const kitchen = useSession().kitchen!;
  return one ? <OnePhone kitchen={kitchen} /> : <TwoPhones kitchen={kitchen} />;
}

/** The id of a choice made on one phone. It's never saved. */
const HERE = 'here';
const back = () => goBack('/kitchen');

function OnePhone({ kitchen }: { kitchen: Kitchen }) {
  const { quick, sections } = useLocalSearchParams<{ quick?: string; sections?: string }>();
  const { backend, person } = useSession();
  const [table, setTable] = useState(() => {
    const recipes = inPocket(kitchen, { quick: !!quick, sectionIds: sections?.split(',') });
    return recipes.length > 1 ? deal(HERE, person!.id, recipes) : null;
  });
  const [side, setSide] = useState<Side>('first');
  const [passing, setPassing] = useState(false);
  const [cooks, setCooks] = useState<Member[]>([]);
  useEffect(() => { backend.people(kitchen.id).then((all) => setCooks(all.filter((p) => p.role === 'cook' && p.id !== person!.id)), () => {}); }, [backend, kitchen.id, person]);
  if (!table) return <Over />;

  const other = cooks.length === 1 ? cooks[0]!.name : null;
  const d = seenBy(table, 'first');
  const line = passing ? `Got it, and it’s hidden. ${other ? `Pass the phone to ${other}.` : 'Now pass the phone.'}`
    : side === 'second' ? (other ? `Your turn, ${other}.` : 'Your turn.')
    : table.swapped ? `Two new ones are out. ${person!.name || 'One of you'} goes first.` : `${person!.name || 'One of you'} goes first. ${other ? `${other} won’t see it.` : 'Your choice stays hidden.'}`;
  const pick = (id: string) => { setTable(choose(table, side, id)); if (side === 'first') setPassing(true); };
  const neither = () => { setTable(pullTwoMore(table, side)); setSide('first'); };
  return (
    <Choosing
      // The first choice stays hidden until the second one is in.
      kitchen={kitchen} decision={d.kept === null ? { ...d, mine: null } : d} other={other} live line={line} passing={passing} onPick={passing ? undefined : pick} onNeither={d.more && !passing ? neither : undefined}
      action={passing ? <Button label={other ? `I’m ${other}` : 'I have the phone'} onPress={() => { setPassing(false); setSide('second'); }} /> : undefined}
    />
  );
}

function TwoPhones({ kitchen }: { kitchen: Kitchen }) {
  const { backend, person, refresh } = useSession();
  const { decision: d, cooks = [], ready, failed, look } = useDecision(2000);
  const { busy, problem, run } = useTask();
  const [helping, setHelping] = useState(false);
  const live = useRef(false);
  const missing = !!d && d.cards.some((id) => !kitchen.recipes.some((r) => r.id === id));
  const [fetched, setFetched] = useState('');
  // The other cook may have added a recipe since this phone last looked.
  const cardKey = d?.cards.join() ?? '';
  useEffect(() => { if (missing && fetched !== cardKey) refresh().catch(() => {}).finally(() => setFetched(cardKey)); }, [missing, fetched, cardKey, refresh]);
  if (d && d.kept === null) live.current = true;

  if (!ready || (missing && fetched !== cardKey)) return <Screen title="This or that?" back={back} tab="One moment"><Text size={18}>{failed ? words.offline : 'Reaching into the pocket…'}</Text></Screen>;
  if (!d || missing) return <Over />;

  const act = (task: () => Promise<void>) => run(async () => { await task(); await look(); });
  const other = otherCook(d, person!.id, cooks);
  const mine = d.startedBy === person!.id;
  const [a, b] = d.cards.map((id) => kitchen.recipes.find((r) => r.id === id)!);
  const waiting = d.mine !== null || d.either;

  if (!mine && !waiting && !helping && d.kept === null) {
    return (
      <PocketScreen kitchen={kitchen} title={`${other ?? 'Someone'} can’t decide.`} hint="Two dinners are out of the pocket. Which would you rather eat?" cards={[{ recipe: a!, by: [], at: 'rest' }, { recipe: b!, by: [], at: 'rest' }]} line={problem ? words[problem] : undefined}>
        <Button label="Help choose" onPress={() => setHelping(true)} />
        <Button kind="quiet" label="I’m happy with either" busy={busy} onPress={() => act(() => backend.chooseDinner(d.id, null))} />
      </PocketScreen>
    );
  }
  const them = other ?? 'the other cook';
  const line = problem ? words[problem]
    : d.either ? `Happy with either. Waiting for ${them}.`
    : waiting ? `Good choice. Waiting for ${them}.`
    : d.swapped ? 'Two new ones are out. Choose again.'
    : mine && !d.joinedBy ? `${other ?? 'Another cook'} can help from “Our recipes” on their phone.`
    : `${other ?? 'The other cook'} is choosing too.`;
  return (
    <Choosing
      kitchen={kitchen} decision={d} other={other} live={live.current} line={line}
      onPick={waiting || busy ? undefined : (id) => act(() => backend.chooseDinner(d.id, id))}
      onNeither={d.more && !waiting ? () => act(() => backend.pullTwoMore(d.id)) : undefined}
      action={waiting && mine ? <Button kind="quiet" label="Stop waiting" busy={busy} onPress={() => run(async () => { await backend.stopDeciding(d.id); back(); })} /> : undefined}
    />
  );
}

/** The two cards, then the result for a moment, then dinner. `live` is false when dinner was settled before this screen opened. */
function Choosing({ kitchen, decision: d, other, live, line, passing, onPick, onNeither, action }: {
  kitchen: Kitchen; decision: Decision; other: string | null; live: boolean; line: string; /** The phone is on its way to the other cook, so the cards are put away. */ passing?: boolean; onPick?: (id: string) => void; onNeither?: () => void; action?: React.ReactNode;
}) {
  const { person } = useSession();
  const [done, setDone] = useState(!live);
  const [a, b] = d.cards.map((id) => kitchen.recipes.find((r) => r.id === id)!);
  const kept = d.kept === null ? null : [a, b][d.kept]!;
  const agreed = d.mine === d.theirs;
  const result = kept && (agreed ? `You both want ${kept.name}.` : `You split. The pocket kept ${kept.name}.`);
  const said = result ?? line;

  // iPhone doesn't read changing text by itself.
  useEffect(() => { if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(said); }, [said]);
  useEffect(() => {
    if (!result || done) return;
    let on = true;
    const finish = () => { if (on) setDone(true); };
    let timer: ReturnType<typeof setTimeout>;
    let heard: { remove(): void } | undefined;
    // The web can't tell, and always answers yes.
    (Platform.OS === 'web' ? Promise.resolve(false) : AccessibilityInfo.isScreenReaderEnabled().catch(() => false)).then((reading) => {
      if (!on) return;
      // VoiceOver gets to finish the sentence first.
      if (reading && Platform.OS === 'ios') heard = AccessibilityInfo.addEventListener('announcementFinished', finish);
      timer = setTimeout(finish, reading ? 8000 : 1800);
    });
    return () => { on = false; clearTimeout(timer); heard?.remove(); };
  }, [result, done]);
  useEffect(() => { if (kept && done && d.id !== HERE) sawDinner(person!.id, d.id); }, [kept, done, d.id, person]);

  if (!a || !b) return <Over />;
  if (kept && done) {
    return (
      <PocketScreen kitchen={kitchen} title="Dinner’s in your pocket." dinner={kept} line={agreed ? 'You both picked it.' : 'You split, so the pocket picked.'}>
        <Button label="Start cooking" onPress={() => { router.dismissTo('/kitchen'); router.push({ pathname: '/recipe', params: { id: kept.id } }); }} />
        <Button kind="quiet" label="Back to our recipes" onPress={() => router.dismissTo('/kitchen')} />
      </PocketScreen>
    );
  }
  const me: Who = { name: person!.name, photo: person!.photo };
  const card = (recipe: typeof a, n: number) => ({
    recipe, by: kept && other ? [...(d.mine === n ? [me] : []), ...(d.theirs === n ? [{ name: other!, photo: null }] : [])] : [],
    at: passing ? 'gone' as const : d.kept === null ? (d.mine === n ? 'up' as const : 'rest' as const) : d.kept === n ? 'up' as const : 'tucked' as const,
  });
  return (
    <PocketScreen kitchen={kitchen} title={passing ? 'Pass the phone' : 'This or that?'} back={back} hint={onPick && !kept ? 'Tap the one you’d rather eat.' : undefined} cards={[card(a, 0), card(b, 1)]} passTo={passing ? (other ? { name: other, photo: null } : null) : undefined} onPick={kept ? undefined : onPick} line={said}>
      {!kept && (action ?? (onNeither && <Button kind="quiet" label="Neither, pull two more" onPress={onNeither} />))}
    </PocketScreen>
  );
}

function Over() {
  return (
    <Screen title="This or that?" back={back} tab="Put away" footer={<Button label="Back to our recipes" onPress={() => router.dismissTo('/kitchen')} />}>
      <Text size={18}>This choice was put away, or one of its recipes was removed. You can start a new one any time.</Text>
    </Screen>
  );
}
