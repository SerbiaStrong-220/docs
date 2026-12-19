// © SS220, An EULA/CLA with a hosting restriction, full text: https://raw.githubusercontent.com/SerbiaStrong-220/space-station-14/master/CLA.txt

const fs = require('node:fs');
const path = require('node:path');
const config = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'pr-labels.json'), 'utf8'));
const baseline = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'pr-size-baseline.json'), 'utf8'));

function sizeLabel(changedLines) {
  // Compare the exact rational mean; do not round boundary values.
  return config.sizes.find(size => size.maxPercent === null ||
    changedLines * baseline.documentCount * 100 <= baseline.totalLines * size.maxPercent);
}

function categoryForPath(filename) {
  let categoryName = config.defaultCategory;
  let longestMatch = -1;
  for (const category of config.categories) {
    for (const location of category.paths) {
      // Trailing slash means a directory; otherwise require an exact file path.
      const matches = location.endsWith('/') ? filename.startsWith(location) : filename === location;
      if (!matches || location.length <= longestMatch) continue;
      categoryName = category.name;
      longestMatch = location.length;
    }
  }
  return categoryName;
}

function categoryLabels(files) {
  const labels = new Set();
  for (const file of files) {
    // A document belongs to one most-specific category. A PR can affect several.
    // Renames affect both the old and the new category.
    for (const filename of [file.filename, file.previous_filename].filter(Boolean)) {
      labels.add(categoryForPath(filename));
    }
  }
  return [...labels].sort();
}

async function labelPullRequest({ github, context, core }) {
  const params = context.repo;
  const number = context.payload.pull_request.number;
  const { data: pr } = await github.rest.pulls.get({ ...params, pull_number: number });
  if (pr.state !== 'open') return;
  if (pr.changed_files > 3000) throw new Error('GitHub lists at most 3000 PR files; category labels cannot be determined completely.');
  const files = await github.paginate(github.rest.pulls.listFiles, {
    ...params, pull_number: number, per_page: 100
  });
  if (files.length !== pr.changed_files) throw new Error('PR files changed during labeling; rerun this workflow.');
  const size = sizeLabel(pr.additions + pr.deletions);
  const wanted = new Set([size.name, ...categoryLabels(files)]);
  const existing = new Set((await github.paginate(github.rest.issues.listLabelsForRepo, {
    ...params, per_page: 100
  })).map(label => label.name));
  for (const name of wanted) {
    if (existing.has(name)) continue;
    try {
      await github.rest.issues.createLabel({
        ...params, name,
        color: name === size.name ? size.color : config.categoryColor,
        description: name === size.name ? size.description : config.categories.find(category => category.name === name).description
      });
    } catch (error) {
      if (error.status !== 422) throw error;
      await github.rest.issues.getLabel({ ...params, name });
    }
  }
  const isManaged = name => name.startsWith(config.departmentPrefix) ||
    config.categories.some(category => category.name === name) ||
    config.sizes.some(size => size.name === name) || name === 'Huge';
  for (const label of pr.labels) {
    if (!isManaged(label.name) || wanted.has(label.name)) continue;
    try {
      await github.rest.issues.removeLabel({ ...params, issue_number: number, name: label.name });
    } catch (error) {
      if (error.status !== 404) throw error;
    }
  }
  await github.rest.issues.addLabels({ ...params, issue_number: number, labels: [...wanted] });
  core.info('Changed lines: ' + (pr.additions + pr.deletions) + '; mean: ' + baseline.averageLines + '; labels: ' + [...wanted].join(', '));
}

module.exports = labelPullRequest;
module.exports.sizeLabel = sizeLabel;
module.exports.categoryLabels = categoryLabels;
module.exports.categoryForPath = categoryForPath;
