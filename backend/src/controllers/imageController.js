
import Groq from "groq-sdk";

export const analyzeImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload an image",
      });
    }

    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Groq API key is not configured",
      });
    }

    const base64Image = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype;

    const imageUrl = `data:${mimeType};base64,${base64Image}`;

    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });

    const completion = await groq.chat.completions.create({
      model: "qwen/qwen3.8-27b",
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Analyse this image. Describe its contents and extract important readable information.",
            },
            {
              type: "image_url",
              image_url: {
                url: imageUrl,
              },
            },
          ],
        },
      ],
      temperature: 0.5,
      max_completion_tokens: 1024,
    });

    const aiResponse =
      completion.choices[0]?.message?.content ||
      "No image analysis generated";

    return res.status(200).json({
      success: true,
      fileName: req.file.originalname,
      imageAnalysis: aiResponse,
    });

  } catch (error) {
    console.error("Image analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to analyse image. Check backend terminal.",
    });
  }
};
