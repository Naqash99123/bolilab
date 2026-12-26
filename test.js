const assert = require('node:assert/strict');
const fs = require('node:fs');
const {train} = require('./model');
const data = JSON.parse(fs.readFileSync(__dirname+'/data.js','utf8').replace(/^const corpus = /,'').replace(/;\s*$/,''));
assert.equal(data.train.length,96);
assert.equal(new Set([...data.train,...data.test].map(r => r[0])).size,126);
for (const mode of ['words','grams']) {
  const predict = train(data.train,mode);
  for (const [i,[text]] of data.test.entries()) {
    assert.equal(predict(text).label, data[mode][0][i], text);
    assert.equal(predict(data.stress[i]).label, data[mode][1][i]);
  }
  assert.equal(predict('!!!').label,'Unknown');
  assert.equal(predict('zzzzzz').unsure,true);
  assert.equal(predict('kisi ko keys mili hain').label,'Lost & found');
  assert.equal(predict('shuttle bus').label,predict('SHUTTLE bus bus!').label);
  console.log(mode, '60 predictions agree with Python');
}
