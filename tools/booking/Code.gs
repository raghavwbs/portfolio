/**
 * raghavg.me booking backend.
 * GET  ?action=slots  -> free 30 min slots from your Google Calendar
 * POST {start,name,email,note}  -> needs a short project note, books the slot, adds a Google Meet link,
 *                                  invites the visitor and emails you.
 * POST {type:'contact',name,email,note}  -> emails the contact form to CONTACT_TO, no booking.
 * Deploy: Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
 */
const CONFIG = {
  CALENDAR_ID: 'primary',              // the calendar that gets the bookings
  BUSY_CALENDARS: ['primary'],         // calendars checked for clashes (add more ids if shared with you)
  TIMEZONE: 'Europe/London',
  // Keep these the same as `hours` in assets/site.js.
  // Opening hours per weekday (1 = Monday ... 7 = Sunday), London time. Missing day = closed.
  HOURS: {
    1: ['17:00', '21:00'], 5: ['17:00', '21:00'],
    2: ['19:00', '21:00'], 3: ['19:00', '21:00'], 4: ['19:00', '21:00'],
    6: ['09:00', '17:00'],
  },
  STEP_MIN: 30,                        // a new slot every 30 min
  DURATION_MIN: 30,
  DAYS_AHEAD: 15,
  MIN_NOTICE_HOURS: 24,
  MAX_BOOKINGS_PER_EMAIL: 2,           // per 6 hours, stops spam filling the calendar
  CONTACT_TO: 'contact@raghavg.me',    // contact form messages go here
  MAX_MESSAGES_PER_EMAIL: 3,           // per 6 hours
  MAX_MESSAGES_TOTAL: 40,              // per 6 hours, protects the daily email limit
  TITLE: 'Intro call: Raghav x {name}',
};

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'slots';
  if (action !== 'slots') return json_({ok: false, error: 'unknown_action'});
  const cache = CacheService.getScriptCache();
  const hit = cache.get('slots');
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  const out = JSON.stringify({ok: true, tz: CONFIG.TIMEZONE, duration: CONFIG.DURATION_MIN, slots: freeSlots_().map(d => d.toISOString())});
  cache.put('slots', out, 120);
  return ContentService.createTextOutput(out).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return json_({ok: false, error: 'bad_request'}); }
  if (b.website) return json_({ok: true});                     // honeypot: bots fill the hidden field
  if (b.type === 'contact') return contact_(b);
  const name = String(b.name || '').trim().slice(0, 80);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 120);
  const note = String(b.note || '').trim().slice(0, 600);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ok: false, error: 'invalid'});
  if (note.length < 10) return json_({ok: false, error: 'note'});          // project details are required
  const start = new Date(b.start);
  if (isNaN(start)) return json_({ok: false, error: 'invalid'});
  if (!candidates_().some(d => d.getTime() === start.getTime())) return json_({ok: false, error: 'taken'});
  const end = new Date(start.getTime() + CONFIG.DURATION_MIN * 60000);

  const cache = CacheService.getScriptCache();
  const key = 'n:' + email;
  const count = Number(cache.get(key) || 0);
  if (count >= CONFIG.MAX_BOOKINGS_PER_EMAIL) return json_({ok: false, error: 'limit'});

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    if (busy_(start, end).some(x => start.getTime() < x.end && end.getTime() > x.start)) return json_({ok: false, error: 'taken'});
    const ev = Calendar.Events.insert({
      summary: CONFIG.TITLE.replace('{name}', name),
      description: 'Booked from raghavg.me\n\nName: ' + name + '\nEmail: ' + email + (note ? '\n\nWhat it\'s about:\n' + note : ''),
      start: {dateTime: start.toISOString(), timeZone: CONFIG.TIMEZONE},
      end: {dateTime: end.toISOString(), timeZone: CONFIG.TIMEZONE},
      attendees: [{email: email, displayName: name}],
      conferenceData: {createRequest: {requestId: Utilities.getUuid(), conferenceSolutionKey: {type: 'hangoutsMeet'}}},
      reminders: {useDefault: true},
    }, CONFIG.CALENDAR_ID, {conferenceDataVersion: 1, sendUpdates: 'all'});
    cache.put(key, String(count + 1), 21600);
    cache.remove('slots');
    const when = Utilities.formatDate(start, CONFIG.TIMEZONE, 'EEE d MMM, HH:mm');
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'New intro call: ' + name + ', ' + when,
      name + ' (' + email + ') booked a 30 min call for ' + when + ' (London time).\n\n' +
      (note ? 'What it\'s about:\n' + note + '\n\n' : '') + 'Meet: ' + (ev.hangoutLink || 'see the calendar event') + '\n' + ev.htmlLink);
    return json_({ok: true, start: start.toISOString(), end: end.toISOString(), meet: ev.hangoutLink || ''});
  } finally {
    lock.releaseLock();
  }
}

// contact form: one email with all the details, reply goes straight to the visitor
function contact_(b) {
  const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 120);
  const note = String(b.note || '').trim().slice(0, 1500);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return json_({ok: false, error: 'invalid'});
  if (note.length < 10) return json_({ok: false, error: 'note'});
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const cache = CacheService.getScriptCache(), key = 'c:' + email;
    const mine = Number(cache.get(key) || 0), all = Number(cache.get('c-all') || 0);
    if (mine >= CONFIG.MAX_MESSAGES_PER_EMAIL || all >= CONFIG.MAX_MESSAGES_TOTAL) return json_({ok: false, error: 'limit'});
    MailApp.sendEmail({to: CONFIG.CONTACT_TO, replyTo: email, subject: 'Contact Form - ' + name,
      body: 'Name: ' + name + '\nEmail: ' + email + '\n\nProject details:\n' + note});
    cache.put(key, String(mine + 1), 21600);
    cache.put('c-all', String(all + 1), 21600);
    return json_({ok: true});
  } finally {
    lock.releaseLock();
  }
}

// every slot in the window that matches the rules, ignoring clashes
function candidates_() {
  const now = Date.now(), seen = {}, out = [];
  for (let d = 0; d <= CONFIG.DAYS_AHEAD + 1; d++) {
    const day = new Date(now + d * 864e5);
    const ymd = Utilities.formatDate(day, CONFIG.TIMEZONE, 'yyyy-MM-dd');
    if (seen[ymd]) continue; seen[ymd] = 1;
    const hours = CONFIG.HOURS[Number(Utilities.formatDate(day, CONFIG.TIMEZONE, 'u'))];
    if (!hours) continue;
    const open = Utilities.parseDate(ymd + ' ' + hours[0], CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm').getTime();
    const close = Utilities.parseDate(ymd + ' ' + hours[1], CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm').getTime();
    for (let t = open; t + CONFIG.DURATION_MIN * 60000 <= close; t += CONFIG.STEP_MIN * 60000) {
      if (t >= now + CONFIG.MIN_NOTICE_HOURS * 36e5 && t <= now + CONFIG.DAYS_AHEAD * 864e5) out.push(new Date(t));
    }
  }
  return out;
}

function freeSlots_() {
  const c = candidates_();
  if (!c.length) return [];
  const last = new Date(c[c.length - 1].getTime() + CONFIG.DURATION_MIN * 60000);
  const busy = busy_(c[0], last);
  return c.filter(s => {
    const e = s.getTime() + CONFIG.DURATION_MIN * 60000;
    return !busy.some(b => s.getTime() < b.end && e > b.start);
  });
}

function busy_(from, to) {
  const res = Calendar.Freebusy.query({
    timeMin: from.toISOString(), timeMax: to.toISOString(), timeZone: CONFIG.TIMEZONE,
    items: CONFIG.BUSY_CALENDARS.map(id => ({id: id})),
  });
  const out = [];
  Object.keys(res.calendars || {}).forEach(id => (res.calendars[id].busy || []).forEach(b =>
    out.push({start: new Date(b.start).getTime(), end: new Date(b.end).getTime()})));
  return out;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Run this once from the editor to check it works and to approve access.
function testSlots() {
  Logger.log(freeSlots_().slice(0, 8).map(d => Utilities.formatDate(d, CONFIG.TIMEZONE, 'EEE d MMM HH:mm')));
}
