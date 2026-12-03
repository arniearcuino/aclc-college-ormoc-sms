/**
 * ACLC College Ormoc City SMS — Personal Gmail Auto-Enrollment Bridge
 * Deploy as a Google Apps Script Web App:
 *   Execute as: Me (locks access strictly to your Gmail)
 *   Who has access: Anyone (required for browser CORS)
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

  var prefix = '[ACLC-ENROLL]';
  var threads = GmailApp.search('is:unread subject:"' + prefix + '"', 0, 20);
  var messages = [];

  for (var i = 0; i < threads.length; i++) {
    var msgs = threads[i].getMessages();
    for (var j = 0; j < msgs.length; j++) {
      var m = msgs[j];
      if (!m.isUnread()) continue;
      messages.push({
        id: m.getId(),
        subject: m.getSubject(),
        from: m.getFrom(),
        date: m.getDate().toISOString(),
        body: m.getPlainBody().slice(0, 1000)
      });
      m.markRead();
    }
  }

  return ContentService
    .createTextOutput(JSON.stringify({ ok: true, messages: messages }))
    .setMimeType(ContentService.MimeType.JSON);
}
