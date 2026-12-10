const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { sanitizeDraftContext } = require('../assistant/brain.cjs');
const source = fs.readFileSync(require.resolve('../app.js'), 'utf8').replace(/render\(\);\s*$/, '');
const storage = () => {
  const values = new Map();
  return { getItem: key => values.get(key) || null, setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) };
};
const sessionStorage = storage(), localStorage = storage();
function boot() {
  const element = { addEventListener() {}, setAttribute() {}, querySelector() { return null; }, style: {} };
  const context = vm.createContext({ sessionStorage, localStorage, console,
    document: { getElementById: () => element, querySelector: () => element, addEventListener() {} },
    window: { addEventListener() {} }, location: { hash: '#mesures' }
  });
  vm.runInContext(source, context);
  return expression => vm.runInContext(expression, context);
}
let run = boot();
assert.equal(run('state.draft.shareMeasurements'), false);
assert.equal(run('state.draft.keepMeasurements'), false);
assert.match(run('measuresPage()'), /type="range"/);
assert.match(run('measuresPage()'), /type="number"/);
assert.doesNotMatch(run('measuresPage()'), /data-measure-status/);
assert.equal(run('measureStats(state.draft).filled'), 0, 'Untouched sliders are not measurements');
run("updateInput({ target: { dataset: { measure: 'neck' }, value: '39.5', validity: { valid: true }, closest: () => null } })");
assert.equal(run('measureStats(state.draft).filled'), 1);
assert.equal(run('measureStatus(state.draft.measures.neck)'), '39.5 cm');
run(`const testSlider = { style: { setProperty(name, value) { this[name] = value; } }, setAttribute(name, value) { this[name] = value; } };
const testDirect = { value: '' };
main.querySelector = selector => selector === '[data-measure="neck"]' ? testSlider : selector === '[data-measure-direct="neck"]' ? testDirect : null;`);
run("updateInput({ target: { dataset: { measureDirect: 'neck' }, value: '38.7', validity: { valid: true }, closest: () => null } })");
assert.equal(run('testSlider.value'), 38.7);
assert.equal(run('testSlider["aria-valuetext"]'), '38.7 cm');
run("updateInput({ target: { dataset: { measureDirect: 'neck' }, value: '', validity: { valid: true }, closest: () => null } })");
assert.equal(run('measureStats(state.draft).filled'), 0);
run("updateInput({ target: { dataset: { measureDirect: 'neck' }, value: '999', validity: { valid: false }, closest: () => null } })");
assert.equal(run('measureStats(state.draft).filled'), 0);
run("updateInput({ target: { dataset: { measure: 'neck' }, value: '39.5', validity: { valid: true }, closest: () => null } })");
assert.equal(run('testDirect.value'), '39.5');
assert.equal(run('advisorContext().measurements'), undefined);
assert.equal(JSON.parse(sessionStorage.getItem('adonys-local-v1')).draft.measures.neck, undefined);
run('state.draft.shareMeasurements = true');
const shared = run('advisorContext()');
assert.equal(shared.measurements[0].value, 39.5);
assert.equal(sanitizeDraftContext(shared).measurements[0].value, 39.5);
assert.equal(sanitizeDraftContext({ ...shared, shareMeasurements: false }).measurements.length, 0);
run('state.draft.keepMeasurements = true; rememberMeasurements(); save()');
assert.equal(JSON.parse(localStorage.getItem('adonys-measurements-v1')).neck.value, '39.5');
run = boot();
assert.equal(run('state.draft.measures.neck.value'), '39.5');
assert.equal(run('state.draft.shareMeasurements'), false, 'AI sharing requires a fresh opt-in after reload');
run("updateInput({ target: { dataset: { bind: 'keepMeasurements' }, type: 'checkbox', checked: false, closest: () => null } })");
assert.equal(localStorage.getItem('adonys-measurements-v1'), null);
run = boot();
assert.equal(run('measureStats(state.draft).filled'), 0);
run('state.draft.asymmetric = true; measureGroup = 2');
assert.match(run('measuresPage()'), /data-measure="arm-left"/);
assert.match(run('measuresPage()'), /data-measure="arm-right"/);
run("state.draft.sleeves = 'Courtes'");
assert.doesNotMatch(run('measuresPage()'), /data-measure="arm-left"/);
// The deployed Worker must enforce the same consent check as the local server.
const workerSource = fs.readFileSync(require.resolve('../cloudflare-worker/worker.js'), 'utf8');
const sanitizeSource = workerSource.slice(workerSource.indexOf('function sanitizeDraftContext('), workerSource.indexOf('function formatSessionContext('));
const workerSanitize = vm.runInNewContext(sanitizeSource + '; sanitizeDraftContext');
assert.equal(workerSanitize(shared).measurements[0].value, 39.5);
assert.equal(workerSanitize({ ...shared, shareMeasurements: false }).measurements.length, 0);
assert.equal(workerSanitize({ ...shared, measurements: [{ label: 'Cou', value: -1 }, { label: 'Cou', value: 999 }] }).measurements.length, 0);
console.log('Measurement sliders, consent, storage, reload, asymmetric sleeves and both AI sanitizers passed.');
