const inbox = document.querySelector('[aria-labelledby="inbox-title"]');
const emailList = inbox.querySelector('#email-list');
const loadStatus = inbox.querySelector('#email-load-status');
const searchInput = inbox.querySelector('input[type="search"]');
const senderInput = inbox.querySelector('#sender-filter');
const dateFrom = inbox.querySelector('#date-from');
const dateTo = inbox.querySelector('#date-to');
const [categoryFilter, priorityFilter, statusFilter] =
  inbox.querySelectorAll('select');

let emails = [];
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
    const title = document.createElement('h3');
    const details = document.createElement('p');
    const received = document.createElement('time');
    const body = document.createElement('p');

    title.textContent = `${email.sender} — ${email.subject}`;
    details.textContent =
      `Category: ${email.category} · ` +
      `Priority: ${email.priority} · ` +
      `Status: ${email.status}`;

    received.dateTime = email.received_at;
    received.textContent = new Date(email.received_at).toLocaleString();

    body.textContent = email.body_text;

    card.append(title, details, received, body);
    emailList.append(card);
  });

  updateInbox();
}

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
