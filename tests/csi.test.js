const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
require("../csi.js");

test("bundled sample retains irregular timing and averages subcarriers", () => {
  const frames = parseCSI(fs.readFileSync(path.join(__dirname, "../sample_data/sample.csi"), "utf8"));
  assert.deepEqual(frames.map(f => f.t), [0, 0.1, 0.2, 47, 47.1]);
  assert.ok(Math.abs(frames[0].a - 12.45) < 1e-10);
});

test("CSV time units, BOM, comments and multiple amplitudes", () => {
  for (const [field, step] of [["time",1], ["timestamp_ms",1000], ["t_us",1000000]]) {
    assert.deepEqual(parseCSI(`\uFEFF${field},a,b\r\n# test\n0,1,3\n${step}, 2, 6`),
      [{t:0,a:2}, {t:1,a:4}]);
  }
});

const esp = t => `CSI_DATA,1,00:11:22:33:44:55,-48,1,1,0,0,0,0,0,0,0,0,-94,0,1,0,${t},0,80,0,8,1,"[1,2,3,4,-3,4,0,9]"`;
test("classic ESP32 ignores invalid first word, handles clock wrap", () => {
  assert.deepEqual(parseCSI(esp(2 ** 32 - 20000) + "\n" + esp(30000)), [{t:0,a:7},{t:0.05,a:7}]);
});

test("ESP32 with named header, serial messages and signed I/Q", () => {
  assert.deepEqual(parseCSI('I (100) CSI: ready\ntype,local_timestamp,len,data\nCSI_DATA,50000,2,"[-5,12]"\nCSI_DATA,150000,2,[0 3]'),
    [{t:0,a:13},{t:0.1,a:3}]);
});

test("reject empty, partial, unordered, mixed and malformed frames", () => {
  for (const input of ["", "0,1", "1,3\n0,2", "0,1\n0,2", "0,1\n1,-1", "0,1\n1,NaN",
    "0,1\n1,1e999", "0,1\n1,,3", esp(0)+"\n1,1", esp(0)+"\n"+esp(2).replace(",8,1,", ",6,1,"),
    esp(0)+"\n"+esp(2).slice(0,-2), "type,local_timestamp,data\nCSI_DATA,0,[1,2,3]\nCSI_DATA,1,[3,4]"]) {
    assert.throws(() => parseCSI(input), Error);
  }
});
