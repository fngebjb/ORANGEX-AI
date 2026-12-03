require("dotenv").config();

const express = require("express");
const OpenAI = require("openai");

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "7mb" }));
app.use(express.static("public"));

const apiKey = process.env.OPENAI_API_KEY;
const client = apiKey ? new OpenAI({ apiKey }) : null;

app.post("/api/chat", async (req, res) => {
  try {
    if (!client) {
      return res.status(503).json({
        error: "کلید OpenAI تنظیم نشده است. راهنمای README را بخوان."
      });
    }

    const messages = req.body.messages;
    if (!Array.isArray(messages) || messages.length < 1 || messages.length > 12) {
      return res.status(400).json({ error: "تعداد پیام‌ها معتبر نیست." });
    }

    const input = messages.map((item) => {
      if (!item || typeof item.text !== "string") {
        throw new Error("ساختار پیام معتبر نیست.");
      }

      if (item.role === "assistant") {
        return { role: "assistant", content: item.text.slice(0, 4000) };
      }

      if (item.role !== "user") {
        throw new Error("نقش پیام معتبر نیست.");
      }

      const content = [{
        type: "input_text",
        text: item.text.slice(0, 4000)
      }];

      if (item.image !== undefined) {
        if (
          typeof item.image !== "string" ||
          !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(item.image)
        ) {
          throw new Error("فرمت عکس معتبر نیست.");
        }

        content.push({
          type: "input_image",
          image_url: item.image
        });
      }

      return { role: "user", content };
    });

    const result = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      instructions: "تو دستیار ORANGEX AI هستی. به فارسی ساده، دقیق و دوستانه پاسخ بده. اگر کاربر عکس فرستاد، محتوای قابل مشاهده آن را بررسی کن و به درخواست او پاسخ بده. اگر پاسخ را نمی‌دانی، صادقانه بگو.",
      input
    });

    res.json({ answer: result.output_text || "پاسخی دریافت نشد." });
  } catch (error) {
    console.error("Chat API error:", error.message);
    res.status(500).json({ error: "در پاسخ‌گویی مشکلی پیش آمد. تنظیمات سرور را بررسی کن." });
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log(`ORANGEX AI is running at http://localhost:${port}`);
});
