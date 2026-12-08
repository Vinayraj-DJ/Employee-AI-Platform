
import Groq from "groq-sdk";
import { PDFParse } from "pdf-parse";

// Upload PDF, extract its text, and ask Groq AI to analyse it
export const analyzePDF = async (req, res) => {
  let parser;

  try {
    // Check whether a PDF was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a PDF file",
      });
    }

    // Check Groq API key
    if (!process.env.GROQ_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Groq API key is not configured",
      });
    }

    // Read PDF from uploaded file buffer
    parser = new PDFParse({
      data: req.file.buffer,
    });

    // Extract text from PDF
    const pdfResult = await parser.getText();
    const extractedText = pdfResult.text?.trim();

    if (!extractedText) {
      return res.status(400).json({
        success: false,
        message:
          "No readable text found in this PDF. It may be a scanned document.",
      });
    }

    // Send extracted PDF text to Groq AI
    const groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-120b",
      messages: [
        {
          role: "system",
          content:
            "You are an AI document assistant. Analyse uploaded documents and explain their important information clearly.",
        },
        {
          role: "user",
          content: `Analyse this PDF document and provide a clear summary, important details, and key points:\n\n${extractedText.slice(0, 20000)}`,
        },
      ],
      temperature: 0.5,
      max_completion_tokens: 1024,
    });

    const aiResponse =
      completion.choices[0]?.message?.content || "No analysis generated";

    return res.status(200).json({
      success: true,
      fileName: req.file.originalname,
      extractedText,
      aiAnalysis: aiResponse,
    });
  } catch (error) {
    console.error("PDF analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to analyse PDF",
    });
  } finally {
    // Release PDF parser resources
    if (parser) {
      await parser.destroy().catch((error) => {
        console.error("PDF parser cleanup error:", error.message);
      });
    }
  }
};
