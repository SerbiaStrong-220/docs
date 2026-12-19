// © SS220, An EULA/CLA with a hosting restriction, full text: https://raw.githubusercontent.com/SerbiaStrong-220/space-station-14/master/CLA.txt

import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => fs.readFile(path.join(root, relative), 'utf8');
const hash = value => createHash('sha256').update(value).digest('hex');
const manifest = JSON.parse(await read('sources.json'));
const errors = [];
const assert = (condition, message) => { if (!condition) errors.push(message); };
const documents = manifest.documents;
const walk = async directory => {
  const output = [];
  for (const entry of await fs.readdir(path.join(root, directory), { withFileTypes: true })) {
    const name = path.posix.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await walk(name));
    else output.push(name);
  }
  return output;
};
const files = new Set(await walk('src/ru'));
const markdown = [...files].filter(file => file.endsWith('.md'));
const contents = new Map(await Promise.all(markdown.map(async file => [file, await read(file)])));
const physicalLines = text => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
const slug = text => text.toLowerCase().replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');

function structure(text) {
  let mode = null;
  let language = '';
  let body = [];
  const code = [];
  const headings = [];
  const warnings = [];
  const tables = [];
  const anchorNames = new Set([...text.matchAll(/<a id="([^"]+)"><\/a>/g)].map(match => match[1]));
  const seen = new Map();
  for (const line of text.replaceAll('\r', '').split('\n')) {
    const fence = line.match(/^\s*(`{3,}|~{3,})(.*)$/);
    if (fence) {
      if (mode) {
        if (mode === 'code') code.push({ language, sha256: hash(body.join('\n')) });
        mode = null;
        body = [];
      } else {
        mode = /^\s*admonish\b/.test(fence[2]) ? 'admonish' : 'code';
        if (mode === 'admonish') warnings.push(fence[2].trim().split(/\s+/)[1]);
        else language = fence[2];
      }
      continue;
    }
    if (mode === 'code') { body.push(line); continue; }
    const heading = line.match(/^\s*(#{1,6})\s+(.*?)\s*$/);
    if (heading) {
      headings.push(heading[1].length);
      const base = slug(heading[2]);
      const index = seen.get(base) ?? 0;
      seen.set(base, index + 1);
      anchorNames.add(base + (index ? '-' + index : ''));
    }
    if (/^\s*\|/.test(line)) tables.push((line.match(/\|/g) ?? []).length);
  }
  const inline = [...text.matchAll(/(`+)([^`\n]+?)\1/g)].map(match => match[0]).sort();
  return { code, headings, warnings, tables, anchorNames, inlineHash: hash(inline.join('\n')), unclosed: mode !== null };
}

const structures = new Map([...contents].map(([name, text]) => [name, structure(text)]));
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
assert(new Set(documents.map(document => document.translation)).size === documents.length, 'Повторяющиеся документы в sources.json.');
for (const document of documents) {
  const name = document.translation;
  assert(name.startsWith('src/ru/') && !name.includes('..'), 'Недопустимый путь перевода: ' + name);
  assert(files.has(name), 'Отсутствует перевод: ' + name);
  if (!files.has(name)) continue;
  const info = structures.get(name);
  assert(equal(info.code, document.codeBlocks), 'Изменены примеры кода: ' + name);
  assert(info.inlineHash === document.inlineCodeSha256, 'Изменены встроенные идентификаторы: ' + name);
  assert(equal(info.headings, document.headingLevels), 'Изменена иерархия разделов: ' + name);
  assert(equal(info.warnings, document.admonitionKinds), 'Потеряны предупреждения/статусы upstream: ' + name);
  assert(equal(info.tables, document.tablePipes), 'Повреждена структура таблиц: ' + name);
  const rows = contents.get(name).split('\n').filter(line => /^\s*\|/.test(line));
  assert((document.metadataCreditRows ?? []).every(credit => rows[credit.row]?.match(/^\s*\|([^|]*)\|/)?.[1] === credit.value), 'Изменены исходные никнеймы авторов: ' + name);
  assert(document.originalAnchors.every(anchor => info.anchorNames.has(anchor)), 'Потеряны исходные якоря разделов: ' + name);
  assert(!info.unclosed, 'Незакрытый блок кода: ' + name);
  assert(!/ZXQ(?:P|U|END)/.test(contents.get(name)), 'Остались служебные маркеры перевода: ' + name);
  assert(contents.get(name).includes(document.url), 'Нет ссылки на оригинал: ' + name);
  assert(document.url === manifest.repository + '/blob/' + manifest.commit + '/' + document.source, 'Источник не закреплён на общем коммите: ' + name);
}
for (const asset of manifest.assets) {
  assert(files.has(asset.path), 'Отсутствует иллюстрация: ' + asset.path);
  if (files.has(asset.path)) assert(hash(await fs.readFile(path.join(root, asset.path))) === asset.sha256, 'Изменён исходный ресурс: ' + asset.path);
}

// Validate all bundled license texts against their pinned, canonical UTF-8 sources.
const licensePaths = new Set();
for (const license of manifest.licenses) {
  const validPath = license.path.length > 0 && !path.posix.isAbsolute(license.path) &&
    !license.path.split('/').includes('..') && !license.path.includes('\\');
  assert(validPath, 'Недопустимый путь текста лицензии: ' + license.path);
  assert(!licensePaths.has(license.path), 'Текст лицензии указан повторно: ' + license.path);
  licensePaths.add(license.path);
  assert(/^[a-f0-9]{40}$/.test(license.commit), 'Источник лицензии не закреплён на коммите: ' + license.path);
  assert(/^[a-f0-9]{64}$/.test(license.sha256), 'Некорректная контрольная сумма лицензии: ' + license.path);
  if (!validPath) continue;
  let text;
  try { text = await read(license.path); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    errors.push('Отсутствует текст лицензии: ' + license.path);
    continue;
  }
  assert(hash(text.replace(/\r\n/g, '\n')) === license.sha256, 'Текст лицензии отличается от зафиксированного источника: ' + license.path);
}

// Validate only local links; external sources are deliberately pinned and do not
// require network access for ordinary documentation checks.
for (const name of ['AGENTS.md', 'README.md', 'LICENSING.md', ...markdown]) {
  let text = contents.get(name) ?? await read(name);
  let mode = null;
  const prose = [];
  for (const line of text.split('\n')) {
    if (/^\s*`{3,}/.test(line)) { mode = mode ? null : /`\s*admonish/.test(line) ? 'admonish' : 'code'; continue; }
    if (mode !== 'code') prose.push(line);
  }
  text = prose.join('\n');
  for (const match of text.matchAll(/\]\(([^\n)]*)\)/g)) {
    const target = match[1];
    if (!target || /^(?:https?:|mailto:|data:)/.test(target)) continue;
    const [filename, fragment] = target.split('#');
    const resolved = filename ? path.posix.normalize(path.posix.join(path.posix.dirname(name), decodeURIComponent(filename))) : name;
    assert(!resolved.startsWith('../'), 'Ссылка за пределы репозитория: ' + name + ': ' + target);
    if (!files.has(resolved)) {
      try { await fs.access(path.join(root, resolved)); }
      catch { errors.push('Битая ссылка: ' + name + ': ' + target); continue; }
    }
    if (fragment && structures.has(resolved)) {
      assert(structures.get(resolved).anchorNames.has(decodeURIComponent(fragment)), 'Битый якорь: ' + name + ': ' + target);
    }
  }
}
const navigation = contents.get('src/ru/SUMMARY.md');
for (const document of markdown.filter(name => name !== 'src/ru/SUMMARY.md')) {
  assert(navigation.includes('](' + document.replace(/^src\/ru\//, '') + ')'), 'Документа нет в оглавлении: ' + document);
}
const owners = await read('.github/CODEOWNERS');
const ownedDirectories = new Set(['src/ru']);
for (const name of markdown) {
  const pieces = path.posix.dirname(name).split('/');
  for (let depth = 2; depth <= pieces.length; depth++) ownedDirectories.add(pieces.slice(0, depth).join('/'));
}
for (const directory of ownedDirectories) {
  assert(owners.split(/\r?\n/).some(line => line.trim().startsWith('/' + directory + '/ ') && /\s@[\w/-]+/.test(line)), 'Нет отдельного CODEOWNERS для папки ' + directory);
}
try { await fs.access(path.join(root, 'src/en')); errors.push('Английская версия не должна храниться в этом репозитории.'); } catch {}

if (process.argv.includes('--update-baseline')) {
  if (errors.length) throw new Error('Сначала исправьте ошибки проверки:\n' + errors.join('\n'));
  const corpus = documents.map(document => ({ path: document.translation, lines: physicalLines(contents.get(document.translation)) }));
  const totalLines = corpus.reduce((total, document) => total + document.lines, 0);
  await fs.writeFile(path.join(root, '.github/pr-size-baseline.json'), JSON.stringify({
    description: 'Зафиксированный корпус русского перевода. Не пересчитывается при каждом PR. Включает Markdown, служебные ссылки и якоря; исключает оглавление и ресурсы.',
    upstreamCommit: manifest.commit,
    documentCount: corpus.length, totalLines, averageLines: totalLines / corpus.length, documents: corpus
  }, null, 2) + '\n');
}
const baseline = JSON.parse(await read('.github/pr-size-baseline.json'));
assert(baseline.documentCount > 0 && baseline.totalLines > 0, 'База размера PR должна быть положительной.');
assert(baseline.documentCount === baseline.documents.length, 'Неверное число документов в базе размера PR.');
const labelConfig = JSON.parse(await read('.github/pr-labels.json'));
assert(equal(labelConfig.sizes.map(size => size.name), ['V: Small', 'V: Medium', 'V: Large', 'V: Huge']), 'Неверный набор лейблов размера.');
const limits = labelConfig.sizes.map(size => size.maxPercent);
assert(limits[0] > 0 && limits[1] > limits[0] && limits[2] > limits[1] && limits[3] === null, 'Границы размеров должны возрастать и заканчиваться без верхнего предела.');
assert(labelConfig.departmentPrefix === 'D: ', 'Префикс D: предназначен только для отделов.');
const categoryNames = labelConfig.categories.map(category => category.name);
assert(new Set(categoryNames).size === categoryNames.length, 'Повторяющиеся категории лейблов.');
assert(categoryNames.includes(labelConfig.defaultCategory), 'Нет резервной категории документации.');
const categoryPaths = new Set();
for (const category of labelConfig.categories) {
  assert(!category.name.startsWith('V: ') && category.name !== 'AI-Generated', 'Категория конфликтует с лейблом другого назначения: ' + category.name);
  assert(category.description.length > 0, 'Нет описания категории: ' + category.name);
  for (const location of category.paths) {
    assert(location.length > 0 && !location.startsWith('/') && !location.split('/').includes('..') && !location.includes('\\'), 'Недопустимый путь категории: ' + location);
    assert(!categoryPaths.has(location), 'Путь указан у нескольких категорий: ' + location);
    categoryPaths.add(location);
  }
  if (category.name.startsWith(labelConfig.departmentPrefix)) {
    const department = category.name.slice(labelConfig.departmentPrefix.length);
    const location = 'src/ru/space-station-14/departments/' + department;
    assert(category.paths.includes(location + '.md') && category.paths.includes(location + '/'), 'Категория отдела должна охватывать его обзор и вложенные документы: ' + category.name);
  }
}
const { categoryForPath } = createRequire(import.meta.url)('../.github/scripts/label-pull-request.cjs');
for (const name of [...markdown.filter(name => name !== 'src/ru/SUMMARY.md'), ...manifest.assets.map(asset => asset.path)]) {
  assert(categoryForPath(name) !== labelConfig.defaultCategory, 'Документ или ресурс не отнесён к предметной категории: ' + name);
}
assert(baseline.totalLines === baseline.documents.reduce((sum, document) => sum + document.lines, 0), 'Неверное число строк в базе размера PR.');
assert(baseline.averageLines === baseline.totalLines / baseline.documentCount, 'Неверное среднее в базе размера PR.');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log('Проверено документов: ' + documents.length + ', ресурсов: ' + manifest.assets.length + '. Ссылки, структура, категории и CODEOWNERS корректны.');
  console.log('База размера PR: ' + baseline.totalLines + ' строк / ' + baseline.documentCount + ' документов = ' + baseline.averageLines + '.');
}
