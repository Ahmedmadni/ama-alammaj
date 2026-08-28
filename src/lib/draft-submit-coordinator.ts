/**
 * Serializes opportunistic draft saves and gives final submission an atomic
 * cutoff: saves already in flight finish first; saves requested after cutoff
 * are ignored until a failed submission explicitly resumes autosave.
 */
export function createDraftSubmitCoordinator() {
  let submissionStarted = false;
  let saveQueue: Promise<void> = Promise.resolve();

  return {
    queueSave(task: () => Promise<void>): Promise<void> {
      if (submissionStarted) return Promise.resolve();
      const queued = saveQueue.then(task, task);
      saveQueue = queued.catch(() => undefined);
      return queued;
    },

    async beginSubmission(): Promise<boolean> {
      if (submissionStarted) return false;
      submissionStarted = true;
      await saveQueue;
      return true;
    },

    resumeAutosave(): void {
      submissionStarted = false;
    },
  };
}
