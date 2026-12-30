import assert from "node:assert/strict";
import test from "node:test";
import { cleanSpeechText } from "../components/chat/useVoiceChat.ts";

test("speech text removes markdown syntax and URLs while retaining readable text", () => {
  const cleaned = cleanSpeechText(
    "## Product details\n- **Soft** shawl from [our catalog](https://shop.example/items/1).\nVisit https://shop.example for more.\n> _Hand finished_"
  );

  assert.equal(
    cleaned,
    "Product details\nSoft shawl from our catalog.\nVisit for more.\nHand finished"
  );
  assert.doesNotMatch(cleaned, /https?:\/\/|[*_#\[\]()>]/);
});
