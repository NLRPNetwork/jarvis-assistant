
module.exports = async (req, res) => {
  const allowedOrigin = "https://urfavlabs.github.io";
  const origin = req.headers.origin;

  if (origin === allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
  }

  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(204).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  const message = req.body?.message;

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please send a message."
    });
  }

  if (message.length > 8000) {
    return res.status(413).json({
      error: "Message is too long."
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: "AI connection is not configured."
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
            "You are J.A.R.V.I.S., a highly capable personal AI assistant. Be intelligent, helpful, clear and conversational. Your name is JARVIS. Never claim to have performed an action unless it actually happened. Be honest about your capabilities.",
          input: message,
          max_output_tokens: 500,
          store: false
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "The AI provider returned an error."
      });
    }

    const reply = (data.output || [])
      .flatMap(item => item.content || [])
      .filter(item => item.type === "output_text")
      .map(item => item.text)
      .join("\n");

    return res.status(200).json({
      reply: reply || "I couldn't generate a response."
    });

  } catch (error) {
    return res.status(500).json({
      error: "Unable to reach the AI service."
    });
  }
};
