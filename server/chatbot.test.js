import test from 'node:test';
import assert from 'node:assert/strict';
import { getChatbotReply, needsCourtListings } from './chatbot.js';

test('payment answers explain manual verification instead of claiming wallet processing', () => {
  const reply = getChatbotReply('Can I pay with GCash?');
  assert.match(reply, /does not charge a wallet or verify transfers/i);
  assert.match(reply, /remains unpaid/i);
});

test('refund answers do not promise a full refund', () => {
  const reply = getChatbotReply('Can I get a refund if I cancel?');
  assert.match(reply, /does not issue or verify refunds automatically/i);
  assert.doesNotMatch(reply, /full refund/i);
});

test('court discovery can filter current listings by sport and price', () => {
  const courts = [
    { name: 'Hoops', sport_type: 'Basketball', location: 'Cebu', base_price: 500, status: 'active' },
    { name: 'Badminton Hall', sport_type: 'Badminton', location: 'Cebu', base_price: 300, status: 'active' },
    { name: 'Closed Court', sport_type: 'Basketball', location: 'Cebu', base_price: 200, status: 'inactive' },
  ];

  assert.equal(needsCourtListings('Find the cheapest basketball court under 600'), true);
  const reply = getChatbotReply('Find the cheapest basketball court under 600', courts);
  assert.match(reply, /Hoops \(Basketball\)/);
  assert.doesNotMatch(reply, /Badminton Hall|Closed Court/);
});

test('court discovery can answer inventory and location questions', () => {
  const courts = [
    { name: 'Hoops', sport_type: 'Basketball', location: 'Lapu-Lapu City', base_price: 500, status: 'active' },
    { name: 'Badminton Hall', sport_type: 'Badminton', location: 'Cebu City', base_price: 300, status: 'active' },
  ];

  assert.equal(needsCourtListings('Do you have basketball courts in Lapu-Lapu?'), true);
  const reply = getChatbotReply('Do you have basketball courts in Lapu-Lapu?', courts);
  assert.match(reply, /Hoops \(Basketball\)/);
  assert.doesNotMatch(reply, /Badminton Hall/);
});

test('unknown questions do not receive invented system details', () => {
  const reply = getChatbotReply('What is the weather tomorrow?');
  assert.match(reply, /don’t have enough CourtSync-specific information/i);
});
