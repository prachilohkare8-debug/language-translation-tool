const API_URL = "https://api.mymemory.translated.net/get";

const sourceText = document.querySelector("#source-text");
const sourceLanguage = document.querySelector("#source-language");
const targetLanguage = document.querySelector("#target-language");
const translateButton = document.querySelector("#translate-button");
const swapButton = document.querySelector("#swap-button");
const copyButton = document.querySelector("#copy-button");
const clearButton = document.querySelector("#clear-button");
const result = document.querySelector("#result");
const characterCount = document.querySelector("#character-count");
const message = document.querySelector("#message");
const buttonLabel = translateButton.querySelector(".button-label");
const loadingLabel = translateButton.querySelector(".loading-label");

let translatedText = "";

/** Decode HTML entities occasionally returned by the translation service. */
function decodeEntities(value) {
  const parser = new DOMParser();
  return parser.parseFromString(value, "text/html").documentElement.textContent;
}

function showMessage(text, type = "error") {
  message.textContent = text;
  message.className = `message${type === "success" ? " success" : ""}`;
  message.hidden = false;
}

function hideMessage() {
  message.hidden = true;
}

function setLoading(isLoading) {
  translateButton.disabled = isLoading;
  sourceLanguage.disabled = isLoading;
  targetLanguage.disabled = isLoading;
  swapButton.disabled = isLoading;
  buttonLabel.hidden = isLoading;
  loadingLabel.hidden = !isLoading;
  translateButton.setAttribute("aria-busy", String(isLoading));
}

function setResult(text, isPlaceholder = false) {
  translatedText = isPlaceholder ? "" : text;
  result.textContent = text;
  result.classList.toggle("empty", isPlaceholder);
  copyButton.disabled = isPlaceholder;
}

/** Request a translation from MyMemory using its supported autodetect keyword. */
async function translateText() {
  const text = sourceText.value.trim();
  hideMessage();

  if (!text) {
    showMessage("Please enter some text before translating.");
    sourceText.focus();
    return;
  }

  const from =
  sourceLanguage.value === "auto"
    ? "en"
    : sourceLanguage.value;
  const to = targetLanguage.value;

  if (from === to) {
    showMessage("Source and target languages must be different.");
    return;
  }

  setLoading(true);
  setResult("Translating your text…", true);

  try {
    const params = new URLSearchParams({
  q: text,
  langpair: `${from}|${to}`,
  de: "tvmali9405@gmail.com"
});
    const response = await fetch(`${API_URL}?${params}`);

    if (!response.ok) {
      throw new Error(`Translation service returned status ${response.status}.`);
    }

    const data = await response.json();
    const apiStatus = Number(data.responseStatus);
    const translation = data.responseData?.translatedText;

    if (apiStatus >= 400 || !translation) {
      throw new Error(data.responseDetails || "No translation was returned.");
    }

    setResult(decodeEntities(translation));
  } catch (error) {
    console.error("Translation failed:", error);
    setResult("Your translation will appear here.", true);
    showMessage(
  error.message ||
  "Translation failed. Please try again."
);
  } finally {
    setLoading(false);
  }
}

function swapLanguages() {
  const currentSource = sourceLanguage.value;
  const currentTarget = targetLanguage.value;

  // Auto Detect cannot be a target, so make the detected side explicit after swapping.
  sourceLanguage.value = currentTarget;
  targetLanguage.value = currentSource === "auto" ? "en" : currentSource;

  if (translatedText) {
    sourceText.value = translatedText;
    characterCount.textContent = `${sourceText.value.length} / 500`;
    setResult("Your translation will appear here.", true);
  }

  hideMessage();
}

async function copyTranslation() {
  if (!translatedText) return;

  try {
    await navigator.clipboard.writeText(translatedText);
  } catch {
    // Fallback keeps copying functional in browsers that restrict Clipboard API on file://.
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(result);
    selection.removeAllRanges();
    selection.addRange(range);
    document.execCommand("copy");
    selection.removeAllRanges();
  }

  const label = copyButton.querySelector("span");
  label.textContent = "Copied!";
  setTimeout(() => { label.textContent = "Copy"; }, 1600);
}

sourceText.addEventListener("input", () => {
  characterCount.textContent = `${sourceText.value.length} / 500`;
  hideMessage();
});

sourceText.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "Enter") {
    event.preventDefault();
    translateText();
  }
});

clearButton.addEventListener("click", () => {
  sourceText.value = "";
  characterCount.textContent = "0 / 500";
  setResult("Your translation will appear here.", true);
  hideMessage();
  sourceText.focus();
});

translateButton.addEventListener("click", translateText);
swapButton.addEventListener("click", swapLanguages);
copyButton.addEventListener("click", copyTranslation);

if (/[a-zA-Z]/.test(text) && from === "hi") {
  showMessage(
    "For better Hindi translation, please use Hindi script instead of Hinglish."
  );
}