export function createAutosave({ write, getContent, canAutoSave, onSaved, onError, onSaving = () => {}, onSaveEnd = () => {}, enabled = true, delay = 5000, timers = globalThis }) {
  let dirty = false;
  let revision = 0;
  let paused = false;
  let timer = null;
  let pending = Promise.resolve();

  function cancelTimer() {
    if (timer !== null) timers.clearTimeout(timer);
    timer = null;
  }

  function schedule() {
    if (timer !== null || paused || !enabled || !dirty || !canAutoSave()) return;
    timer = timers.setTimeout(() => {
      timer = null;
      void save({ automatic: true });
    }, delay);
  }

  function markChanged() {
    revision++;
    dirty = true;
    cancelTimer();
    schedule();
  }

  function markClean() {
    revision++;
    dirty = false;
    cancelTimer();
  }

  function save({ automatic = false, saveAs = false } = {}) {
    if (!automatic) cancelTimer();
    const operation = pending.then(async () => {
      if (automatic && (paused || !enabled || !dirty || !canAutoSave())) return;
      let started = false;
      try {
        const content = getContent();
        const savedRevision = revision;
        started = true;
        onSaving();
        const result = await write(content, saveAs);
        if (!result?.name) return;
        if (revision === savedRevision) dirty = false;
        onSaved(result, dirty, automatic);
        if (dirty) schedule();
        return result;
      } catch (error) {
        onError(error);
      } finally {
        if (started) onSaveEnd();
      }
    });
    pending = operation.catch(() => {});
    return operation;
  }

  return {
    get dirty() { return dirty; },
    setEnabled(value) {
      enabled = value;
      cancelTimer();
      schedule();
    },
    markChanged,
    markClean,
    save,
    pause() { paused = true; cancelTimer(); },
    resume() { paused = false; schedule(); },
    idle() { return pending; }
  };
}
