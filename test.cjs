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

test('failed and superseded imports retain the active spectrum identity',async()=>{
  const {runInNewContext}=require('node:vm')
  const {readFileSync}=require('node:fs')
  const ctx={clearRect(){},fillRect(){},fillText(){},beginPath(){},lineTo(){},stroke(){}}
  const elements={}
  const getElementById=id=>elements[id]??={getContext:()=>ctx,click(){this.onclick()}}
  getElementById('size').value=1024
  class OfflineAudioContext {
    async decodeAudioData(data) {
      if (!data) throw Error('Invalid file')
      return {sampleRate:48000,getChannelData:()=>data}
    }
  }
  runInNewContext(readFileSync(require.resolve('./app.js'),'utf8'),
    {document:{getElementById},OfflineAudioContext})
  const upload=(name,data,size=10)=>elements.file.onchange({
    target:{files:[{name,size,arrayBuffer:()=>data}]}
  })
  await upload('active.wav',new Float32Array(48000))
  const active=elements.status.textContent
  assert.match(active,/active\.wav.*48000 Hz analysis/)
  for (const pending of [()=>upload('broken.wav',null),()=>upload('big.wav',null,32000001)]) {
    await pending()
    assert.ok(elements.status.textContent.includes(active))
    assert.equal(elements.peak.textContent,'Silence')
  }
  const pending=upload('late.wav',new Float32Array(48000))
  elements.demo.click()
  await pending
  assert.match(elements.status.textContent,/Two-note demo/)
})
