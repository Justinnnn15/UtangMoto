// reloadOnFocus.ts — the "reload when the screen comes back into view"
// step, used with useFocusEffect:
//
//   useFocusEffect(useCallback(() => reloadOnFocus(load, onLoaded, onError), [db]));
//
// Every time the screen gets focus it loads fresh data from the database.
// The function it returns runs when the screen loses focus; after that, a
// load that finishes late is ignored, so an old result can never replace
// a newer one.

export function reloadOnFocus<T>(
  load: () => Promise<T>,
  onLoaded: (result: T) => void,
  onError: (error: unknown) => void,
): () => void {
  let stillFocused = true;
  load().then(
    (result) => {
      if (stillFocused) {
        onLoaded(result);
      }
    },
    (error: unknown) => {
      if (stillFocused) {
        onError(error);
      }
    },
  );
  return () => {
    stillFocused = false;
  };
}
