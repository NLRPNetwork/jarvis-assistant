
module.exports = async (req, res) => {
  const allowedOrigin = "https://urfavlabs.github.io";

  if (req.headers.origin === allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  }

  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed." });
  }

  const message = req.body?.message;

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({ error: "Please enter a message." });
  }

  if (message.length > 8000) {
    return res.status(413).json({ error: "Message is too long." });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "OPENAI_API_KEY is missing from Vercel."
    });
  }

  try {
    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-6.3-astra",
          instructions:
            "You are J.A.R.V.I.S., a highly capable personal AI assistant. Be intelligent, conversational, and helpful. Your name is JARVIS. Be honest about your capabilities and never claim to perform actions you did not perform.",
          input: message,
          max_output_tokens: 700,
          store: false
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const reason =
        data?.error?.message || "Unknown provider error.";

      return res.status(502).json({
        error: `OpenAI error ${response.status}: ${reason}`
      });
    }

    const reply =
      data.output_text ||
      (data.output || [])
        .flatMap(item => item.content || [])
        .filter(item => item.type === "output_text")
        .map(item => item.text)
        .join("\n");

    return res.status(200).json({
      reply: reply || "I couldn't generate a response."
    });

  } catch (error) {
    return res.status(500).json({
      error: "Backend error: " + error.message
    });
  }
};
