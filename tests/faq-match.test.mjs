import test from "node:test";
import assert from "node:assert/strict";

import { findClosestFaq } from "../src/faq-match.js";

const faqs = [
  { faq_id: 1, question: "문의가 접수되었는지 어떻게 확인할 수 있나요?" },
  { faq_id: 2, question: "내부 심의는 왜 필요한가요?" },
  { faq_id: 3, question: "답변은 언제 받을 수 있나요?" },
];

test("matches a partial Korean FAQ question", () => {
  assert.equal(findClosestFaq("내부 심의는", faqs)?.faq_id, 2);
});

test("matches a similar shortened question", () => {
  assert.equal(findClosestFaq("답변 언제", faqs)?.faq_id, 3);
});

test("returns null for an unrelated question", () => {
  assert.equal(findClosestFaq("오늘 점심 메뉴", faqs), null);
});
