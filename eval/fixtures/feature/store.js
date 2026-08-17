export class TaskStore {
  #tasks = [];

  add(title) {
    const task = { id: this.#tasks.length + 1, title, done: false };
    this.#tasks.push(task);
    return task;
  }

  complete(id) {
    const task = this.#tasks.find((item) => item.id === id);
    if (task) task.done = true;
    return task;
  }

  all() {
    return this.#tasks.map((task) => ({ ...task }));
  }
}
