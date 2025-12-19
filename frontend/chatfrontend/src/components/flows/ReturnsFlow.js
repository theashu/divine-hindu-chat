const createBotMessage = (text, id, quickReplies = null) => ({
  id: id || Date.now() + Math.random(),
  text,
  sender: "bot",
  quickReplies: quickReplies || null,
});

export const handleReturnsFlow = (setMessages, setConversationFlow) => {
  const returnOptions = [
    { text: "Return", intent: "RETURN" },
    { text: "Exchange", intent: "EXCHANGE" },
    { text: "Cancel order", intent: "CANCEL" },
  ];
  setMessages((prev) => [
    ...prev,
    createBotMessage("What do you need help with?", null, returnOptions),
  ]);
  setConversationFlow("RETURNS_EXCHANGE_CANCEL");
};

