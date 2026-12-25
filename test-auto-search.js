// Auto search in Flipkart Minutes. Run: node test-auto-search.js
// Auto search: the lists and the person's own words, each asked once.
{
  const text = require('fs').readFileSync(require('path').join(__dirname, 'src/deals.js'), 'utf8');
  const a = text.indexOf('  // Auto search: '), b = text.indexOf('  const RELOAD_LOCATION', a);
  const auto = store => new Function('store', 'discountNode', 'P', text.slice(a, b) + '\nreturn { AUTO_LISTS, autoWords, autoJobs, matchesWords };')(store, min => 'node' + min, { searchJobs: q => [{ q }] });
  const all = auto({}), pairs = all.autoWords(), second = all.AUTO_LISTS[1], bad = [];
  const ok = (name, pass) => { console.log((pass ? 'ok   ' : 'FAIL ') + name); if (!pass) bad.push(name); };
  ok('auto search: every list is on at first, no word twice', all.AUTO_LISTS.length === 8 && pairs.length === new Set(pairs.map(p => p[1].toLowerCase())).size && pairs.length === all.AUTO_LISTS.reduce((n, l) => n + l[2].length, 0));
  ok('auto search: own words come first, once, and only picked lists run', auto({ autoLists: [second[0]], autoWords: ' Zebra,  red   zebra , zebra,, ' }).autoWords().map(p => p[1]).join('|') === ['Zebra', 'red zebra', ...second[2]].join('|'));
  ok('auto search: nothing picked means nothing to run', auto({ autoLists: [], autoWords: ' , ' }).autoJobs(50, []).length === 0);
  ok('auto search: one pass over the aisles with every word', auto({ autoLists: [], autoWords: 'nutella, atta' }).autoJobs(50, [])[0].q === 'nutella,atta');
  ok('auto search: words match from their start', all.matchesWords('amul dark chocolate', [['choco']]) && !all.matchesWords('amul dark chocolate', [['cola']]) && all.matchesWords('dal/toor (1 kg)', [['toor']]));
  if (bad.length) process.exitCode = 1;
}
