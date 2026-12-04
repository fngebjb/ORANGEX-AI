
const express = require("express");

const app = express();

app.use(express.json({ limit: "10mb" }));
app.use(express.static("public"));

app.post("/api/chat", async (req, res) => {
  try {
    if (!process.env.CLOUDFLARE_ACCOUNT_ID || !process.env.CLOUDFLARE_API_TOKEN) {
      console.log("Cloudflare environment variables are missing");
      return res.status(500).json({ error: "Cloudflare settings are missing" });
    }

    if (!req.body.messages) {
      console.log("Messages are missing from request");
      return res.status(400).json({ error: "Messages are missing" });
    }

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID}/ai/run/@cf/zai-org/glm-4.7-flash`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          messages: req.body.messages
        })
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      console.log("Cloudflare status:", response.status);
      console.log("Cloudflare errors:", JSON.stringify(data.errors));
      return res.status(500).json({
        error: "Cloudflare API error",
        details: data.errors
      });
    }

    res.json(data.result);

  } catch (error) {
    console.log("Server error:", error.message);
    res.status(500).json({ error: "Server error" });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("ORANGEX AI is running");
});
