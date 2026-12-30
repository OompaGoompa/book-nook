
;(async () => {
  const log = (value = "") =>
    window.webkit.messageHandlers.bookNook.postMessage({ command: "audioCheck", value })
  if (!(await log())) return
  const get = (selector) => document.querySelector(selector)
  const position = () => Number(get('[aria-label="Audio position"]')?.value)
  async function wait(label, check = () => get(label)) {
    await log("waiting for " + label)
    for (let i = 0; i < 120; i++) {
      const result = await check()
      if (result) return result
      await new Promise((resolve) => setTimeout(resolve, 180))
    }
    throw Error(label + " / " + document.body.innerText.slice(-400))
  }
  const tap = async selector => (await wait(selector)).click()
  try {
    await tap('[aria-label="Add book"]')
    await tap('.bp-attach')
    await tap('.bp-files button.primary')
    const bridge=window.webkit.messageHandlers.bookNook
    const media=async(op,n)=>JSON.parse(await bridge.postMessage({command:"media",value:JSON.stringify({op,n})}))
    await tap('[aria-label="Play audio"]:not(:disabled)')
    await wait("playing MP3", () => position() >= 1)
    // Use the production picker and onChange handler. Only the test option is shorter.
    const sleep=await wait('select[aria-label="Sleep timer"]:not(:disabled)')
    const started=Date.now()
    sleep.add(new Option("9 seconds", "0.15"))
    sleep.value="0.15"
    sleep.dispatchEvent(new Event("change",{bubbles:true}))
    const armed=await media("status")
    if(!armed.deadline)throw Error("Sleep was not armed: "+JSON.stringify(armed))
    await tap('[aria-label="Forward 15 seconds"]')
    await wait("seek", () => position() >= 15)
    const tracks = await wait('select[aria-label="Track"]')
    tracks.value = "1"
    tracks.dispatchEvent(new Event("change", { bubbles:true }))
    await wait("second MP3", () => tracks.value === "1" && position() >= 1 && position() < 15)
    const changed=await media("status")
    if(changed.playing&&!changed.deadline)throw Error("Sleep lost on change: "+JSON.stringify(changed))
    await wait("sleep stops MP3 after track change", async()=>{const s=await media("status");return !s.playing&&!s.deadline})
    await wait('[aria-label="Play audio"]:not(:disabled)')
    if(Date.now()-started<8500)throw Error("premature sleep")
    const preview=JSON.parse(await bridge.postMessage({command:"read",value:""}))
    if(preview.activity?.some(r=>r.listen>0))throw Error("short preview counted")
    await tap('[aria-label="Play audio"]')
    await new Promise(resolve=>setTimeout(resolve,22500))
    await tap('[aria-label="Pause"]')
    const wall=24
    await wait("recorded listening time",async()=>{
      const data=JSON.parse(await bridge.postMessage({command:"read",value:""}))
      const seconds=data.activity?.reduce((n,r)=>n+r.listen,0)||0
      return seconds>=20 && seconds<=wall+1
    })
    const second = tracks.selectedOptions[0].textContent.slice(4)
    const paused = position()
    await tap('[aria-label="Stop listening"]')
    await tap('nav [aria-label="Books"]')
    await tap('.library .book button')
    await tap('.parts-entry')
    await tap('[aria-label="Move part 2 up"]')
    await tap('.track-editor footer button.primary:not(:disabled)')
    await tap('.bp-files button.primary')
    await wait("reordered MP3 resumes", () => {
      const current = get('select[aria-label="Track"]')
      return current?.value === "0" && current.selectedOptions[0].textContent.endsWith(second)
        && position() > 0 && Math.abs(position() - paused) < 2
    })
    await log("passed Listen, MP3 playback, skip, change track, native sleep cutoff, 20-second gate, pause, saved time excluding seek and reordered MP3 resume\n")
  } catch (error) {
    await log("failed " + error)
  }
})()
