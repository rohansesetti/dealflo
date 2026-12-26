// Sums behind the free tools at /learn. Pure functions, no fees.

/** Who owns what after a round. The pool is a share of the company after the round, and comes out of current shareholders. */
export function dilution(i: { raise: number; pre: number; mine: number; pool: number }) {
  const post = i.pre + i.raise, investors = post > 0 ? i.raise / post : 0, pool = i.pool / 100;
  const existing = 1 - investors - pool, mine = existing * (i.mine / 100);
  return { ok: post > 0 && existing > 0, post, investors, pool, mine, others: existing - mine, effectivePre: i.pre - pool * post };
}

/** What the survivors must return, on average, to get the whole pot back. */
export function spread(total: number, companies: number, fail: number) {
  const each = total / companies, survivors = companies - fail;
  return { each, survivors, lost: each * fail, breakEven: survivors ? companies / survivors : Infinity };
}
