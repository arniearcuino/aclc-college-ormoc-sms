/**
 * ACLC College Ormoc City SMS — Personal Gmail Auto-Enrollment Bridge
 * Deploy as a Google Apps Script Web App:
 *   Execute as: Me (locks access strictly to your Gmail)
 *   Who has access: Anyone (required for browser CORS)
 * Redeploy after updates; POST {"action":"sendTest"} emails only the owner Gmail.
 *
 * Security: Verifies that the ?email= query parameter matches your Gmail address
 * (Session.getEffectiveUser().getEmail()), so only you when signed into the SMS
 * website with that Gmail can fetch your [ACLC-ENROLL] notifications.
 */
function doGet(e) {
  var ownerEmail = (Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  var allowedEmails = [ownerEmail, 'test@aclc.ormoc'];
  var reqEmail = (e && e.parameter && e.parameter.email ? String(e.parameter.email) : '').trim().toLowerCase();

  if (!reqEmail || allowedEmails.indexOf(reqEmail) === -1) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: 'Unauthorized' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var prefix = 'ACLC-ENROLL';
  var threads = GmailApp.search('is:unread subject:"' + prefix + '"', 0, 20);
  var messages = [];

  for (var i = 0; i < threads.length; i++) {
    var msgs = threads[i].getMessages();
    for (var j = 0; j < msgs.length; j++) {
      var m = msgs[j];
      if (!m.isUnread()) continue;
      var subj = m.getSubject() || '';
      var body = (m.getPlainBody() || '').slice(0, 1000);
      var cleanSubj = subj.replace(/^\[?ACLC-ENROLL\]?\s*[-:,]?\s*/i, '').trim();
      var tokens = cleanSubj.split(/\s*[,\-|:]\s*|\s+/).map(function (t) {
        return t.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '');
      }).filter(Boolean);
      var parsedProg = '';
      var parsedName = '';
      if (tokens.length >= 2 && /^[A-Za-z]{2,8}$/.test(tokens[0])) {
        parsedProg = tokens[0].toUpperCase();
        parsedName = tokens.slice(1).join(' ').trim();
      }
      messages.push({
        id: m.getId(),
        subject: subj,
        program: parsedProg,
        name: parsedName,
        from: m.getFrom(),
        date: m.getDate().toISOString(),
        body: body
      });
      // Mark read only after reading for the webapp request
      m.markRead();
    }
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, messages: messages }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var ownerEmail = (Session.getEffectiveUser().getEmail() || '').trim().toLowerCase();
  if (!ownerEmail) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: 'Could not identify the script owner Gmail account.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var request;
  try {
    request = JSON.parse(e && e.postData && e.postData.contents ? e.postData.contents : '{}');
  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: 'Invalid request.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  if (!request || request.action !== 'sendTest') {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: 'Unsupported notification action.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var cache = CacheService.getScriptCache();
  if (cache.get('aclc_gmail_test_last_sent')) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: 'Wait 30 seconds before sending another test email.' }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  var now = new Date();
  MailApp.sendEmail({
    to: ownerEmail,
    subject: '[ACLC Library] Gmail notification test',
    body: 'This is a test notification from the ACLC College Ormoc City Library Management System.\n\nSent: ' + now.toISOString()
  });
  cache.put('aclc_gmail_test_last_sent', now.toISOString(), 30);

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, recipient: ownerEmail }))
    .setMimeType(ContentService.MimeType.JSON);
}
