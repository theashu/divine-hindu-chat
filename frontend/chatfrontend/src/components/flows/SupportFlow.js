import { supportAPI } from "../../services/api";

const createBotMessage = (text, id, quickReplies = null) => ({
  id: id || Date.now() + Math.random(),
  text,
  sender: "bot",
  quickReplies: quickReplies || null,
});

export const handleSupportFlow = (setMessages, setConversationFlow) => {
  setMessages((prev) => [
    ...prev,
    createBotMessage(
      "I'll connect you to our support team.\n\nPlease share your name."
    ),
  ]);
  setConversationFlow("TALK_TO_SUPPORT_NAME");
};

export const handleSupportInput = async (
  userInput,
  conversationFlow,
  messages,
  setMessages,
  setConversationFlow
) => {
  const trimmedInput = userInput.trim();

  if (conversationFlow === "TALK_TO_SUPPORT_NAME") {
    // Capture name
    const name = trimmedInput;
    setMessages((prev) => [
      ...prev,
      createBotMessage("Thank you! Please share your phone number."),
    ]);
    setConversationFlow("TALK_TO_SUPPORT_PHONE");
    return;
  }

  if (conversationFlow === "TALK_TO_SUPPORT_PHONE") {
    // Capture phone number
    const phone = trimmedInput;
    setMessages((prev) => [
      ...prev,
      createBotMessage("Got it! Please provide a short summary of your issue."),
    ]);
    setConversationFlow("TALK_TO_SUPPORT_ISSUE");
    return;
  }

  if (conversationFlow === "TALK_TO_SUPPORT_ISSUE") {
    // Capture issue summary
    const issueSummary = trimmedInput;

    // Extract name and phone from previous messages in this flow
    const supportFlowStartIndex = messages.findIndex(
      (msg) =>
        msg.sender === "bot" &&
        msg.text.includes("connect you to our support team")
    );

    const userMessagesInFlow = messages
      .slice(supportFlowStartIndex + 1)
      .filter((msg) => msg.sender === "user");

    const name = userMessagesInFlow[0]?.text || "";
    const phone = userMessagesInFlow[1]?.text || "";

    // Show thank you message
    setMessages((prev) => [
      ...prev,
      createBotMessage(
        "Thank you. I've shared this with our team.\n\nYou'll hear back on WhatsApp/phone soon. 🙏"
      ),
    ]);

    try {
      await supportAPI.submitSupportRequest(name, phone, issueSummary);
      console.log("Support request submitted successfully");
    } catch (error) {
      console.log("error submitting support request: ", error);
    }
    // Reset conversation flow
    setConversationFlow(null);
    return;
  }
};
