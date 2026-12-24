"use client";
import { useRef, useEffect, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, Send } from "lucide-react";
import { conversation } from "../lib/guide";
import { products } from "../lib/coffee";
export default function Guide({ cart, out, change }) {
  const reply = useRef(conversation()),
    box = useRef(),
    mic = useRef(),
    model = useRef(),
    epoch = useRef(0);
  const [log, L] = useState([]),
    [text, T] = useState(""),
    [status, S] = useState(""),
    [listening, M] = useState(false),
    [voice, V] = useState(false),
    [ai, A] = useState(false),
    [waiting, W] = useState(false);
  useEffect(() => {
    let active = true;
    async function setup() {
      try {
        const api = window.LanguageModel;
        if (api && (await api.availability()) === "available") {
          const m = await api.create();
          if (active) {
            model.current = m;
            A(true);
          } else m.destroy();
        }
      } catch {}
    }
    setup();
    return () => {
      active = false;
      epoch.current++;
      mic.current?.abort();
      window.speechSynthesis?.cancel();
      model.current?.destroy();
    };
  }, []);
  useEffect(() => {
    box.current.scrollTop = box.current.scrollHeight;
  }, [log, waiting]);
  function speak(t) {
    if (!window.speechSynthesis) {
      S("Read aloud unavailable in this browser.");
      return;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t);
    u.lang = "en-US";
    u.onerror = (e) => {
      if (e.error !== "interrupted" && e.error !== "canceled")
        S("Read aloud unavailable. Your answer is shown above.");
    };
    speechSynthesis.speak(u);
  }
  async function send(raw, read = voice) {
    const q = raw.trim();
    if (!q || waiting) return;
    const turn = epoch.current;
    S("");
    T("");
    W(true);
    L((l) => [...l, { user: true, text: q }]);
    let input = q;
    // A device model can supply one tasting preference. Quantities, pricing and actions always use catalog logic.
    if (
      model.current &&
      !/allerg|medical|pregnan|decaf|nut|avoid|not |no |reset|start over|deliver|shipping|book|add |cart/i.test(
        q,
      )
    ) {
      try {
        const hint = (
          await Promise.race([
            model.current.prompt(
              "Classify this coffee flavor request as one single word fruity, balanced, bold, or none. If no flavor is described say none. Request: " +
                q,
            ),
            new Promise((resolve) => setTimeout(() => resolve("none"), 2200)),
          ])
        )
          .trim()
          .toLowerCase();
        if (["fruity", "balanced", "bold"].includes(hint)) input += " " + hint;
      } catch {
        A(false);
        model.current = null;
      }
    }
    if (turn !== epoch.current) return;
    const result = /allerg|medical|pregnan|nut.free|gluten/i.test(q)
      ? {
          text: "I cannot verify dietary or medical suitability from tasting notes. Please check with the roaster.",
        }
      : /book a table|reserve a table/i.test(q)
        ? {
            text: "This demo only helps you choose beans. No table was booked.",
          }
        : reply.current(input, out);
    L((l) => [...l, result]);
    W(false);
    if (read) speak(result.text);
  }
  function listen() {
    if (listening) {
      mic.current?.abort();
      M(false);
      return;
    }
    const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) {
      S(
        "Voice input is unavailable in this browser. Type your question below.",
      );
      return;
    }
    window.speechSynthesis?.cancel();
    S("");
    const rec = new Rec();
    mic.current = rec;
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.onresult = (e) => {
      V(true);
      send(e.results[0][0].transcript, true);
    };
    rec.onerror = (e) => {
      if (e.error !== "aborted")
        S("Voice unavailable. Check microphone access or type your question.");
      M(false);
    };
    rec.onend = () => M(false);
    try {
      M(true);
      rec.start();
    } catch {
      M(false);
      S("Microphone unavailable. Try typing.");
    }
  }
  return (
    <>
      <div className="panel" ref={box}>
        <div className="row fine">
          <span>
            {ai ? "On-device AI + catalog" : "Local catalog matching"}
          </span>
          <button
            className="link"
            onClick={() => {
              epoch.current++;
              mic.current?.abort();
              window.speechSynthesis?.cancel();
              reply.current = conversation();
              L([]);
              T("");
              W(false);
              S("");
            }}
          >
            Reset
          </button>
        </div>
        <div className="bubble">
          What do you enjoy in a cup? Tell me your taste, budget or how many
          people you’re brewing for.
        </div>
        {!log.length && (
          <div className="tabs">
            {["Fruity under $30", "20 cups under $20", "I like espresso"].map(
              (x) => (
                <button key={x} onClick={() => send(x)}>
                  {x}
                </button>
              ),
            )}
          </div>
        )}
        <div aria-live="polite">
          {log.map((x, k) => {
            const i = products.indexOf(x.product);
            return (
              <div key={k}>
                <div className={"bubble " + (x.user ? "mine" : "")}>
                  {x.text}
                </div>
                {k === log.length - 1 && i >= 0 && x.qty > 0 && (
                  <button
                    className="pill"
                    disabled={cart[i] + x.qty > 20 || out.includes(i)}
                    onClick={() => change(i, x.qty, true)}
                  >
                    Add {x.qty} × {x.product.name} · ${x.qty * x.product.price}
                  </button>
                )}
              </div>
            );
          })}
          {waiting && "Checking the catalog…"}
        </div>
      </div>
      <div className="compose">
        <div className="row">
          <button
            onClick={() => {
              if (!voice)
                speak(log.at(-1)?.text || "What coffee do you enjoy?");
              else window.speechSynthesis?.cancel();
              V(!voice);
            }}
          >
            {voice ? <Volume2 /> : <VolumeX />}Read aloud {voice ? "on" : "off"}
          </button>
          <button disabled={waiting} onClick={listen}>
            {listening ? <MicOff /> : <Mic />}
            {listening ? "Stop" : "Talk"}
          </button>
        </div>
        <p className="fine" style={{ marginBottom: 10 }}>
          Talk uses your browser’s speech service, which may process audio
          remotely. Spoken replies turn on after dictation.
        </p>
        {status && (
          <div role="status" className="notice">
            {status}
          </div>
        )}
        <form
          className="line"
          onSubmit={(e) => {
            e.preventDefault();
            send(text);
          }}
        >
          <input
            aria-label="Ask Brew Guide"
            value={text}
            onChange={(e) => T(e.target.value)}
            maxLength="240"
            placeholder="Ask about coffee…"
          />
          <button
            aria-label="Send"
            className="pill"
            disabled={!text.trim() || waiting}
          >
            <Send size={19} />
          </button>
        </form>
      </div>
    </>
  );
}
