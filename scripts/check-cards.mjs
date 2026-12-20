// Из корня репозитория запустить node scripts/check-cards.mjs перед публикацией.
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').normalize();
const home = read('index.html');
const timeline = read('timeline.fragment.html');
const reader = read('конспект.html');
const folder = 'Конспекты/История России/';
const notes = readdirSync(new URL('../' + folder, import.meta.url))
  .filter(name => name.endsWith('.md')).map(name => name.normalize());
const cards = [...home.matchAll(/href="конспект\.html\?book=russia&amp;n=(\d+)">\s*<span class="num">§ ([\d–]+)</g)];

function expand(range) {
  const [first, last = first] = range.split('–').map(Number);
  return Array.from({length: last - first + 1}, (_, i) => first + i);
}

const covered = new Set();
const entries = reader.match(/const russianNotes\s*=\s*\{([^}]+)\}/)[1];
const catalog = new Map([...entries.matchAll(/(\d+)\s*:\s*['"]([^'"]+)['"]/g)]
  .map(([, id, file]) => [id, file]));
for (const [, id, range] of cards) {
  const file = notes.find(name => name.startsWith('§ ' + range + ' — '));
  assert(file, 'Нет конспекта для § ' + range);
  assert.equal(Number(id), expand(range)[0], 'Неверная ссылка для § ' + range);
  assert.equal(catalog.get(id), file, 'Проверьте ссылку на ' + file);
  for (const n of expand(range)) {
    assert(!covered.has(n), 'Повтор карточки § ' + n);
    covered.add(n);
  }
}
assert.equal(cards.length, notes.length, 'Проверьте карточки всех российских конспектов');
const filters = [...timeline.matchAll(/История России — § ([\d–]+)/g)];
assert(filters.length, 'Не найдены фильтры по истории России');
for (const [, range] of filters) {
  for (const n of expand(range)) {
    assert(covered.has(n), 'На таймлайне есть § ' + n + ', на главной карточки нет');
  }
}
console.log('История России. Карточек — %d, параграфов — %d.', cards.length, covered.size);
