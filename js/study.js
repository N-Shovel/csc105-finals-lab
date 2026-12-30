/* Study rules with no DOM: question bank, mastery, flashcard boxes, quiz building, answer checking. */
{
  const { topics, store } = CSC;
  const HOUR = 36e5;
  const GAPS = [0, 6 * HOUR, 20 * HOUR, 44 * HOUR]; // short gaps: the exam is days away, not months
  const KNOWN = 2; // box a card must reach to count as known

  const bank = () => topics.flatMap(t => [
    ...t.ps.map(q => ({ ...q, id: "ps:" + q.n, topic: t.id, set: true })),
    ...t.quiz.map((q, i) => ({ ...q, id: t.id + ":q" + i, topic: t.id, set: false }))
  ]);
  const cards = topicId => topics.filter(t => !topicId || t.id === topicId)
    .flatMap(t => t.cards.map((c, i) => ({ id: t.id + ":c" + i, topic: t.id, front: c[0], back: c[1] })));

  function mastery(t) {
    const d = store.data;
    const share = (list, f) => list.length ? list.reduce((sum, x) => sum + f(x), 0) / list.length : 0;
    const read = share(t.sections, s => d.read[t.id + "/" + s.id] ? 1 : 0);
    const recall = share(cards(t.id), c => Math.min(1, (d.cards[c.id]?.box || 0) / KNOWN));
    const right = share(bank().filter(q => q.topic === t.id), q => d.answers[q.id]?.ok ? 1 : 0);
    return { read, recall, right, all: .2 * read + .3 * recall + .5 * right };
  }

  /* What to study next: topics with many problem-set items and low mastery come first. */
  const next = () => [...topics].map(t => ({ t, m: mastery(t).all, w: (t.ps.length + 3) * (1 - mastery(t).all) }))
    .sort((a, b) => b.w - a.w)[0];

  const due = (list, now = Date.now()) => list.filter(c => (store.data.cards[c.id]?.due || 0) <= now)
    .sort((a, b) => (store.data.cards[a.id]?.box ?? 9) - (store.data.cards[b.id]?.box ?? 9));
  function grade(id, ok, now = Date.now()) {
    const box = ok ? Math.min(GAPS.length - 1, (store.data.cards[id]?.box || 0) + 1) : 0;
    store.data.cards[id] = { box, due: now + GAPS[box] };
    store.save();
  }

  function record(id, ok) {
    const old = store.data.answers[id];
    store.data.answers[id] = { ok, tries: (old?.tries || 0) + 1 };
    store.save();
  }

  function build({ topicIds, source, count, r }) {
    let list = bank().filter(q => topicIds.includes(q.topic));
    if (source === "set") list = list.filter(q => q.set);
    if (source === "new") list = list.filter(q => !q.set);
    if (source === "weak") list = list.filter(q => !store.data.answers[q.id]?.ok);
    return r.shuffle(list).slice(0, count);
  }

  /* Mock final: topics in the same proportions as the problem set, half reworded set items, half new. */
  function mock(count, r) {
    const weight = t => t.ps.length + 2;
    const total = topics.reduce((sum, t) => sum + weight(t), 0);
    const picked = topics.flatMap(t => {
      const want = Math.round(count * weight(t) / total);
      const set = r.shuffle(bank().filter(q => q.topic === t.id && q.set));
      const fresh = r.shuffle(bank().filter(q => q.topic === t.id && !q.set));
      const fromNew = Math.min(fresh.length, Math.max(want - set.length, Math.ceil(want / 2)));
      return [...fresh.slice(0, fromNew), ...set.slice(0, want - fromNew)];
    });
    const spare = r.shuffle(bank().filter(q => !picked.some(p => p.id === q.id)));
    while (picked.length < count && spare.length) picked.push(spare.pop());
    return r.shuffle(picked).slice(0, count);
  }

  const tidy = v => String(v).trim().toLowerCase().replace(/\s+/g, " ");
  const hex = v => tidy(v).replace(/^0x|\s|h$/g, "").replace(/^0+(?=.)/, "");
  function check(field, given) {
    if (tidy(given) === "") return false;
    if (field.kind === "num") {
      const n = Number(tidy(given).replace(/,/g, "").replace(/\u2212/g, "-"));
      return Number.isFinite(n) && Math.abs(n - field.answer) <= (field.tol ?? 0.01) + 1e-9;
    }
    if (field.kind === "hex") return hex(given) === hex(field.answer);
    return [field.answer, ...(field.accept || [])].some(a => tidy(a) === tidy(given));
  }

  CSC.study = { bank, cards, mastery, next, due, grade, record, build, mock, check, KNOWN };
}
