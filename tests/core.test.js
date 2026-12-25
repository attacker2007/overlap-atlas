const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("../core.js");

test("create and validate a poll", () => {
  const p = A.makePoll("Team sync", "2027-01-04", 3, 9, 11, 30);
  assert.equal(p.days.length, 3);
  assert.equal(A.allSlots(p).length, 12);
  assert.equal(A.validate(p), p);
  assert.throws(() => A.makePoll("Bad", "2027-02-30", 2, 9, 10, 60));
  assert.throws(() => A.makePoll("Bad", "2027-01-04", 2, 11, 9, 60));
});
test("encode Unicode and reject invalid data", () => {
  const obj = {name:"Zoë 🗺️"};
  assert.deepEqual(A.decode(A.encode(obj)), obj);
  assert.throws(() => A.validate({v:1}));
  assert.throws(() => A.decode("!"));
});
test("merge responses idempotently and rank overlap", () => {
  const p = A.makePoll("Team", "2027-01-04", 2, 9, 11, 60);
  const slots = A.allSlots(p);
  const r = {v:1,pollId:p.id,id:"one",name:"Alex",slots:[slots[0],slots[1]]};
  A.mergeResponse(p,r); A.mergeResponse(p,r);
  A.mergeResponse(p,{...r,id:"two",name:"Sam",slots:[slots[1]]});
  assert.equal(p.responses.length,2);
  assert.equal(A.rank(p)[0].slot,slots[1]);
  assert.deepEqual(A.rank(p)[0].names,["Alex","Sam"]);
  assert.throws(() => A.mergeResponse(p,{...r,pollId:"other"}));
  assert.throws(() => A.mergeResponse(p,{...r,slots:["invalid"]}));
});
