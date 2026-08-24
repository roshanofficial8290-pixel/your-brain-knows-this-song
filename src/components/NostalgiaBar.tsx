import { useState } from "react";
import { RotateCw, Sparkles } from "lucide-react";

const messages = [
  "You’ve definitely heard this one before.",
  "Nikhil definitely had this on repeat. 💀",
  "Some songs never really leave us.",
  "Ankit, your brain requested this one. 🧠",
  "You know the words. Be honest.",
  "Ashish, don’t skip your childhood. 😂",
  "A little trip back in time.",
  "Manish, we found your old anthem. 😭",
  "Wait… your brain remembers this.",
  "Harshit, you’re not escaping this memory. 😂",
  "Remember when this was everywhere?",
  "This song takes you somewhere, doesn’t it?",
  "You forgot this one existed, didn’t you?",
  "Your childhood just unlocked a memory.",
  "One song. A thousand memories.",
];

export function NostalgiaBar() {
  const [index, setIndex] = useState(0);
  const [changing, setChanging] = useState(false);

  const refreshMessage = () => {
    if (changing) return;
    setChanging(true);
    window.setTimeout(() => {
      setIndex((current) => {
        let next = Math.floor(Math.random() * messages.length);
        while (next === current && messages.length > 1) {
          next = Math.floor(Math.random() * messages.length);
        }
        return next;
      });
      setChanging(false);
    }, 180);
  };

  return (
    <div className="nostalgia-message-bar" role="status" aria-live="polite">
      <div className={`nostalgia-message ${changing ? "is-changing" : ""}`}>
        <Sparkles aria-hidden="true" className="nostalgia-message-icon" />
        <span>{messages[index]}</span>
      </div>
      <button
        type="button"
        className="nostalgia-refresh"
        onClick={refreshMessage}
        aria-label="Show another nostalgic message"
      >
        <RotateCw aria-hidden="true" />
        <span>refresh</span>
      </button>
    </div>
  );
}
