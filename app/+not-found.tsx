import { Redirect } from 'expo-router';

/** A link to a screen this version doesn't have opens the app at the start. */
export default function NotFound() {
  return <Redirect href="/" />;
}
