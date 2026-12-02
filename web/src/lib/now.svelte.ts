// One shared clock for every widget: `now.second` for the clock face,
// `now.minute` for relative times, so lists don't re-render every second.

class Now {
  second = $state(Date.now());
  minute = $state(Date.now());
  #timer: ReturnType<typeof setInterval> | undefined;

  start() {
    if (this.#timer) return;
    this.#timer = setInterval(() => {
      const t = Date.now();
      this.second = t;
      if (Math.floor(t / 60_000) !== Math.floor(this.minute / 60_000)) this.minute = t;
    }, 1000);
  }
}

export const now = new Now();
