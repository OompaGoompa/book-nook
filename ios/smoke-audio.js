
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
    const started=Date.now()
    await tap('[aria-label="Play audio"]:not(:disabled)')
    await wait("playing MP3", () => position() >= 1)
    await tap('[aria-label="Forward 15 seconds"]')
    await wait("seek", () => position() >= 15)
    const tracks = await wait('select[aria-label="Track"]')
    tracks.value = "1"
    tracks.dispatchEvent(new Event("change", { bubbles:true }))
    await wait("second MP3", () => tracks.value === "1" && position() >= 1 && position() < 15)
    await tap('[aria-label="Pause"]')
    await wait('[aria-label="Play audio"]:not(:disabled)')
    const wall=(Date.now()-started)/1000
    const bridge=window.webkit.messageHandlers.bookNook
    await wait("recorded listening time",async()=>{
      const data=JSON.parse(await bridge.postMessage({command:"read",value:""}))
      const seconds=data.activity?.reduce((n,r)=>n+r.listen,0)||0
      return seconds>0 && seconds<=wall+1
    })
    await log("passed Listen, MP3 playback, skip, change track, pause, saved time excluding seek\n")
  } catch (error) {
    await log("failed " + error)
  }
})()
