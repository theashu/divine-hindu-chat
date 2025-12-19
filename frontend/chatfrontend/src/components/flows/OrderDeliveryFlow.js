const createBotMessage = (text, id, quickReplies = null) => ({
  id: id || Date.now() + Math.random(),
  text,
  sender: "bot",
  quickReplies: quickReplies || null,
});

export const handleOrderStatusFlow = (setMessages, setConversationFlow) => {
  setMessages((prev) => [
    ...prev,
    createBotMessage("I'll help you track your order. Please share your order ID or the phone number used when placing the order."),
  ]);
  setConversationFlow("ORDER_STATUS");
};

export const handleShippingInfoFlow = async (setMessages, chatAPI, setIsLoading) => {
  setIsLoading(true);
  try {
    const response = await chatAPI.sendMessage("What is the shipping information?");
    setMessages((prev) => [
      ...prev,
      createBotMessage(response.reply || response.message || "Let me provide you with shipping information."),
    ]);
  } catch (err) {
    setMessages((prev) => [
      ...prev,
      createBotMessage("I apologize, but I couldn't retrieve shipping information. Please contact our support team for assistance."),
    ]);
  } finally {
    setIsLoading(false);
  }
};

