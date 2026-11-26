const inbox = document.querySelector('[aria-labelledby="inbox-title"]');
const emailList = inbox.querySelector('#email-list');
const loadStatus = inbox.querySelector('#email-load-status');
const threadStatus = document.querySelector('#thread-status');
const threadMessages = document.querySelector('#thread-messages');
const draftForm = document.querySelector('#draft-form');
const draftInput = document.querySelector('#reply');
const saveDraftButton = document.querySelector('#save-draft');
const draftStatus = document.querySelector('#draft-status');
const searchInput = inbox.querySelector('input[type="search"]');
const senderInput = inbox.querySelector('#sender-filter');
const dateFrom = inbox.querySelector('#date-from');
const dateTo = inbox.querySelector('#date-to');
const [categoryFilter, priorityFilter, statusFilter] =
  inbox.querySelectorAll('select');

let emails = [];
let threadRequestNumber = 0;
let selectedEmailId = null;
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
  } catch (error) {
    if (requestNumber !== threadRequestNumber) return;
    draftStatus.textContent = `Could not load saved draft: ${error.message}`;
    draftInput.disabled = false;
    saveDraftButton.disabled = false;
  }
}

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

loadEmails();
