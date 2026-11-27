const inbox = document.querySelector('[aria-labelledby="inbox-title"]');
const emailList = inbox.querySelector('#email-list');
const loadStatus = inbox.querySelector('#email-load-status');
const connectGmailLink = document.querySelector('#connect-gmail');
const authStatus = document.querySelector('#auth-status');
const syncButton = document.querySelector('#sync-inbox');
const syncStatus = document.querySelector('#sync-status');
const threadStatus = document.querySelector('#thread-status');
const threadMessages = document.querySelector('#thread-messages');
const aiConsent = document.querySelector('#ai-share-consent');
const aiInstruction = document.querySelector('#ai-instruction');
const aiStatus = document.querySelector('#ai-status');
const aiResult = document.querySelector('#ai-result');
const aiButtons = [...document.querySelectorAll('[data-ai-action]')];
const draftForm = document.querySelector('#draft-form');
const draftInput = document.querySelector('#reply');
const saveDraftButton = document.querySelector('#save-draft');
const draftStatus = document.querySelector('#draft-status');
const reviewSendButton = document.querySelector('#review-send');
const sendDialog = document.querySelector('#send-dialog');
const sendRecipient = document.querySelector('#send-recipient');
const sendPreview = document.querySelector('#send-preview');
const sendStatus = document.querySelector('#send-status');
const cancelSendButton = document.querySelector('#cancel-send');
const confirmSendButton = document.querySelector('#confirm-send');
const searchInput = inbox.querySelector('input[type="search"]');
const senderInput = inbox.querySelector('#sender-filter');
const dateFrom = inbox.querySelector('#date-from');
const dateTo = inbox.querySelector('#date-to');
const [categoryFilter, priorityFilter, statusFilter] =
  inbox.querySelectorAll('select');

let emails = [];
let threadRequestNumber = 0;
let selectedEmailId = null;
let pendingDemoSend = null;
const categoryValues = {
  client: 'client',
  invoice: 'facture',
  appointment: 'rendez-vous',
  newsletter: 'newsletter',
  'likely spam': 'spam probable',
  other: 'autre',
};
const statusValues = {
  'to process': 'à traiter',
  'draft ready': 'brouillon prêt',
  replied: 'répondu',
  ignored: 'ignoré',
};

function renderEmails() {
  emailList.replaceChildren();

  emails.forEach((email) => {
    const card = document.createElement('article');
    const openButton = document.createElement('button');
    const title = document.createElement('h3');
    const details = document.createElement('p');
    const received = document.createElement('time');
    const body = document.createElement('p');

    openButton.type = 'button';
    openButton.className = 'email-select';
    openButton.textContent = 'View conversation';
    openButton.setAttribute('aria-pressed', 'false');
    title.textContent = `${email.sender} — ${email.subject}`;
    details.textContent =
      `Category: ${email.category} · ` +
      `Priority: ${email.priority} · ` +
      `Status: ${email.status}`;

    received.dateTime = email.received_at;
    received.textContent = new Date(email.received_at).toLocaleString();

    body.textContent = email.body_text;

    openButton.addEventListener('click', () => openConversation(email, openButton));
    card.append(title, details, received, body, openButton);
    emailList.append(card);
  });

  updateInbox();
}

function updateReviewSendButton() {
  reviewSendButton.disabled = selectedEmailId === null || !draftInput.value.trim();
}

async function openConversation(email, selectedButton) {
  const requestNumber = ++threadRequestNumber;
  selectedEmailId = email.id;
  emailList.querySelectorAll('.email-select').forEach((button) => {
    button.setAttribute('aria-pressed', String(button === selectedButton));
  });
  threadMessages.replaceChildren();
  threadStatus.textContent = `Loading conversation: ${email.subject}…`;
  draftInput.value = '';
  draftInput.disabled = true;
  saveDraftButton.disabled = true;
  reviewSendButton.disabled = true;
  aiConsent.checked = false;
  aiResult.replaceChildren();
  aiStatus.textContent = 'Loading conversation…';
  aiButtons.forEach((button) => { button.disabled = true; });
  draftStatus.textContent = 'Loading saved draft…';

  try {
    const response = await fetch(`/emails/${encodeURIComponent(email.id)}/thread`);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Could not load this conversation');
    }
    if (requestNumber !== threadRequestNumber) return;

    data.emails.forEach((message) => {
      const article = document.createElement('article');
      article.className = 'thread-message';
      const heading = document.createElement('h3');
      const received = document.createElement('time');
      const body = document.createElement('p');

      heading.textContent = `${message.sender} — ${message.subject}`;
      received.dateTime = message.received_at;
      received.textContent = new Date(message.received_at).toLocaleString();
      body.textContent = message.body_text;
      article.append(heading, received, body);
      threadMessages.append(article);
    });

    threadStatus.textContent = `${data.emails.length} message${data.emails.length === 1 ? '' : 's'} in this conversation.`;
    aiStatus.textContent = 'Choose an AI action. The conversation is sent only after you check the consent box and request an action.';
    aiButtons.forEach((button) => { button.disabled = false; });
  } catch (error) {
    if (requestNumber !== threadRequestNumber) return;
    threadStatus.textContent = `Could not load conversation: ${error.message}`;
    return;
  }

  try {
    const response = await fetch(`/emails/${encodeURIComponent(email.id)}/draft`);
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Could not load this draft');
    }
    if (requestNumber !== threadRequestNumber) return;

    draftInput.value = data.draft?.body_text ?? '';
    draftStatus.textContent = data.draft ? 'Saved draft loaded.' : 'No saved draft for this email yet.';
    draftInput.disabled = false;
    saveDraftButton.disabled = false;
    updateReviewSendButton();
  } catch (error) {
    if (requestNumber !== threadRequestNumber) return;
    draftStatus.textContent = `Could not load saved draft: ${error.message}`;
    draftInput.disabled = false;
    saveDraftButton.disabled = false;
    updateReviewSendButton();
  }
}

aiButtons.forEach((button) => {
  button.addEventListener('click', async () => {
    if (selectedEmailId === null) return;
    const action = button.dataset.aiAction;
    if (!aiConsent.checked) {
      aiStatus.textContent = 'Check the consent box before sharing this conversation with the AI provider.';
      return;
    }

    aiButtons.forEach((item) => { item.disabled = true; });
    aiStatus.textContent = 'Requesting AI assistance…';
    aiResult.replaceChildren();
    try {
      const response = await fetch(`/emails/${encodeURIComponent(selectedEmailId)}/assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          share_with_ai: true,
          instruction: aiInstruction.value,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI request failed');

      const result = data.result;
      if (action === 'draft_reply') {
        draftInput.value = result.draft;
        draftStatus.textContent = 'AI draft generated. Review and edit it before saving or recording a reply.';
        updateReviewSendButton();
        const text = document.createElement('p');
        text.textContent = 'Draft added to the reply box for your review. It has not been sent.';
        aiResult.append(text);
      } else if (action === 'suggest_actions') {
        const list = document.createElement('ul');
        result.actions.forEach((item) => {
          const row = document.createElement('li');
          row.textContent = item;
          list.append(row);
        });
        aiResult.append(list);
      } else {
        const output = document.createElement('p');
        output.textContent = action === 'summarize'
          ? result.summary
          : `Category: ${result.category} · Priority: ${result.priority} · Review suggested: ${result.needs_review ? 'yes' : 'no'}`;
        aiResult.append(output);
      }
      aiStatus.textContent = 'AI result ready. Check it for accuracy before acting.';
    } catch (error) {
      aiStatus.textContent = `AI assistance unavailable: ${error.message}`;
    } finally {
      aiConsent.checked = false;
      aiButtons.forEach((item) => { item.disabled = selectedEmailId === null; });
    }
  });
});

function createIdempotencyKey() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

draftInput.addEventListener('input', updateReviewSendButton);

reviewSendButton.addEventListener('click', () => {
  const email = emails.find((item) => String(item.id) === String(selectedEmailId));
  if (!email || !draftInput.value.trim()) return;

  pendingDemoSend = {
    emailId: email.id,
    bodyText: draftInput.value,
    idempotencyKey: createIdempotencyKey(),
  };
  sendRecipient.textContent = `To: ${email.sender}`;
  sendPreview.textContent = pendingDemoSend.bodyText;
  sendStatus.textContent = '';
  confirmSendButton.disabled = false;
  sendDialog.showModal();
});

cancelSendButton.addEventListener('click', () => {
  pendingDemoSend = null;
  sendDialog.close();
});

confirmSendButton.addEventListener('click', async () => {
  if (!pendingDemoSend) return;
  const attempt = pendingDemoSend;
  confirmSendButton.disabled = true;
  sendStatus.textContent = 'Recording demo reply…';

  try {
    const response = await fetch(`/emails/${encodeURIComponent(attempt.emailId)}/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        body_text: attempt.bodyText,
        idempotency_key: attempt.idempotencyKey,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Could not record this demo reply');
    }

    draftStatus.textContent = data.created
      ? 'Demo reply recorded locally; no email was delivered.'
      : 'This demo reply was already recorded; no duplicate was created.';
    pendingDemoSend = null;
    sendDialog.close();
  } catch (error) {
    sendStatus.textContent = `Could not record demo reply: ${error.message}. You can retry safely.`;
    confirmSendButton.disabled = false;
  }
});

draftForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const emailId = selectedEmailId;
  if (emailId === null) return;

  saveDraftButton.disabled = true;
  draftStatus.textContent = 'Saving draft…';
  try {
    const response = await fetch(`/emails/${encodeURIComponent(emailId)}/draft`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body_text: draftInput.value }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Could not save this draft');
    }
    if (selectedEmailId === emailId) {
      draftStatus.textContent = `Draft saved at ${new Date(data.draft.updated_at).toLocaleString()}.`;
    }
  } catch (error) {
    if (selectedEmailId === emailId) {
      draftStatus.textContent = `Could not save draft: ${error.message}`;
    }
  } finally {
    if (selectedEmailId === emailId) saveDraftButton.disabled = false;
  }
});

function updateInbox() {
  const query = searchInput.value.trim().toLowerCase();
  const senderQuery = senderInput.value.trim().toLowerCase();
  const emailCards = emailList.querySelectorAll('article');

  emailCards.forEach((card) => {
    const text = card.textContent.toLowerCase();
    const details = card.querySelector('p').textContent.toLowerCase();
    const sender = card.querySelector('h3').textContent.toLowerCase();
    const receivedDate = card.querySelector('time').dateTime.slice(0, 10);

    const category = details.match(/category:\s*([^·]+)/)?.[1].trim() ?? '';
    const priority = details.match(/priority:\s*(\d+)/)?.[1] ?? '';
    const status = details.match(/status:\s*(.+)$/)?.[1].trim() ?? '';

    const matchesSearch = text.includes(query);
    const matchesSender = sender.includes(senderQuery);
    const matchesCategory =
      categoryFilter.value === 'All categories' ||
      category === (categoryValues[categoryFilter.value.toLowerCase()] ?? categoryFilter.value.toLowerCase());
    const matchesPriority =
      priorityFilter.value === 'All priorities' ||
      priority === priorityFilter.value;
    const matchesStatus =
      statusFilter.value === 'All statuses' ||
      status === (statusValues[statusFilter.value.toLowerCase()] ?? statusFilter.value.toLowerCase());
    const matchesFromDate = !dateFrom.value || receivedDate >= dateFrom.value;
    const matchesToDate = !dateTo.value || receivedDate <= dateTo.value;

    card.hidden = !(
      matchesSearch &&
      matchesSender &&
      matchesCategory &&
      matchesPriority &&
      matchesStatus &&
      matchesFromDate &&
      matchesToDate
    );
  });
}

searchInput.addEventListener('input', updateInbox);
senderInput.addEventListener('input', updateInbox);
dateFrom.addEventListener('change', updateInbox);
dateTo.addEventListener('change', updateInbox);
categoryFilter.addEventListener('change', updateInbox);
priorityFilter.addEventListener('change', updateInbox);
statusFilter.addEventListener('change', updateInbox);
inbox.querySelector('form').addEventListener('submit', (event) => event.preventDefault());

async function loadEmails() {
  loadStatus.textContent = 'Loading emails…';
  try {
    const response = await fetch('/emails');
    if (!response.ok) {
      throw new Error('Could not load emails');
    }

    const data = await response.json();
    emails = data.emails;
    renderEmails();
    loadStatus.textContent = `${emails.length} emails loaded.`;
  } catch (error) {
    loadStatus.textContent = `Could not load emails: ${error.message}`;
  }
}

async function loadAuthStatus() {
  syncButton.disabled = true;
  try {
    const response = await fetch('/auth/status');
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Could not check Gmail connection');
    if (data.connected) {
      const scopes = data.scope.split(/\s+/).filter(Boolean);
      const canReadInbox = scopes.includes('https://www.googleapis.com/auth/gmail.readonly');
      authStatus.textContent = canReadInbox
        ? 'Gmail connected with read-only inbox access.'
        : 'Gmail connected. Reconnect and approve read-only inbox access before syncing.';
      connectGmailLink.hidden = canReadInbox;
      syncButton.disabled = !canReadInbox;
    } else {
      authStatus.textContent = 'Gmail is not connected.';
      connectGmailLink.hidden = false;
      syncButton.disabled = true;
    }
  } catch (error) {
    authStatus.textContent = `Could not check Gmail connection: ${error.message}`;
    syncButton.disabled = true;
  }
}

syncButton.addEventListener('click', async () => {
  syncButton.disabled = true;
  syncStatus.textContent = 'Syncing up to 30 recent Gmail messages…';
  try {
    const response = await fetch('/sync', { method: 'POST' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Inbox sync failed');
    syncStatus.textContent = `Inbox sync complete. ${data.imported} new messages imported.`;
    await loadEmails();
  } catch (error) {
    syncStatus.textContent = `Inbox sync failed: ${error.message}`;
  } finally {
    await loadAuthStatus();
  }
});

loadEmails();
loadAuthStatus();
