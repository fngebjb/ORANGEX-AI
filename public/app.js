const chat = document.getElementById("chat");
const form = document.getElementById("composer");
const promptBox = document.getElementById("prompt");
const imageInput = document.getElementById("image");
const sendButton = document.getElementById("send");
const statusBox = document.getElementById("status");
const clearButton = document.getElementById("clear");

let history = [];
const MAX_HISTORY = 12;

function addMessage(text, who, imageData) {
  const item = document.createElement("div");
  item.className = "message " + who;
  item.textContent = text;

  if (imageData) {
    const img = document.createElement("img");
    img.src = imageData;
    img.alt = "تصویر ارسالی";
    item.appendChild(img);
  }

  chat.appendChild(item);
  chat.scrollTop = chat.scrollHeight;
}

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("خواندن عکس ناموفق بود."));
    reader.readAsDataURL(file);
  });
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = promptBox.value.trim();
  const file = imageInput.files[0];

  if (!text && !file) return;
  if (file && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    statusBox.textContent = "فقط عکس JPG، PNG یا WEBP قابل ارسال است.";
    return;
  }
  if (file && file.size > 4 * 1024 * 1024) {
    statusBox.textContent = "حجم عکس باید کمتر از ۴ مگابایت باشد.";
    return;
  }

  sendButton.disabled = true;
  statusBox.textContent = "در حال دریافت پاسخ...";

  try {
    const imageData = file ? await readImage(file) : null;
    const visibleText = text || "لطفاً این عکس را بررسی کن.";
    addMessage(visibleText, "user", imageData);

    const newMessage = { role: "user", text: visibleText };
    if (imageData) newMessage.image = imageData;
    history.push(newMessage);
    history = history.slice(-MAX_HISTORY);

    promptBox.value = "";
    imageInput.value = "";

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: history })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "ارتباط با سرور ناموفق بود.");

    addMessage(data.answer, "assistant");
    history.push({ role: "assistant", text: data.answer });
    history = history.slice(-MAX_HISTORY);
    statusBox.textContent = "پاسخ دریافت شد 🧡";
  } catch (error) {
    addMessage("خطا: " + error.message, "assistant");
    statusBox.textContent = "درخواست انجام نشد.";
  } finally {
    sendButton.disabled = false;
    promptBox.focus();
  }
});

clearButton.addEventListener("click", () => {
  history = [];
  chat.replaceChildren();
  addMessage("گفت‌وگوی جدید شروع شد. چه کمکی از دستم برمیاد؟ 🧡", "assistant");
  statusBox.textContent = "";
});
