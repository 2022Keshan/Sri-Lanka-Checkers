// Run from project root with Node 24. Compile only the local TypeScript modules in memory.
const ts = require('typescript'),
  fs = require('node:fs'),
  { pathToFileURL } = require('node:url');
require('node:module').registerHooks({
  resolve(id, ctx, next) {
    if (id === '@core/index')
      return { shortCircuit: true, url: pathToFileURL('src/core/index.ts').href };
    if (id.startsWith('.') && ctx.parentURL?.endsWith('.ts'))
      return { shortCircuit: true, url: new URL(id + '.ts', ctx.parentURL).href };
    return next(id, ctx);
  },
  load(url, ctx, next) {
    if (!url.endsWith('.ts')) return next(url, ctx);
    return {
      shortCircuit: true,
      format: 'commonjs',
      source: ts.transpileModule(fs.readFileSync(new URL(url), 'utf8'), {
        compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
      }).outputText,
    };
  },
});
const {
  createInitialState,
  DEFAULT_RULES,
  applyMove,
  legalMoves,
  isLegalMove,
} = require('../src/core/index.ts');
const { chooseMove } = require('../src/ai/computer.ts');
function rng(seed) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
const caps = { Easy: 0, Medium: 60, Hard: 200, Expert: 550 };
async function run() {
  for (const [a, b] of [
    ['Medium', 'Easy'],
    ['Hard', 'Medium'],
    ['Expert', 'Hard'],
    ['Expert', 'Easy'],
  ]) {
    const stats = {},
      games = [];
    for (const offset of [0, 48, 86, 112]) {
      let root = createInitialState(DEFAULT_RULES);
      const roll = rng(714 + offset);
      for (let i = 0; i < offset; i++) {
        const moves = legalMoves(root);
        root = applyMove(root, moves[Math.floor(roll() * moves.length)]);
      }
      for (const first of ['ivory', 'ebony']) {
        let state = root;
        const random = rng(914 + offset);
        for (let i = 0; i < 180 && state.status.kind === 'active'; i++) {
          const level = state.turn === first ? a : b;
          const s = (stats[level] ??= {
            calls: 0,
            total: 0,
            max: 0,
            nodes: 0,
            depth: 0,
            peak: 0,
            cut: 0,
          });
          const start = performance.now();
          const move = await chooseMove(state, level, {
            random,
            now: () => 0,
            maxNodes: caps[level],
            report(n, d, cut) {
              s.nodes += n;
              s.depth += d;
              s.peak = Math.max(s.peak, d);
              s.cut += Number(cut);
            },
          });
          const t = performance.now() - start;
          s.calls++;
          s.total += t;
          s.max = Math.max(s.max, t);
          if (!isLegalMove(state, move)) throw Error('illegal move');
          state = applyMove(state, move);
        }
        games.push(
          state.status.kind === 'win'
            ? state.status.winner === first
              ? 'W'
              : 'L'
            : state.status.kind === 'draw'
              ? 'D'
              : 'limit',
        );
        console.log(a, b, offset, first, state.ply, games.at(-1));
      }
    }
    console.log(JSON.stringify({ a, b, stats, games }));
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
