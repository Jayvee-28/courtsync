function normalizeText(value) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9₱. ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function needsCourtListings(message) {
  const text = normalizeText(message);
  return /\b(find|recommend|suggest|show|list|search|cheapest|near me|what courts|which courts|what sports|which sports|available courts)\b/.test(text) ||
    /\b(?:do you have|is there|are there|any|what|which)\b.*\b(courts?|venues?|sports?|basketball|badminton|tennis|volleyball|pickleball)\b/.test(text) ||
    /\b(?:court|courts|venue|venues|sport|sports)\b.*\b(?:in|near|around)\b/.test(text) ||
    /\b(?:cheap|affordable|budget|lowest|closest)\b.*\b(courts?|venues?)\b/.test(text);
}

function courtListingsReply(message, courts) {
  const text = normalizeText(message);
  const activeCourts = courts.filter(court => ['active', 'available'].includes(normalizeText(String(court.status || 'active'))));
  const sport = activeCourts
    .map(court => String(court.sport_type || ''))
    .find(value => value && text.includes(normalizeText(value)));
  let matches = sport
    ? activeCourts.filter(court => normalizeText(String(court.sport_type || '')) === normalizeText(sport))
    : activeCourts;
  const locationMatch = text.match(/\b(?:in|near|around)\s+([a-z0-9 ]+?)(?=\s+\b(?:under|below|less|max|up to|for|with|on|at)\b|$)/);
  const location = locationMatch?.[1].trim();
  if (location && !['me', 'here', 'my area'].includes(location)) {
    matches = matches.filter(court => normalizeText(String(court.location || '')).includes(location));
  }
  const priceLimitMatch = text.match(/\b(?:under|below|less than|max(?:imum)?|up to)\s*₱?\s*([\d,]+(?:\.\d{1,2})?)/);
  if (priceLimitMatch) {
    const priceLimit = Number(priceLimitMatch[1].replace(/,/g, ''));
    matches = matches.filter(court => Number(court.base_price) <= priceLimit);
  }
  if (/\b(cheap|cheapest|affordable|budget|lowest|least expensive)\b/.test(text)) {
    matches = [...matches].sort((a, b) => Number(a.base_price) - Number(b.base_price));
  }

  if (matches.length === 0) {
    return 'I couldn’t find an active court matching that request in the current listings. Try another sport, location, or price range, or browse all courts on the Home page.';
  }

  const listedCourts = matches.slice(0, 4).map(court => {
    const price = Number(court.base_price);
    const priceText = Number.isFinite(price) ? `₱${price.toFixed(2)}` : 'price not listed';
    const location = String(court.location || 'location not listed').trim();
    return `${String(court.name || 'Court').trim()} (${court.sport_type || 'sport not listed'}) — ${priceText}/hour, ${location}`;
  });
  const remaining = matches.length > listedCourts.length
    ? ` I found ${matches.length} matches; browse the Home page to see the rest.`
    : '';
  return `Here are active courts in the current listings:\n${listedCourts.join('\n')}${remaining} Evening bookings from 5:00 PM through 9:00 PM have a 20% peak-hour increase; check the selected slot for its total.`;
}

export function getChatbotReply(message, courts = []) {
  const text = normalizeText(message);

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(text)) {
    return 'Hi! I’m the CourtSync support assistant. Ask me about finding courts, booking, pricing, payments, cancellations, tickets, or squad lobbies.';
  }
  if (/\b(refund|cancel|cancellation|canceled|cancelled)\b/.test(text)) {
    return 'Open My Bookings to find a booking and use its cancel option when available. CourtSync changes the booking status but does not issue or verify refunds automatically. For refund questions or a court problem, submit a support ticket on this page or call 09924680736.';
  }
  if (needsCourtListings(text)) {
    return courtListingsReply(text, courts);
  }
  if (/\b(gcash|maya|payment|pay|paid|payment reference|wallet|charge)\b/.test(text)) {
    return 'CourtSync accepts a GCash or Maya payment method and reference at booking, but it does not charge a wallet or verify transfers. Pay using the venue’s instructions first, then submit the reference. Staff must verify it; the booking remains unpaid until an admin marks payment received.';
  }
  if (/\b(price|pricing|cost|rate|how much|fee|surge|peak hour|add on|addon)\b/.test(text)) {
    return 'Each court has its own listed base price per hour. A 20% peak-hour increase applies to bookings starting from 5:00 PM through 9:00 PM. Optional booking add-ons are a ball (₱50), scoreboard (₱150), and referee (₱300). Choose a court and time on the Home page to see the exact total.';
  }
  if (/\b(lobby|lobbies|squad|looking for group|lfg|join a game|public match|split)\b/.test(text)) {
    return 'To host, create a court booking and enable Public Match to open 1–20 spots. Other signed-in players can join after the host booking is confirmed and marked paid. Any per-player split is only an estimate: coordinate payment directly with the host because CourtSync does not collect or verify it. Players can leave from the lobby details page.';
  }
  if (/\b(ticket|support|contact|agent|unplayable|maintenance|broken|bug|issue|problem)\b/.test(text)) {
    return 'You can submit a support ticket using the form on this page. For an urgent court issue, call 09924680736. A submitted ticket is reviewed by the team; the assistant cannot see ticket updates or promise a refund.';
  }
  if (/\b(qr|ticket code|entry pass|receipt|scan)\b/.test(text)) {
    return 'After booking, open My Bookings to view the booking and its QR ticket, print the pass, or add the event to your calendar. Present the QR ticket at the venue; venue staff can scan it for check-in.';
  }
  if (/\b(my booking|my reservation|booking status|reservation status|booking history)\b/.test(text)) {
    return 'Sign in and open My Bookings to see your booking status, payment status, QR ticket, and available actions. I can’t access or disclose your personal booking records in this chat.';
  }
  if (/\b(register|sign up|create account|login|log in|sign in|password|account)\b/.test(text)) {
    return 'Create an account from Register with your name, email, and a password of at least 8 characters. Sign in before booking a court, joining a squad lobby, or viewing your bookings.';
  }
  if (/\b(available|availability|time slot|time slots|schedule|open slot|book|booking|reserve|reservation)\b/.test(text)) {
    return 'To book, sign in, choose a court on the Home page, select a future date and an available one-hour slot between 6:00 AM and 10:00 PM, then review the total and submit your GCash or Maya reference. Bookings start as pending and unpaid until staff review the booking and an admin verifies payment.';
  }
  if (/\b(what can you do|help|how can you help)\b/.test(text)) {
    return 'I can explain CourtSync’s court listings, booking steps and prices, manual payment references, cancellations, QR tickets, support tickets, and squad lobbies. I can’t access personal account or booking data. What would you like help with?';
  }

  return 'I don’t have enough CourtSync-specific information to answer that confidently. I can help with court listings, bookings, prices, payments, cancellations, QR tickets, and squad lobbies. For another issue, please submit a support ticket on this page.';
}
