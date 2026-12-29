import { Button, goBack, Screen, Text, Title } from '../src/ui/kit';

/** Holds the plus button's place until recipes are built. */
export default function Add() {
  return (
    <Screen title="Add a recipe" back={() => goBack('/kitchen')} tab="Coming next" footer={<Button label="Back to our recipes" onPress={() => goBack('/kitchen')} />}>
      <Title>Recipes are the next step.</Title>
      <Text size={18}>This version covers signing in, naming your kitchen and setting up sections.</Text>
    </Screen>
  );
}
