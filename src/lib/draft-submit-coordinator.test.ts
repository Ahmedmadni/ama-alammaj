import { describe, expect, it } from "bun:test";
import { createDraftSubmitCoordinator } from "./draft-submit-coordinator";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

describe("draft submit coordinator", () => {
  it("waits for an in-flight autosave before allowing final submission", async () => {
    const coordinator = createDraftSubmitCoordinator();
    const save = deferred();
    const events: string[] = [];
    void coordinator.queueSave(async () => {
      events.push("save-start");
      await save.promise;
      events.push("save-end");
    });
    await Promise.resolve();

    const begin = coordinator.beginSubmission().then((started) => {
      events.push("submit-ready");
      return started;
    });
    await Promise.resolve();
    expect(events).toEqual(["save-start"]);

    save.resolve();
    expect(await begin).toBe(true);
    expect(events).toEqual(["save-start", "save-end", "submit-ready"]);
  });

  it("suppresses blur/pagehide autosaves after final submission begins", async () => {
    const coordinator = createDraftSubmitCoordinator();
    expect(await coordinator.beginSubmission()).toBe(true);
    let saves = 0;
    await coordinator.queueSave(async () => {
      saves += 1;
    });
    expect(saves).toBe(0);
    expect(await coordinator.beginSubmission()).toBe(false);
  });

  it("allows autosave again only when an actual submit failure resumes it", async () => {
    const coordinator = createDraftSubmitCoordinator();
    await coordinator.beginSubmission();
    coordinator.resumeAutosave();
    let saved = false;
    await coordinator.queueSave(async () => {
      saved = true;
    });
    expect(saved).toBe(true);
  });
});
