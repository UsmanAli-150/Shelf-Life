const fs = require('fs');
const path = require('path');

// Clean Architecture dependency rule: inner layers never import outer ones.
//   domain        -> imports nothing from the other layers
//   application   -> may import domain only
//   infrastructure, presentation -> may import application and domain
const SRC = path.join(__dirname, '../../src');
const forbidden = {
  domain: ['application', 'infrastructure', 'presentation'],
  application: ['infrastructure', 'presentation'],
};

function jsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? jsFiles(full) : e.name.endsWith('.js') ? [full] : [];
  });
}

describe('Clean Architecture layers', () => {
  for (const [layer, outer] of Object.entries(forbidden)) {
    test(`${layer}/ does not import ${outer.join(', ')}`, () => {
      const problems = [];
      for (const file of jsFiles(path.join(SRC, layer))) {
        const code = fs.readFileSync(file, 'utf8');
        for (const [, spec] of code.matchAll(/require\(['"](\.[^'"]+)['"]\)/g)) {
          const target = path.relative(SRC, path.resolve(path.dirname(file), spec)).split(path.sep)[0];
          if (outer.includes(target)) problems.push(`${path.relative(SRC, file)} -> ${spec}`);
        }
      }
      expect(problems).toEqual([]);
    });
  }
});
