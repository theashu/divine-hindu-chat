const createBotMessage = (text, id, quickReplies = null) => ({
  id: id || Date.now() + Math.random(),
  text,
  sender: "bot",
  quickReplies: quickReplies || null,
});

export const handleConsultationFlow = (setMessages, setConversationFlow) => {
  const consultationOptions = [
    { text: "1-to-1 Astrologer Consultation (video call)", intent: "ASTROLOGER_CONSULTATION" },
    { text: "Gemstone Consultation", intent: "GEMSTONE_CONSULTATION" },
    { text: "Rudraksha Consultation", intent: "RUDRAKSHA_CONSULTATION" },
  ];
  setMessages((prev) => [
    ...prev,
    createBotMessage("Which consultation are you interested in?", null, consultationOptions),
  ]);
  setConversationFlow("CONSULTATION_BOOKING");
};

