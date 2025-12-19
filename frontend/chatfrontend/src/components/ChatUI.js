import { useState, useRef, useEffect } from "react";
import "./ChatUI.css";
import { chatAPI, userInfoAPI } from "../services/api";
import { User } from "lucide-react";
import Button from "@mui/material/Button";
import SendIcon from "@mui/icons-material/Send";
import SmartToyOutlinedIcon from "@mui/icons-material/SmartToyOutlined";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import FormControlLabel from "@mui/material/FormControlLabel";
// Flow components
import {
  handleFindProductFlow,
  handlePurposeSelection,
} from "./flows/FindProductFlow";
import {
  handleOrderStatusFlow,
  handleShippingInfoFlow,
} from "./flows/OrderDeliveryFlow";
import {
  handleRudrakshGemstoneFlow,
  handleConcernSelection,
  handleRashiResponse,
  handleRashiInput,
} from "./flows/RudrakshaGemstoneFlow";
import { handleOffersFlow } from "./flows/OffersFlow";
import { handleConsultationFlow } from "./flows/ConsultationFlow";
import { handleReturnsFlow } from "./flows/ReturnsFlow";
import { handleSupportFlow, handleSupportInput } from "./flows/SupportFlow";

const logoImage = "/divine-hindu-logo.png";

export const createBotMessage = (text, id, quickReplies = null) => ({
  id: id || Date.now() + Math.random(),
  text,
  sender: "bot",
  quickReplies: quickReplies || null,
});

// Helper function to open Divine Hindu collection pages
const openCollectionPage = (collection) => {
  const baseUrl = "https://www.divinehindu.in/collections";
  const collectionUrl = `${baseUrl}/${collection.slug}`;
  
  console.log(`Opening collection: ${collection.name} at ${collectionUrl}`);
  
  // Open in new tab with security features
  window.open(collectionUrl, '_blank', 'noopener,noreferrer');
  
  return collectionUrl;
};

const formatTextContent = (text) => {
  if (!text) return text;
  let formatted = text.replace(/\*\*(.*?)\*\*/g, (match, content) => {
    return `<strong class="topic-highlight">${content}</strong>`;
  });

  formatted = formatted.replace(
    /(^|\n)\s*(\d{4})\s*:/g,
    (match, before, year) => {
      return `${before}<strong class="topic-highlight">${year}</strong>:`;
    }
  );

  formatted = formatted.replace(
    /(\s|:)\s*(\d{4})\s*:/g,
    (match, before, year) => {
      return `${before} <strong class="topic-highlight">${year}</strong>:`;
    }
  );

  formatted = formatted.replace(/\b(\d{4})\b/g, (match, year) => {
    // Only highlight if it's a reasonable year (between 1000 and 2100)
    const yearNum = parseInt(year);
    if (yearNum >= 1000 && yearNum <= 2100) {
      return `<strong class="topic-highlight">${year}</strong>`;
    }
    return year;
  });

  return formatted;
};

const formatMessageText = (text) => {
  if (!text) return [];
  let processedText = formatTextContent(text);
  const lines = processedText.split("\n");
  const formatted = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    if (!line) {
      if (i > 0 && lines[i - 1].trim() && formatted.length > 0) {
        const lastItem = formatted[formatted.length - 1];
        if (lastItem.type === "paragraph") {
          // Mark for spacing
          formatted.push({ type: "spacer" });
        }
      }
      continue;
    }

    // Check if it's a numbered list item (1. 2. 3. etc.)
    if (/^\d+\.\s/.test(line)) {
      formatted.push({ type: "list", content: line });
      continue;
    }

    // Check if it's a bullet point (- or •)
    if (/^[-•]\s/.test(line)) {
      formatted.push({ type: "list", content: line });
      continue;
    }

    // Check if it's a heading (short line ending with :)
    if (
      line.length < 80 &&
      line.endsWith(":") &&
      !line.includes(".") &&
      !line.includes("?")
    ) {
      formatted.push({ type: "heading", content: line });
      continue;
    }

    // Regular paragraph - combine consecutive non-list lines
    if (
      formatted.length > 0 &&
      formatted[formatted.length - 1].type === "paragraph"
    ) {
      formatted[formatted.length - 1].content += " " + line;
    } else {
      formatted.push({ type: "paragraph", content: line });
    }
  }

  return formatted.filter(
    (item) => item.type !== "spacer" || formatted.indexOf(item) === 0
  );
};

// Form Card Component for Name and Phone
const IdentityFormCard = ({ onSave, onCancel, isLoading }) => {
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState("");

  const handleSave = async () => {
    setError("");
    if (!fullName.trim() && !phoneNumber.trim()) {
      setError("Please enter at least your name or phone number.");
      return;
    }

    try {
      await onSave({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
      });
    } catch (err) {
      setError(err.message || "Failed to save. Please try again.");
    }
  };

  return (
    <div className="form-card">
      <div className="form-card-content">
        <div className="form-field">
          <label className="form-label">Name</label>
          <input
            type="text"
            className="form-input"
            placeholder="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Phone</label>
          <input
            type="tel"
            className="form-input"
            placeholder="Phone number"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            disabled={isLoading}
          />
        </div>
        {error && <div className="form-error">{error}</div>}
        <div className="form-actions">
          <button
            type="button"
            className="form-button-cancel"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="form-button-save"
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

// Form Card Component for Birth Details
const BirthDetailsFormCard = ({ onSave, onCancel, isLoading }) => {
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [timeOfBirth, setTimeOfBirth] = useState("");
  const [birthPlace, setBirthPlace] = useState("");
  const [gender, setGender] = useState("");
  const [error, setError] = useState("");

  const handleSave = async () => {
    setError("");
    if (!dateOfBirth.trim()) {
      setError("Please enter your birth date.");
      return;
    }
    if (!timeOfBirth.trim()) {
      setError("Please enter your birth time.");
      return;
    }
    if (!birthPlace.trim()) {
      setError("Please enter your birth place.");
      return;
    }
    if (!gender) {
      setError("Please select your gender.");
      return;
    }

    try {
      await onSave({
        dateOfBirth: dateOfBirth.trim(),
        timeOfBirth: timeOfBirth.trim(),
        birthPlace: birthPlace.trim(),
        gender: gender,
      });
    } catch (err) {
      setError(err.message || "Failed to save. Please try again.");
    }
  };

  return (
    <div className="form-card">
      <div className="form-card-content">
        <div className="form-field">
          <label className="form-label">Date</label>
          <input
            type="text"
            className="form-input"
            placeholder="Birth date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Time</label>
          <input
            type="text"
            className="form-input"
            placeholder="Birth time"
            value={timeOfBirth}
            onChange={(e) => setTimeOfBirth(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Place</label>
          <input
            type="text"
            className="form-input"
            placeholder="Birth place"
            value={birthPlace}
            onChange={(e) => setBirthPlace(e.target.value)}
            disabled={isLoading}
          />
        </div>
        <div className="form-field">
          <label className="form-label">Gender</label>
          <RadioGroup
            row
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="gender-radio-group"
          >
            <FormControlLabel
              value="male"
              control={
                <Radio
                  sx={{
                    color: "#f59b42",
                    "&.Mui-checked": { color: "#f59b42" },
                  }}
                />
              }
              label="Male"
              disabled={isLoading}
            />
            <FormControlLabel
              value="female"
              control={
                <Radio
                  sx={{
                    color: "#f59b42",
                    "&.Mui-checked": { color: "#f59b42" },
                  }}
                />
              }
              label="Female"
              disabled={isLoading}
            />
          </RadioGroup>
        </div>
        {error && <div className="form-error">{error}</div>}
        <div className="form-actions">
          <button
            type="button"
            className="form-button-cancel"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="form-button-save"
            onClick={handleSave}
            disabled={isLoading}
          >
            {isLoading ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default function ChatUI() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [userStage, setUserStage] = useState("loading");
  const [showIdentityForm, setShowIdentityForm] = useState(false);
  const [showBirthForm, setShowBirthForm] = useState(false);
  const [savingForm, setSavingForm] = useState(false);
  const [conversationFlow, setConversationFlow] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Note: Collection button clicks are now handled directly in the button onClick handlers
  // No need for event delegation since we're using React event handlers

  // Welcome message and main menu options (reusable)
  const getWelcomeMessage = () => {
    const welcomeText = `🕉️ Namaste, I'm Acharya from Divine Hindu.\n\nI can help you with:\n• Finding the right spiritual products\n• Order & delivery queries\n• Rudraksha / gemstone guidance\n• Booking 1-to-1 consultations`;
    const mainMenuOptions = [
      { text: "🛕 Find the right product", intent: "FIND_PRODUCT" },
      { text: "📦 Order & delivery help", intent: "ORDER_STATUS" },
      {
        text: "🔮 Rudraksha / gemstone guidance",
        intent: "RUDRAKSH_GEMSTONE_RECO",
      },
      { text: "🎁 Offers & best deals", intent: "OFFERS_CAMPAIGNS" },
      { text: "📞 Book 1-to-1 consultation", intent: "CONSULTATION_BOOKING" },
      {
        text: "🧾 Returns / exchange / cancellation",
        intent: "RETURNS_EXCHANGE_CANCEL",
      },
      { text: "👤 Talk to support", intent: "TALK_TO_SUPPORT" },
    ];
    return createBotMessage(welcomeText, "welcome-message", mainMenuOptions);
  };

  // Initialize session on page load
  useEffect(() => {
    const initializeSession = async () => {
      try {
        // Clear previous messages
        await chatAPI.deleteMessages();
        setMessages([]);
      } catch (clearError) {
        console.error("Error clearing messages:", clearError);
        setMessages([]);
      }

      try {
        // Check existing user details
        const detailData = await userInfoAPI.getDetails();
        const currentStage = detailData.current_stage || "identity";
        setUserStage(currentStage);

        // Show appropriate form or welcome message based on stage
        if (currentStage === "identity") {
          setShowIdentityForm(true);
          setShowBirthForm(false);
          setMessages([
            createBotMessage("Namaste! 🙏 Please share your basic details"),
          ]);
        } else if (currentStage === "birth") {
          setShowIdentityForm(false);
          setShowBirthForm(true);
          setMessages([
            createBotMessage(
              "Namaste! 🙏 Please share your full name and contact number. You can send them together or in separate messages—whatever is easy for you."
            ),
            createBotMessage(
              "Dhanyavaad! I now have your name and phone number. Let's move to your birth details."
            ),
          ]);
        } else {
          // User details complete - show welcome message
          setShowIdentityForm(false);
          setShowBirthForm(false);
          setMessages([getWelcomeMessage()]);
        }
      } catch (infoError) {
        console.error("Error loading user details:", infoError);
        // Fallback: show identity form
        setUserStage("identity");
        setShowIdentityForm(true);
        setShowBirthForm(false);
        setMessages([
          createBotMessage(
            "Namaste! 🙏 Please share your full name and contact number. You can send them together or in separate messages—whatever is easy for you."
          ),
        ]);
      }
    };
    initializeSession();
  }, []);

  const handleIdentitySave = async ({ fullName, phoneNumber }) => {
    setSavingForm(true);
    setError("");
    try {
      const savedDetails = await userInfoAPI.saveIdentity({
        fullName,
        phoneNumber,
      });
      const nextStage = savedDetails.current_stage || "identity";
      setUserStage(nextStage);

      if (nextStage === "birth") {
        setShowIdentityForm(false);
        setShowBirthForm(true);
        // Add second message when identity is saved
        setMessages((prev) => [
          ...prev,
          createBotMessage(
            "Dhanyavaad! I now have your name and phone number. Let's move to your birth details."
          ),
        ]);
      } else {
        setShowIdentityForm(true);
        // Keep first message if both name and phone not provided
      }
    } catch (err) {
      setError(err.message || "Failed to save identity details.");
      throw err;
    } finally {
      setSavingForm(false);
    }
  };

  const handleBirthDetailsSave = async ({
    dateOfBirth,
    timeOfBirth,
    birthPlace,
    gender,
  }) => {
    setSavingForm(true);
    setError("");
    try {
      const savedDetails = await userInfoAPI.saveBirthDetails({
        dateOfBirth,
        timeOfBirth,
        birthPlace,
        gender,
      });
      setUserStage(savedDetails.current_stage || "complete");
      setShowBirthForm(false);
      // Show welcome message with main menu when birth details are saved
      setMessages((prev) => [...prev, getWelcomeMessage()]);
    } catch (err) {
      setError(err.message || "Failed to save birth details.");
      throw err;
    } finally {
      setSavingForm(false);
    }
  };

  const handleIdentityCancel = () => {
    // Don't allow canceling - user must fill the form
  };

  const handleBirthCancel = () => {
    // Don't allow canceling - user must fill the form
  };

  // Handle quick reply button clicks
  const handleQuickReply = async (replyText, intent) => {
    // Add user's quick reply as a message
    const userMessage = {
      id: Date.now(),
      text: replyText,
      sender: "user",
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    // Handle based on current conversation flow state
    if (conversationFlow === "FIND_PRODUCT_PURPOSE") {
      await handlePurposeSelection(
        replyText,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    if (
      conversationFlow &&
      conversationFlow.startsWith("RUDRAKSH_GEMSTONE_CONCERN")
    ) {
      handleConcernSelection(
        replyText,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    if (
      conversationFlow &&
      conversationFlow.startsWith("RUDRAKSH_GEMSTONE_RASHI")
    ) {
      const concern = conversationFlow.replace("RUDRAKSH_GEMSTONE_RASHI_", "");
      await handleRashiResponse(
        replyText,
        concern,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    if (
      conversationFlow &&
      conversationFlow.startsWith("RUDRAKSH_GEMSTONE_GET_RASHI")
    ) {
      const concern = conversationFlow.replace(
        "RUDRAKSH_GEMSTONE_GET_RASHI_",
        ""
      );
      await handleRashiInput(
        replyText,
        concern,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    // Handle main menu intents
    switch (intent) {
      case "FIND_PRODUCT":
        handleFindProductFlow(setMessages, setConversationFlow, setIsLoading);
        break;
      case "ORDER_STATUS":
        handleOrderStatusFlow(setMessages, setConversationFlow);
        break;
      case "RUDRAKSH_GEMSTONE_RECO":
        handleRudrakshGemstoneFlow(
          setMessages,
          setConversationFlow,
          setIsLoading
        );
        break;
      case "OFFERS_CAMPAIGNS":
        await handleOffersFlow(setMessages, setIsLoading, chatAPI);
        break;
      case "CONSULTATION_BOOKING":
        handleConsultationFlow(setMessages, setConversationFlow);
        break;
      case "RETURNS_EXCHANGE_CANCEL":
        handleReturnsFlow(setMessages, setConversationFlow);
        break;
      case "TALK_TO_SUPPORT":
        handleSupportFlow(setMessages, setConversationFlow);
        break;
      default:
        // Send to AI for general queries
        setIsLoading(true);
        try {
          const response = await chatAPI.sendMessage(replyText);
          const botMessage = {
            id: Date.now() + 1,
            text: response.reply || response.message || "No response received",
            sender: "bot",
          };
          setMessages((prev) => [...prev, botMessage]);
        } catch (err) {
          console.error("Error sending quick reply:", err);
          setError(err.message || "Please try again.");
          setMessages((prev) => [
            ...prev,
            createBotMessage(`Error: ${err.message || "Please try again."}`),
          ]);
        } finally {
          setIsLoading(false);
        }
    }
  };

  // Handle text message input
  const sendMessage = async () => {
    if (!input.trim() || userStage !== "complete" || isLoading) return;
    setError("");

    const trimmedInput = input.trim();
    const userMessage = {
      id: Date.now(),
      text: trimmedInput,
      sender: "user",
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    // Handle active conversation flows first
    if (conversationFlow === "FIND_PRODUCT_PURPOSE") {
      await handlePurposeSelection(
        trimmedInput,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    if (
      conversationFlow &&
      conversationFlow.startsWith("RUDRAKSH_GEMSTONE_CONCERN")
    ) {
      handleConcernSelection(
        trimmedInput,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    if (
      conversationFlow &&
      conversationFlow.startsWith("RUDRAKSH_GEMSTONE_RASHI")
    ) {
      const concern = conversationFlow.replace("RUDRAKSH_GEMSTONE_RASHI_", "");
      await handleRashiResponse(
        trimmedInput,
        concern,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    if (
      conversationFlow &&
      conversationFlow.startsWith("RUDRAKSH_GEMSTONE_GET_RASHI")
    ) {
      const concern = conversationFlow.replace(
        "RUDRAKSH_GEMSTONE_GET_RASHI_",
        ""
      );
      await handleRashiInput(
        trimmedInput,
        concern,
        setMessages,
        setConversationFlow,
        setIsLoading
      );
      return;
    }

    // Check if message triggers support flow
    const supportTriggers = ["human", "agent", "help me directly"];
    const isSupportTrigger = supportTriggers.some((trigger) =>
      trimmedInput.toLowerCase().includes(trigger)
    );

    if (isSupportTrigger && conversationFlow !== "TALK_TO_SUPPORT_NAME" && 
        conversationFlow !== "TALK_TO_SUPPORT_PHONE" && 
        conversationFlow !== "TALK_TO_SUPPORT_ISSUE") {
      handleSupportFlow(setMessages, setConversationFlow);
      return;
    }

    // Handle support flow conversation
    if (
      conversationFlow === "TALK_TO_SUPPORT_NAME" ||
      conversationFlow === "TALK_TO_SUPPORT_PHONE" ||
      conversationFlow === "TALK_TO_SUPPORT_ISSUE"
    ) {
      await handleSupportInput(
        trimmedInput,
        conversationFlow,
        messages,
        setMessages,
        setConversationFlow
      );
      return;
    }

    // Check if message triggers FIND_PRODUCT flow
    const findProductTriggers = [
      "what should i buy",
      "recommend product",
      "need guidance",
      "which bracelet",
      "find the right product",
      "what to buy",
      "product recommendation",
      "suggest product",
    ];
    const isFindProduct = findProductTriggers.some((trigger) =>
      trimmedInput.toLowerCase().includes(trigger)
    );

    if (isFindProduct) {
      handleFindProductFlow(setMessages, setConversationFlow, setIsLoading);
      return;
    }

    // Default: send to AI chat
    setIsLoading(true);
    try {
      const response = await chatAPI.sendMessage(trimmedInput);
      const botMessage = {
        id: Date.now() + 1,
        text: response.reply || response.message || "No response received",
        sender: "bot",
      };
      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      console.error("Error sending message:", err);
      setError(err.message || "Please try sending your message again.");
      setMessages((prev) => [
        ...prev,
        createBotMessage(
          `Error: ${err.message || "Please try sending your message again."}`
        ),
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const canChat =
    userStage === "complete" && !showIdentityForm && !showBirthForm;

  return (
    <div className="chat-container">
      <div className="chat-card">
        {/* Header with Gradient */}
        <div className="chat-header">
          <div className="header-overlay"></div>
          <div className="header-content">
            <div className="header-logo">
              <img
                src={logoImage}
                alt="Divine Hindu Logo"
                className="logo-image"
                onError={(e) => {
                  e.target.style.display = "none";
                }}
              />
            </div>
            <div>
              <h1 className="header-title">Divine Hindu Chat</h1>
              <p className="header-subtitle">Online</p>
            </div>
          </div>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {/* Messages Area */}
        <div className="messages-area">
          {messages.map((msg, index) => (
            <div
              key={msg.id}
              className={`message-wrapper ${
                msg.sender === "user" ? "message-user" : ""
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <div
                className={`message-avatar ${
                  msg.sender === "user" ? "avatar-user" : "avatar-bot"
                }`}
              >
                {msg.sender === "user" ? (
                  <User size={18} />
                ) : (
                  <SmartToyOutlinedIcon sx={{ fontSize: 18 }} />
                )}
              </div>
              <div
                className={`message-bubble ${
                  msg.sender === "user" ? "bubble-user" : "bubble-bot"
                }`}
              >
                {msg.sender === "bot" ? (
                  <div className="message-text-formatted">
                    {formatMessageText(msg.text).map((item, idx) => {
                      if (item.type === "heading") {
                        return (
                          <div
                            key={idx}
                            className="message-heading"
                            dangerouslySetInnerHTML={{ __html: item.content }}
                          />
                        );
                      } else if (item.type === "list") {
                        const listContent = item.content
                          .replace(/^[-•]\s/, "")
                          .replace(/^\d+\.\s/, "");
                        return (
                          <div
                            key={idx}
                            className="message-list-item"
                            dangerouslySetInnerHTML={{ __html: listContent }}
                          />
                        );
                      } else if (item.type === "paragraph") {
                        return (
                          <p
                            key={idx}
                            className="message-paragraph"
                            dangerouslySetInnerHTML={{ __html: item.content }}
                          />
                        );
                      }
                      return null;
                    })}
                  </div>
                ) : (
                  <p className="message-text">{msg.text}</p>
                )}
                {msg.quickReplies && msg.quickReplies.length > 0 && (
                  <div className="quick-replies">
                    {msg.quickReplies.map((reply, replyIdx) => (
                      <button
                        key={replyIdx}
                        className="quick-reply-button"
                        onClick={() =>
                          handleQuickReply(reply.text, reply.intent)
                        }
                        disabled={isLoading}
                      >
                        {reply.text}
                      </button>
                    ))}
                  </div>
                )}
                {msg.collections && msg.collections.length > 0 && (
                  <div className="collection-buttons">
                    {msg.collections.map((collection, colIdx) => (
                      <button
                        key={colIdx}
                        className="collection-link-button"
                        onClick={() => {
                          // Open collection page on Divine Hindu website
                          openCollectionPage(collection);
                        }}
                      >
                        🛍️ View {collection.name}
                      </button>
                    ))}
                  </div>
                )}
                <span
                  className={`message-time ${
                    msg.sender === "user" ? "time-user" : "time-bot"
                  }`}
                >
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          ))}

          {/* Show form cards in messages area as bot messages */}
          {showIdentityForm && (
            <div className="message-wrapper" style={{ animationDelay: "0s" }}>
              <div className="message-avatar avatar-bot">
                <SmartToyOutlinedIcon sx={{ fontSize: 18 }} />
              </div>
              <div className="message-bubble bubble-bot form-card-bubble">
                <IdentityFormCard
                  onSave={handleIdentitySave}
                  onCancel={handleIdentityCancel}
                  isLoading={savingForm}
                />
              </div>
            </div>
          )}

          {showBirthForm && (
            <div className="message-wrapper" style={{ animationDelay: "0s" }}>
              <div className="message-avatar avatar-bot">
                <SmartToyOutlinedIcon sx={{ fontSize: 18 }} />
              </div>
              <div className="message-bubble bubble-bot form-card-bubble">
                <BirthDetailsFormCard
                  onSave={handleBirthDetailsSave}
                  onCancel={handleBirthCancel}
                  isLoading={savingForm}
                />
              </div>
            </div>
          )}

          {messages.length === 0 && canChat && (
            <div className="welcome-message">
              <p>
                Namaste! 🙏 Welcome to Divine Hindu Chat. How can I assist you
                today?
              </p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area - Only show when forms are completed */}
        {canChat && (
          <div className="input-area">
            <div className="input-wrapper">
              <input
                type="text"
                className="message-input"
                placeholder="Type your question here..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              />
              <Button
                variant="contained"
                endIcon={!isLoading && <SendIcon />}
                onClick={sendMessage}
                disabled={!input.trim() || isLoading}
                className="send-button"
                sx={{
                  minWidth: "100px",
                  padding: "12px 24px",
                  borderRadius: "18px",
                  textTransform: "none",
                  fontSize: "14px",
                  fontWeight: 600,
                  background:
                    "linear-gradient(135deg, #f59b42 0%, #fbbf24 100%)",
                  boxShadow: "0 10px 15px -3px rgba(245, 155, 66, 0.3)",
                  transition: "all 0.2s ease",
                  "&:hover": {
                    background:
                      "linear-gradient(135deg, #e6892a 0%, #f59b42 100%)",
                    boxShadow: "0 20px 25px -5px rgba(245, 155, 66, 0.4)",
                    transform: "scale(1.05)",
                  },
                  "&:active": {
                    transform: "scale(0.98)",
                  },
                  "&:disabled": {
                    opacity: 0.5,
                    cursor: "not-allowed",
                    transform: "none",
                    background: "#d1d5db",
                    color: "#9ca3af",
                  },
                }}
              >
                {isLoading ? "..." : "Send"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
