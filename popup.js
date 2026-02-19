// Set date in masthead
document.getElementById('dateLine').textContent =
  new Date().toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' });

const input    = document.getElementById('query');
const btn      = document.getElementById('searchBtn');
const statusEl = document.getElementById('status');
const resultEl = document.getElementById('result');

function setStatus(html) {
  statusEl.style.display = 'flex';
  resultEl.style.display = 'none';
  statusEl.innerHTML = html;
}

function showResult(html) {
  statusEl.style.display = 'none';
  resultEl.style.display = 'block';
  resultEl.innerHTML = html;
}

async function search() {
  const q = input.value.trim();
  if (!q) return;

  setStatus('<span class="spinner"></span> Searching Wikipedia…');

  try {
    // Step 1: search for closest matching page title
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&origin=*&srlimit=1`;
    const searchRes = await fetch(searchUrl);
    const searchData = await searchRes.json();

    const hits = searchData?.query?.search;
    if (!hits || hits.length === 0) {
      setStatus('<span class="error-msg">No results found. Try a different search term.</span>');
      return;
    }

    const pageTitle = hits[0].title;

    // Step 2: fetch extract for that page
    const extractUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro&explaintext&titles=${encodeURIComponent(pageTitle)}&format=json&origin=*`;
    const extractRes = await fetch(extractUrl);
    const extractData = await extractRes.json();

    const pages = extractData?.query?.pages;
    const page  = pages[Object.keys(pages)[0]];

    if (!page || page.missing !== undefined) {
      setStatus('<span class="error-msg">Article not found.</span>');
      return;
    }

    // Trim extract to ~4 sentences
    const extract   = page.extract || '';
    const sentences = extract.match(/[^.!?]+[.!?]+/g) || [];
    const snippet   = sentences.slice(0, 4).join(' ').trim() || extract.slice(0, 400);
    const wikiLink  = `https://en.wikipedia.org/wiki/${encodeURIComponent(pageTitle)}`;

    showResult(`
      <div class="result-title">${page.title}</div>
      <div class="result-meta">Wikipedia · The Free Encyclopedia</div>
      <div class="result-summary">${snippet}</div>
      <a class="read-more" href="${wikiLink}" target="_blank">Read full article on Wikipedia →</a>
    `);

  } catch (err) {
    setStatus('<span class="error-msg">Something went wrong. Check your connection.</span>');
    console.error(err);
  }
}

btn.addEventListener('click', search);
input.addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
