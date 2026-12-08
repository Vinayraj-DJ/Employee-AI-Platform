
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  Plus,
  FileText,
  Image as ImageIcon,
  X,
  ArrowUp,
  LoaderCircle,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import styles from "./Aichat.module.css";

const API_URL = "https://employee-ai-platform.onrender.com";

function AiChat() {
  const { token } = useAuth();

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! How can I help you today? You can ask me questions, upload a PDF, or upload an image.",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [documentContext, setDocumentContext] = useState("");
  const [showUploadMenu, setShowUploadMenu] = useState(false);

  const pdfInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const messagesEndRef = useRef(null);
  const menuRef = useRef(null);

  // Automatically scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading, pdfLoading, imageLoading]);

  // Close upload menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setShowUploadMenu(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  const addMessage = (role, content) => {
    setMessages((previous) => [
      ...previous,
      { role, content },
    ]);
  };

  // Common authentication headers
  const getAuthHeaders = (includeJson = false) => {
    if (!token) {
      throw new Error("Access denied. Please login first.");
    }

    return {
      ...(includeJson && {
        "Content-Type": "application/json",
      }),
      Authorization: `Bearer ${token}`,
    };
  };

  // =====================================
  // NORMAL AI CHAT
  // =====================================
  const sendMessage = async () => {
    const message = input.trim();

    if (!message || loading || pdfLoading || imageLoading) {
      return;
    }

    addMessage("user", message);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/ai/chat`, {
        method: "POST",
        headers: getAuthHeaders(true),
        body: JSON.stringify({
          message,
          documentContext,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to get AI response."
        );
      }

      const reply =
        data.reply ||
        data.response ||
        data.message ||
        "I couldn't generate a response.";

      addMessage("assistant", reply);
    } catch (error) {
      addMessage(
        "assistant",
        `Sorry, something went wrong: ${error.message}`
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================
  // PDF UPLOAD AND ANALYSIS
  // =====================================
  const handlePDFUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setShowUploadMenu(false);

    if (file.type !== "application/pdf") {
      addMessage("assistant", "Please select a valid PDF file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      addMessage(
        "assistant",
        "PDF size must be less than 10 MB."
      );
      event.target.value = "";
      return;
    }

    addMessage("user", `📄 Uploaded PDF: ${file.name}`);
    setPdfLoading(true);

    try {
      const formData = new FormData();
      formData.append("pdf", file);

      const response = await fetch(
        `${API_URL}/api/pdf/analyze`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "PDF analysis failed."
        );
      }

      const analysis =
        data.aiAnalysis ||
        data.analysis ||
        data.reply ||
        "PDF uploaded successfully, but no analysis was returned.";

      const extractedContext =
        data.documentContext ||
        data.extractedText ||
        data.pdfText ||
        data.text ||
        "";

      if (extractedContext) {
        setDocumentContext(extractedContext);
      }

      addMessage("assistant", analysis);
    } catch (error) {
      addMessage(
        "assistant",
        `PDF analysis failed: ${error.message}`
      );
    } finally {
      setPdfLoading(false);
      event.target.value = "";
    }
  };

  // =====================================
  // IMAGE UPLOAD AND ANALYSIS
  // =====================================
  const handleImageUpload = async (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setShowUploadMenu(false);

    const allowedTypes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      addMessage(
        "assistant",
        "Please select a JPG, PNG, or WEBP image."
      );
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      addMessage(
        "assistant",
        "Image size must be less than 10 MB."
      );
      event.target.value = "";
      return;
    }

    addMessage("user", `🖼️ Uploaded image: ${file.name}`);
    setImageLoading(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch(
        `${API_URL}/api/image/analyze`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: formData,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Image analysis failed."
        );
      }

      const analysis =
        data.imageAnalysis ||
        data.aiAnalysis ||
        data.analysis ||
        data.reply ||
        "Image uploaded successfully, but no analysis was returned.";

      addMessage("assistant", analysis);
    } catch (error) {
      addMessage(
        "assistant",
        `Image analysis failed: ${error.message}`
      );
    } finally {
      setImageLoading(false);
      event.target.value = "";
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  };

  const isBusy = loading || pdfLoading || imageLoading;

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerTitle}>
          <Sparkles size={20} />
          <h2>AI Assistant</h2>
        </div>

        <span className={styles.headerSubtitle}>
          Your intelligent assistant
        </span>
      </header>

      {/* Chat messages */}
      <main className={styles.chatArea}>
        {messages.map((message, index) => (
          <div
            key={index}
            className={`${styles.messageRow} ${
              message.role === "user"
                ? styles.userRow
                : styles.assistantRow
            }`}
          >
            {message.role === "assistant" && (
              <div className={styles.avatar}>
                <Sparkles size={17} />
              </div>
            )}

            <div
              className={`${styles.messageBubble} ${
                message.role === "user"
                  ? styles.userBubble
                  : styles.assistantBubble
              }`}
            >
              {message.role === "assistant" ? (
                <div className={styles.markdownContent}>
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      table: ({ children }) => (
                        <div className={styles.tableWrapper}>
                          <table>{children}</table>
                        </div>
                      ),
                    }}
                  >
                    {message.content}
                  </ReactMarkdown>
                </div>
              ) : (
                <p>{message.content}</p>
              )}
            </div>
          </div>
        ))}

        {isBusy && (
          <div className={styles.loadingRow}>
            <div className={styles.avatar}>
              <Sparkles size={17} />
            </div>

            <div className={styles.loadingText}>
              <LoaderCircle
                size={17}
                className={styles.spinner}
              />
              {pdfLoading
                ? "Analyzing PDF..."
                : imageLoading
                ? "Analyzing image..."
                : "Thinking..."}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </main>

      {/* Bottom composer */}
      <footer className={styles.composerArea}>
        {documentContext && (
          <div className={styles.contextNotice}>
            <FileText size={15} />
            Document context is active. Ask questions about your PDF.

            <button
              type="button"
              onClick={() => {
                setDocumentContext("");
                addMessage(
                  "assistant",
                  "Document context cleared. You can now start a new conversation."
                );
              }}
              title="Clear document context"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className={styles.composer}>
          {/* Plus upload menu */}
          <div className={styles.uploadWrapper} ref={menuRef}>
            <button
              type="button"
              className={styles.plusButton}
              onClick={() =>
                setShowUploadMenu((previous) => !previous)
              }
              disabled={isBusy}
              title="Add files"
            >
              <Plus size={23} />
            </button>

            {showUploadMenu && (
              <div className={styles.uploadMenu}>
                <button
                  type="button"
                  onClick={() => {
                    setShowUploadMenu(false);
                    pdfInputRef.current?.click();
                  }}
                >
                  <FileText size={19} />
                  <span>Upload PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowUploadMenu(false);
                    imageInputRef.current?.click();
                  }}
                >
                  <ImageIcon size={19} />
                  <span>Upload image</span>
                </button>
              </div>
            )}
          </div>

          {/* Hidden file inputs */}
          <input
            ref={pdfInputRef}
            type="file"
            accept=".pdf,application/pdf"
            hidden
            onChange={handlePDFUpload}
          />

          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={handleImageUpload}
          />

          {/* Message input */}
          <textarea
            className={styles.messageInput}
            placeholder="Ask anything"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isBusy}
          />

          {/* Send button */}
          <button
            type="button"
            className={styles.sendButton}
            onClick={sendMessage}
            disabled={!input.trim() || isBusy}
            title="Send message"
          >
            {isBusy ? (
              <LoaderCircle
                size={19}
                className={styles.spinner}
              />
            ) : (
              <ArrowUp size={21} />
            )}
          </button>
        </div>

        <p className={styles.footerText}>
          AI can make mistakes. Please verify important information.
        </p>
      </footer>
    </div>
  );
}

export default AiChat;
