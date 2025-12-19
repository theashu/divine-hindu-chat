import { chatAPI } from '../../services/api';

const createBotMessage = (text, id, quickReplies = null) => ({
  id: id || Date.now() + Math.random(),
  text,
  sender: "bot",
  quickReplies: quickReplies || null,
});

export const handleOffersFlow = async (setMessages, setIsLoading, chatAPI) => {
  setIsLoading(true);
  try {
    const response = await chatAPI.sendMessage("What are the current offers and deals?");
    setMessages((prev) => [
      ...prev,
      createBotMessage(response.reply || response.message || "Let me show you the current offers."),
    ]);
  } catch (err) {
    setMessages((prev) => [
      ...prev,
      createBotMessage("I apologize, but I couldn't retrieve current offers. Please check our website or contact support."),
    ]);
  } finally {
    setIsLoading(false);
  }
};

