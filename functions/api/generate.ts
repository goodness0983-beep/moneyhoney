
export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  try {
    const { image } = await request.json();
    if (!image) {
      return new Response("Missing image data", { status: 400 });
    }

    const API_KEY = env.GEMINI_API_KEY;
    if (!API_KEY) {
      return new Response("GEMINI_API_KEY not configured", { status: 500 });
    }

    // Prepare the Gemini API request
    const model = "gemini-1.5-flash"; // Or gemini-2.0-flash if available
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${API_KEY}`;

    const prompt = "你是一個專業的報帳助理。請分析這張收據或發票，並擷取以下資訊，請務必以 JSON 格式輸出：\n{\n  \"transactionDate\": \"YYYY-MM-DD\",\n  \"item\": \"交易項目名稱\",\n  \"amount\": 數字格式的金額\n}\n請確保只輸出 JSON 內容，不要有額外的解釋。日期格式請使用 YYYY-MM-DD。如果是多個項目，請提供一個代表性的總結項目名稱。";

    // Extract mime type and base64 data
    const match = image.match(/^data:(.*);base64,(.*)$/);
    if (!match) {
      return new Response("Invalid image format", { status: 400 });
    }
    const mimeType = match[1];
    const base64Data = match[2];

    const geminiResponse = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: mimeType,
                  data: base64Data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
        },
      }),
    });

    if (!geminiResponse.ok) {
      const error = await geminiResponse.text();
      return new Response(`Gemini API error: ${error}`, { status: geminiResponse.status });
    }

    const result = await geminiResponse.json();
    const content = result.candidates[0].content.parts[0].text;

    return new Response(content, {
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(`Error: ${error.message}`, { status: 500 });
  }
}
