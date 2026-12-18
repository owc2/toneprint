'use strict'

// Iterative radix-2 FFT with bit-reversed input.
function spectrum(samples, start, n) {
  if (n<4 || (n & (n-1))) throw RangeError('FFT size must be a power of two >= 4')
  const re = new Float64Array(n), im = new Float64Array(n)
  for (let i=0,j=0; i<n; i++) {
    const hann = .5-.5*Math.cos(2*Math.PI*i/n)
    re[j] = (samples[start+i] ?? 0)*hann
    let bit = n>>1
    while (bit && (j & bit)) { j ^= bit; bit >>= 1 }
    j ^= bit
  }
  for (let len=2; len<=n; len*=2) {
    for (let k=0; k<len/2; k++) {
      const angle = -2*Math.PI*k/len
      const c = Math.cos(angle), s = Math.sin(angle)
      for (let a=k; a<n; a+=len) {
        const b = a+len/2
        const x = re[b]*c-im[b]*s, y = re[b]*s+im[b]*c
        re[b]=re[a]-x
        im[b]=im[a]-y
        re[a]+=x
        im[a]+=y
      }
    }
  }
  return Float64Array.from({length:n/2+1},(_,k)=>{
    const gain = (k===0 || k===n/2 ? 2 : 4)/n
    return 20*Math.log10(Math.max(1e-6,Math.hypot(re[k],im[k])*gain))
  })
}

function example(rate) {
  return Float32Array.from({length:rate*4},(_,i)=>{
    const phase = 2*Math.PI*i/rate*(i<rate*2?440:880)
    return .65*Math.sin(phase)+.21*Math.sin(3*phase)
  })
}

if (typeof module !== 'undefined') module.exports={spectrum,example}
else {
  const $ = id=>document.getElementById(id)
  let samples, rate, bins, hz, active, ticket=0
  const wave=$('wave'), plot=$('plot')
  const bin=$('bin')
  let selectedHz=null, peak
  function inspect(k) {
    selectedHz=k*hz
    bin.value=k
    const value=selectedHz.toFixed(1)+' Hz · '+bins[k].toFixed(1)+' dBFS'
    $('readout').textContent=value
    bin.setAttribute('aria-valuetext',value)
    $('cursor').style.left=(60+1180*k/(bins.length-1))/1280*100+'%'
  }
  bin.oninput=()=>inspect(+bin.value)
  $('jump').onclick=()=>{ inspect(peak); bin.focus() }
  function load(data,fs,name) {
    selectedHz=null
    samples=data
    rate=fs
    active=name+' · '+fs+' Hz analysis · '+(data.length/fs).toFixed(2)+' s'
    $('status').textContent=active
    $('seek').value=250
    render()
  }
  $('file').onchange=async e=>{
    const file=e.target.files[0]
    if (!file) return
    const id=++ticket
    if (file.size>32000000) {
      $('status').textContent='Choose a file of 32 MB or less. Still showing '+active
      return
    }
    $('status').textContent='Decoding… Still showing '+active
    try {
      const ctx=new OfflineAudioContext(1,1,48000)
      const audio=await ctx.decodeAudioData(await file.arrayBuffer())
      if (id===ticket) load(audio.getChannelData(0),audio.sampleRate,file.name)
    } catch {
      if (id===ticket) $('status').textContent='Decode failed. Try WAV or MP3. Still showing '+active
    }
  }
  function render() {
    const n=+$('size').value
    const start=Math.round(Math.max(0,samples.length-n)*$('seek').value/1000)
    bins=spectrum(samples,start,n)
    hz=rate/n
    peak=bins.indexOf(Math.max(...bins))
    bin.max=bins.length-1
    $('jump').disabled=bins[peak]<=-120
    inspect(selectedHz===null ? peak : Math.min(bins.length-1,Math.round(selectedHz/hz)))
    $('peak').textContent=bins[peak]<=-120?'Silence':(peak*hz).toFixed(1)+' Hz peak'
    $('time').textContent=(start/rate).toFixed(3)+' s'
    $('resolution').textContent=hz.toFixed(2)+' Hz / bin'
    const w=wave.getContext('2d')
    w.clearRect(0,0,1280,135)
    w.fillStyle='#fbc173'
    for (let x=0;x<1280;x++) {
      let m=0
      const stride=samples.length/1280
      for (let i=Math.floor(x*stride);i<(x+1)*stride;i+=Math.max(1,Math.floor(stride/100))) {
        m=Math.max(m,Math.abs(samples[i]||0))
      }
      w.fillRect(x,67-62*m,1,1+124*m)
    }
    w.fillStyle='#ffffff99'
    w.fillRect(1280*start/samples.length,0,Math.max(3,1280*n/samples.length),135)
    const g=plot.getContext('2d')
    g.clearRect(0,0,1280,320)
    g.font='17px monospace'
    for(let j=0;j<=5;j++) {
      g.fillStyle='#26303d'
      g.fillRect(60,16+53*j,1180,1)
      g.fillStyle='#abbad0'
      g.fillText(-20*j,8,21+53*j)
      g.fillText((rate*j/10000).toFixed(1)+'k',60+230*j,309)
    }
    g.strokeStyle='#fbc173'
    g.lineWidth=2
    g.beginPath()
    bins.forEach((db,k)=>g.lineTo(60+1180*k/(bins.length-1),16-2.65*Math.max(-100,db)))
    g.stroke()
  }
  plot.onpointermove=e=>{
    const f=(1280*e.offsetX/plot.clientWidth-60)/1180
    const k=Math.round(Math.min(1,Math.max(0,f))*(bins.length-1))
    inspect(k)
  }
  wave.onclick=e=>{
    const x=e.offsetX/wave.clientWidth, n=+$('size').value
    $('seek').value=1000*(x*samples.length-n/2)/Math.max(1,samples.length-n)
    render()
  }
  $('seek').oninput=$('size').onchange=render
  $('csv').onclick=()=>{
    const rows=Array.from(bins,(v,k)=>[k*hz,v].join(','))
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([['frequency_hz,dbfs',...rows].join('\n')],{type:'text/csv'}))
    a.download='spectrum.csv'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  $('demo').onclick=()=>{ ticket++; $('file').value=''; load(example(48000),48000,'Two-note demo') }
  $('demo').click()
}
