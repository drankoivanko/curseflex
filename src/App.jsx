import { useEffect, useRef, useState } from "react"
import { motion } from "framer-motion"
import { Howl } from "howler"

export default function App() {
  const [state, setState] = useState("idle")
  const [startTime, setStartTime] = useState(null)
  const [reaction, setReaction] = useState(null)
  const [best, setBest] = useState(null)

  const [volume, setVolume] = useState(0.8)

  const audioStarted = useRef(false)
  const ambientRef = useRef(null)

  // load best score and volume
  useEffect(() => {
    const saved = localStorage.getItem("best")
    if (saved) setBest(Number(saved))
    const vol = localStorage.getItem("volume")
    if (vol != null) setVolume(Number(vol))
  }, [])

  // persist volume and update ambient Howl when changed
  useEffect(() => {
    localStorage.setItem("volume", String(volume))
    if (ambientRef.current) {
      ambientRef.current.volume(0.3 * volume)
    }
  }, [volume])

  // reaction timer with fake ready trap (30% chance)
useEffect(() => {
  // Timer for the initial waiting-to-(ready|fakeReady) transition
  const timerRef = { current: null }

  if (state === "waiting") {
    const delay = Math.random() * 2500 + 1500
    const isFake = Math.random() < 0.3

    timerRef.current = setTimeout(() => {
      if (isFake) {
        setState("fakeReady")
      } else {
        setState("ready")
        setStartTime(Date.now())

        new Howl({
          src: ["/audio/ignite.mp3"],
          volume: 0.8 * volume,
        }).play()
      }
    }, delay)
  }

  return () => {
    clearTimeout(timerRef.current)
  }
}, [state])

useEffect(() => {
  // Separate timer for fakeReady -> ready so it isn't cleared
  // by the waiting-state cleanup when we flip to fakeReady.
  let fakeTimer = null

  if (state === "fakeReady") {
    // HARD CAP: fake state can NEVER last more than 1.8s
    fakeTimer = setTimeout(() => {
      setState("ready")
      setStartTime(Date.now())

      new Howl({
        src: ["/audio/ignite.mp3"],
        volume: 0.8 * volume,
      }).play()
    }, 800 + Math.random() * 1000)
  }

  return () => {
    clearTimeout(fakeTimer)
  }
}, [state])

  const startAudio = () => {
    if (audioStarted.current) return

    const howl = new Howl({
      src: ["/audio/ambient.mp3"],
      loop: true,
      volume: 0.3 * volume,
    })

    howl.play()
    ambientRef.current = howl
    audioStarted.current = true
  }

  const startGame = () => {
    setReaction(null)
    setState("waiting")
  }

  const click = () => {
    startAudio()

    if (state === "idle") return

    if (state === "waiting") {
      new Howl({
        src: ["/audio/fail.mp3"],
        volume: 0.7 * volume,
      }).play()

      setState("fail")
      return
    }

    if (state === "fakeReady") {
      // trap triggered: fake ready was a mind game
      new Howl({
        src: ["/audio/fail.mp3"],
        volume: 0.7 * volume,
      }).play()

      setState("fail")
      return
    }

    if (state === "ready") {
      const time = Date.now() - startTime
      setReaction(time)

      if (!best || time < best) {
        setBest(time)
        localStorage.setItem("best", time)
      }

      setState("done")
    }
  }

  const rank = (t) => {
    if (t < 250) return "ABYSSWALKER"
    if (t < 300) return "ASHEN HUNTER"
    if (t < 350) return "RUNE KEEPER"
    if (t < 400) return "HOLLOW KNIGHT"
    return "MARKED ONE"
  }

  return (
    <div
      onClick={click}
      className="relative flex items-center justify-center text-center overflow-hidden"
      style={{
        position: 'fixed',
        left: 0,
        top: 0,
        width: '100vw',
        height: '100vh',
        fontFamily: "'Uncial Antiqua', serif",
        backgroundImage: "url('/background.jpg')",
        backgroundSize: "cover",
        backgroundPosition: "center",
        filter: state === "fail" ? "brightness(0.7) saturate(1.5) hue-rotate(-30deg) blur(0.5px)" : "brightness(1) saturate(1) hue-rotate(0deg)",
        transition: state === "fail" ? "filter 0.15s ease-in-out" : "filter 0.3s ease-out",
      }}
    >
      {/* DARK OVERLAY */}
      <div className="absolute inset-0 bg-black/75" style={{ zIndex: 4 }} />

      {/* VOLUME CONTROL (bottom-left) */}
      <div className="volume-control" onClick={(e) => e.stopPropagation()}>
        <div className="volume-panel">
          <label className="volume-label">Volume {Math.round(volume * 100)}%</label>
          <input
            className="volume-slider"
            type="range"
            min={0}
            max={100}
            value={Math.round(volume * 100)}
            onChange={(e) => setVolume(Number(e.target.value) / 100)}
          />
        </div>
      </div>

      {/* FOG - oversized and offset so there are no visible edges while it animates */}
      <motion.img
        src="/fog.jpg"
        style={{ position: "absolute", left: '-40%', top: '-10%', width: "180%", height: "120%", objectFit: "cover", opacity: 0.46, zIndex: 3, pointerEvents: 'none' }}
        animate={{ x: [0, 80, 0] }}
        transition={{ duration: 20, repeat: Infinity }}
      />

      {/* RUNE: smooth appearance/disappearance with glow; particles appear when ready */}
      <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", pointerEvents: "none", zIndex: 6 }}>
        <motion.img
          src="/rune-circle.jpg"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={(state === "ready" || state === "fakeReady") ? { rotate: 360, opacity: 1, scale: 1 } : { rotate: 0, opacity: 0, scale: 0.8 }}
          transition={{
            rotate: { duration: 25, repeat: Infinity, ease: "linear" },
            opacity: state === "ready" ? { duration: 0.6, ease: "easeInOut" } : { duration: 0.5, ease: "easeInOut" },
            scale: { type: "spring", damping: 18, stiffness: 200, duration: 0.7 }
          }}
          style={{ 
            width: 'min(60vmin, 500px)', 
            height: "auto", 
            display: "block",
            filter: state === "ready" ? "drop-shadow(0 0 30px rgba(255,140,0,0.9))" : "drop-shadow(0 0 0px rgba(255,140,0,0))"
          }}
        />

        {/* Particle ambers */}
        {(state === "ready" || state === "fakeReady") && (
          <div style={{ position: "absolute", left: 0, top: 0, width: '100%', height: '100%', pointerEvents: "none", transformOrigin: 'center' }}>
            {Array.from({ length: 18 }).map((_, i) => {
              const left = 50 + (Math.random() - 0.5) * 160;
              const delay = Math.random() * 1.2;
              const size = 4 + Math.random() * 8;
              const top = 50 + Math.random() * 40;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 0, scale: 0.6 }}
                  animate={{ opacity: [0, 1, 0], y: [-10 - Math.random() * 40, -80 - Math.random() * 80], scale: [0.6, 1, 0.8] }}
                  transition={{ duration: 1.8 + Math.random() * 3.5, repeat: Infinity, delay, ease: "easeOut" }}
                  style={{
                    position: "absolute",
                    left: left + "%",
                    top: top + "%",
                    width: size,
                    height: size,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(255,220,160,1) 0%, rgba(255,140,0,0.9) 40%, rgba(255,80,0,0.6) 100%)",
                    boxShadow: "0 0 12px rgba(255,160,50,0.9)",
                    transform: "translate(-50%,-50%)",
                    pointerEvents: "none",
                  }}
                />
              )
            })}
          </div>
        )}
      </div>

      {/* UI */}
      <div style={{ position: 'relative', zIndex: 40, color: 'white', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', pointerEvents: 'auto', width: '100%' }}>
        <h1 className="text-7xl text-red-500 mb-10">
          CURSE REFLEX
        </h1>
        {best !== null && (
          <p style={{ marginBottom: 12 }}>Fastest Rite: {best} ms</p>
        )}

        {/* volume moved to bottom-left control */}

        {state === "idle" && (
          <>
            <p>Click to begin ritual</p>
            <button
              onClick={(e) => {
                e.stopPropagation()
                startGame()
              }}
              className="mt-8 cta-button"
            >
              <span className="gothic">INVOKE</span>
            </button>
          </>
        )}

        {state === "waiting" && (
          <p className="text-3xl">THE RITUAL AWAKENS...</p>
        )}

        {(state === "ready" || state === "fakeReady") && (
          <p className="text-6xl text-red-400">STRIKE NOW</p>
        )}

        {state === "fail" && (
          <>
            <p className="text-4xl text-red-600 mb-6">
              THE RITUAL BROKE
            </p>
            <button onClick={(e) => { e.stopPropagation(); startGame(); }} className="cta-button">RETRY</button>
          </>
        )}

        {state === "done" && (
          <>
            <p>{reaction} ms</p>
            <p>{rank(reaction)}</p>
            <button onClick={(e) => { e.stopPropagation(); startGame(); }} className="cta-button"><span className="gothic">REAWAKEN</span></button>
          </>
        )}
      </div>
    </div>
  )
}