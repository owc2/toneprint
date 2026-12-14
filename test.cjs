const test = require('node:test')
const assert = require('node:assert/strict')
const {spectrum,example}=require('./app.js')
test('tracks both notes to within half a bin',()=>{
  const data=example(48000)
  for(const [start,hz] of [[0,440],[96000,880]]) {
    const bins=spectrum(data,start,4096)
    assert.ok(Math.abs(bins.indexOf(Math.max(...bins))-hz*4096/48000)<.5)
  }
})
test('bin-centered half-scale sine measures -6.02 dBFS',()=>{
  const data=Array.from({length:1024},(_,i)=>.5*Math.sin(i*Math.PI/8))
  assert.ok(Math.abs(spectrum(data,0,1024)[64]+6.0206)<.001)
})
test('silence and zero padding',()=>assert.ok(spectrum([],0,256).every(v=>v===-120)))
test('rejects invalid length',()=>assert.throws(()=>spectrum([],0,123),RangeError))
