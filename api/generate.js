// ─────────────────────────────────────────────────────────────
// OPTIONAL AI upgrade (Vercel serverless function).
//
// The app is fully free by default: it generates reviews locally
// in the browser with no API. If you later add an ANTHROPIC_API_KEY
// environment variable in Vercel, this function switches on and the
// app automatically starts using AI-generated reviews instead.
// Your API key stays on the server and is never exposed to visitors.
// ─────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // No key configured — tell the app to use the free local generator.
    res.status(200).json({ mode: "template" });
    return;
  }

  try {
    const { answers, avoidText } = req.body || {};
    if (!answers || !answers.product || !answers.rating) {
      res.status(400).json({ error: "Missing answers" });
      return;
    }

    const lines = [];
    lines.push(`Product/service purchased: ${answers.product}`);
    lines.push(`Overall rating: ${answers.rating} out of 5 stars`);
    if (answers.staff) lines.push(`Staff behavior: ${answers.staff}`);
    if (answers.quality) lines.push(`Product quality: ${answers.quality}`);
    if (answers.price) lines.push(`Price satisfaction: ${answers.price}`);
    if (answers.experience) lines.push(`Shopping experience: ${answers.experience}`);
    if (answers.liked && String(answers.liked).trim()) lines.push(`What they liked most: ${String(answers.liked).trim()}`);
    if (answers.improve && String(answers.improve).trim()) lines.push(`Suggested improvement / problem: ${String(answers.improve).trim()}`);
    if (answers.recommend) lines.push(`Would recommend: ${answers.recommend}`);

    const prompt = `You are helping a real customer of ROSHNI ELECTRONICS (an electronics shop) draft an honest Google review based ONLY on their own answers below.

CUSTOMER'S ANSWERS:
${lines.join("\n")}

STRICT RULES:
- Use ONLY the facts above. Never invent details, experiences, product features, or events the customer did not mention.
- Write in first person, as the customer.
- The tone MUST match the ${answers.rating}-star rating. A 1-2 star review should read critical or disappointed; a 3-star review balanced; 4-5 stars positive but still authentic.
- If the customer mentioned a problem or improvement, include it respectfully and honestly.
- Length: strictly between 40 and 120 words.
- Do not mention star counts inside the text.
- No hashtags, emojis, quotation marks around the review, or any preamble.

MAKE IT SOUND HUMAN (very important):
- Write like an ordinary person typing a quick Google review on their phone, not like a copywriter.
- Simple everyday words, short sentences. Slightly imperfect casual phrasing is good. Starting sentences with "And" or "But" is fine.
- Do NOT mechanically summarize every answer or keep the same order. Pick the 2-3 things a real person would mention.
- BANNED phrases: "overall experience", "seamless", "top-notch", "exceeded my expectations", "highly recommend", "hassle-free", "impeccable", "second to none", "went above and beyond", "from start to finish", "look no further".
- No em-dashes, semicolons, or colons.
- Do not start with "I recently purchased" or "I visited".
${avoidText ? `\nA previous draft was already shown. Write a noticeably different version (different opening, different structure). Previous draft:\n"${avoidText}"` : ""}

Respond with ONLY the review text and nothing else.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 500,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      res.status(200).json({ mode: "template" }); // fall back gracefully
      return;
    }

    const data = await response.json();
    const text = (data.content || [])
      .filter((b) => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();

    if (!text) {
      res.status(200).json({ mode: "template" });
      return;
    }

    res.status(200).json({ mode: "ai", review: text });
  } catch (err) {
    res.status(200).json({ mode: "template" });
  }
}
