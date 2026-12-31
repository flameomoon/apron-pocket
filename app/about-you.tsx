import { useRef, useState } from 'react';
import { Keyboard, View } from 'react-native';
import { tidy } from '../src/data/sections';
import { PERSON_NAME_MAX } from '../src/data/types';
import { useSession, useTask } from '../src/session';
import { PhotoSheet } from '../src/ui/dish-photo';
import { Face } from '../src/ui/face';
import { Button, Field, goBack, Notice, Screen } from '../src/ui/kit';
import { words } from '../src/ui/words';

export default function AboutYou() {
  const { backend, refresh, ...session } = useSession();
  const person = session.person!;
  const { busy, problem, run } = useTask();
  const [name, setName] = useState(person.name);
  const [photo, setPhoto] = useState(person.photo);
  const [picking, setPicking] = useState(false);
  const saved = useRef(person).current;
  const changed = tidy(name) !== saved.name || photo !== saved.photo;
  const save = () => run(async () => {
    if (changed) {
      await backend.changeMe({ name, photo });
      await refresh();
    }
    goBack('/settings');
  });
  return (
    <>
      <Screen
        title="About you" back={() => goBack('/settings')} tab={saved.name && saved.name.length <= 20 ? saved.name : 'You'}
        footer={
          <>
            {problem && <Notice>{words[problem]}</Notice>}
            <Button label={busy ? 'Saving…' : 'Save'} disabled={!tidy(name)} busy={busy} onPress={save} />
          </>
        }
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <Face name={name} photo={photo} size={92} />
          <View style={{ flex: 1 }}>
            <Button kind="quiet" label={photo ? 'Change photo' : 'Upload a photo'} onPress={() => { Keyboard.dismiss(); setPicking(true); }} />
          </View>
        </View>
        <Field label="Your name" value={name} onChangeText={setName} autoComplete="name" textContentType="name" maxLength={PERSON_NAME_MAX} />
      </Screen>
      {picking && <PhotoSheet title="Your photo" shape="round" photo={photo} onChange={setPhoto} onClose={() => setPicking(false)} />}
    </>
  );
}
