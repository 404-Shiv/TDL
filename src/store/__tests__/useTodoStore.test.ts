// @ts-expect-error Node built-in module without @types/node
import assert from 'node:assert/strict';
// @ts-expect-error Node built-in module without @types/node
import { beforeEach, describe, it, mock } from 'node:test';

const storageMap = new Map<string, string>();

mock.module('@react-native-async-storage/async-storage', {
  exports: {
    default: {
      getItem: async (key: string) => storageMap.get(key) ?? null,
      setItem: async (key: string, value: string) => {
        storageMap.set(key, value);
      },
      removeItem: async (key: string) => {
        storageMap.delete(key);
      },
    },
  },
});

const { useTodoStore } = await import('../useTodoStore.ts');

function resetStore() {
  storageMap.clear();
  useTodoStore.setState({
    ageGroup: 'adults',
    hasOnboarded: false,
    filter: 'all',
    tasks: [],
    completedCountTotal: 0,
    lastDeleted: null,
    hydrated: false,
  });
}

describe('useTodoStore', () => {
  beforeEach(() => {
    resetStore();
  });

  it('addTask trims title, applies defaults, and ignores blank titles', () => {
    const store = useTodoStore.getState();
    assert.equal(store.addTask({ title: '   ' }), null);
    assert.equal(useTodoStore.getState().tasks.length, 0);

    const created = store.addTask({ title: '  Buy milk  ', tag: ' Home ' });
    if (!created) throw new Error('Expected task to be created');
    assert.equal(created.title, 'Buy milk');
    assert.equal(created.priority, 'med');
    assert.equal(created.tag, 'home');
    assert.equal(created.done, false);
    assert.deepEqual(created.subtasks, []);
    assert.equal(useTodoStore.getState().tasks.length, 1);
  });

  it('toggleTask updates done state and increments/decrements completedCountTotal clamped at 0', () => {
    const item = useTodoStore.getState().addTask({ title: 'Task 1' })!;
    assert.equal(useTodoStore.getState().completedCountTotal, 0);

    const becameDone = useTodoStore.getState().toggleTask(item.id);
    assert.equal(becameDone, true);
    assert.equal(useTodoStore.getState().tasks[0].done, true);
    assert.equal(useTodoStore.getState().completedCountTotal, 1);

    const becameUndone = useTodoStore.getState().toggleTask(item.id);
    assert.equal(becameUndone, false);
    assert.equal(useTodoStore.getState().tasks[0].done, false);
    assert.equal(useTodoStore.getState().completedCountTotal, 0);

    // Un-toggling a done task when completedCountTotal is already 0 clamps at 0
    useTodoStore.setState({
      tasks: [{ ...item, done: true }],
      completedCountTotal: 0,
    });
    useTodoStore.getState().toggleTask(item.id);
    assert.equal(useTodoStore.getState().tasks[0].done, false);
    assert.equal(useTodoStore.getState().completedCountTotal, 0);
  });

  it('deleteTask + undoDelete restores item at its original index (clamped to tasks.length)', () => {
    const t1 = useTodoStore.getState().addTask({ title: 'First' })!;
    const t2 = useTodoStore.getState().addTask({ title: 'Second' })!;
    const t3 = useTodoStore.getState().addTask({ title: 'Third' })!;
    // Order is [t3, t2, t1]
    useTodoStore.getState().deleteTask(t2.id);
    assert.deepEqual(
      useTodoStore.getState().tasks.map((t) => t.id),
      [t3.id, t1.id],
    );
    assert.equal(useTodoStore.getState().lastDeleted?.item.id, t2.id);
    assert.equal(useTodoStore.getState().lastDeleted?.index, 1);

    useTodoStore.getState().undoDelete();
    assert.deepEqual(
      useTodoStore.getState().tasks.map((t) => t.id),
      [t3.id, t2.id, t1.id],
    );
    assert.equal(useTodoStore.getState().lastDeleted, null);

    // Delete last item (index 2), then shrink list before undo -> clamps to tasks.length
    useTodoStore.getState().deleteTask(t1.id);
    useTodoStore.getState().deleteTask(t3.id);
    // Wait: deleting t3 overwrites lastDeleted, so test clamping directly via clearCompleted
    useTodoStore.setState({
      tasks: [
        { ...t3, done: true },
        { ...t2, done: false },
        { ...t1, done: false },
      ],
      lastDeleted: null,
    });
    useTodoStore.getState().deleteTask(t1.id); // index 2
    useTodoStore.getState().clearCompleted(); // removes t3, leaving [t2] (length 1)
    useTodoStore.getState().undoDelete();
    assert.deepEqual(
      useTodoStore.getState().tasks.map((t) => t.id),
      [t2.id, t1.id],
    );
  });

  it('dismissUndo clears lastDeleted without restoring the task', () => {
    const t1 = useTodoStore.getState().addTask({ title: 'Temp' })!;
    useTodoStore.getState().deleteTask(t1.id);
    assert.ok(useTodoStore.getState().lastDeleted);

    useTodoStore.getState().dismissUndo();
    assert.equal(useTodoStore.getState().lastDeleted, null);
    assert.equal(useTodoStore.getState().tasks.length, 0);

    useTodoStore.getState().undoDelete();
    assert.equal(useTodoStore.getState().tasks.length, 0);
  });

  it('deleteSubtask removes only the matching subtask', () => {
    const task = useTodoStore.getState().addTask({ title: 'Parent' })!;
    useTodoStore.getState().addSubtask(task.id, 'Sub A');
    useTodoStore.getState().addSubtask(task.id, 'Sub B');

    const subtasks = useTodoStore.getState().tasks[0].subtasks;
    assert.equal(subtasks.length, 2);

    useTodoStore.getState().deleteSubtask(task.id, subtasks[0].id);
    const remaining = useTodoStore.getState().tasks[0].subtasks;
    assert.equal(remaining.length, 1);
    assert.equal(remaining[0].title, 'Sub B');
  });

  it('hydrate validates and sanitizes persisted TodoItems', async () => {
    storageMap.set(
      'tdl.state.v1',
      JSON.stringify({
        version: 1,
        ageGroup: 'invalid-age',
        hasOnboarded: 1,
        completedCountTotal: -5,
        tasks: [
          {
            id: 'valid-1',
            title: 'Valid task',
            priority: 'urgent',
            done: 'yes',
            subtasks: 'not-an-array',
          },
          {
            id: 'valid-2',
            title: 'With subtasks',
            priority: 'high',
            done: true,
            subtasks: [
              { id: 's1', title: 'Ok sub', done: false },
              { id: '', title: 'Bad sub' },
              null,
            ],
          },
          { id: '', title: 'Missing id' },
          { id: 'no-title', title: '   ' },
          'not-an-object',
        ],
      }),
    );

    await useTodoStore.getState().hydrate();
    const state = useTodoStore.getState();

    assert.equal(state.hydrated, true);
    assert.equal(state.ageGroup, 'adults');
    assert.equal(state.hasOnboarded, true);
    assert.equal(state.completedCountTotal, 0);
    assert.equal(state.tasks.length, 2);

    assert.equal(state.tasks[0].id, 'valid-1');
    assert.equal(state.tasks[0].priority, 'med');
    assert.equal(state.tasks[0].done, true);
    assert.deepEqual(state.tasks[0].subtasks, []);

    assert.equal(state.tasks[1].id, 'valid-2');
    assert.equal(state.tasks[1].priority, 'high');
    assert.equal(state.tasks[1].done, true);
    assert.deepEqual(state.tasks[1].subtasks, [{ id: 's1', title: 'Ok sub', done: false }]);
  });
});
