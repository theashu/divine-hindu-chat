import { rudrakshaGemstoneAPI } from '../../services/api';

const createBotMessage = (text, id, quickReplies = null) => ({
  id: id || Date.now() + Math.random(),
  text,
  sender: "bot",
  quickReplies: quickReplies || null,
});

export const handleRudrakshGemstoneFlow = (setMessages, setConversationFlow, setIsLoading) => {
  setIsLoading(true);
  setConversationFlow("RUDRAKSH_GEMSTONE_CONCERN");
  
  const concernOptions = [
    { text: "Money & career", concern: "money_career" },
    { text: "Health & healing support", concern: "health" },
    { text: "Marriage / relationships", concern: "marriage_relationships" },
    { text: "Peace & stress", concern: "peace_stress" },
    { text: "Protection from negativity", concern: "protection" },
    { text: "Overall growth", concern: "overall_growth" },
  ];

  setMessages((prev) => [
    ...prev,
    createBotMessage("What do you want guidance for?", null, concernOptions),
  ]);
  
  setIsLoading(false);
};

export const handleConcernSelection = (concernText, setMessages, setConversationFlow, setIsLoading) => {
  setIsLoading(true);
  setConversationFlow("RUDRAKSH_GEMSTONE_RASHI");
  const concernMap = {
    "money & career": "money_career",
    "money and career": "money_career",
    "health & healing support": "health",
    "health and healing support": "health",
    "marriage / relationships": "marriage_relationships",
    "marriage and relationships": "marriage_relationships",
    "peace & stress": "peace_stress",
    "peace and stress": "peace_stress",
    "protection from negativity": "protection",
    "overall growth": "overall_growth",
  };

  const concern = concernMap[concernText.toLowerCase()] || "overall_growth";
  
  // Ask about Rashi
  const rashiOptions = [
    { text: "Yes, I know my Rashi", action: "yes_rashi" },
    { text: "No / I'm not sure", action: "no_rashi" },
  ];

  setMessages((prev) => [
    ...prev,
    createBotMessage("Do you know your Rashi / zodiac sign?", null, rashiOptions),
  ]);
  setConversationFlow(`RUDRAKSH_GEMSTONE_RASHI_${concern}`);
  setIsLoading(false);
};

export const handleRashiResponse = async (rashiResponse, concern, setMessages, setConversationFlow, setIsLoading) => {
  setIsLoading(true);
  setConversationFlow(null);
  
  let rashi = null;
  if (rashiResponse.toLowerCase().includes("yes") || rashiResponse.toLowerCase().includes("i know")) {
    setMessages((prev) => [
      ...prev,
      createBotMessage("Please share your Rashi / zodiac sign, or type 'skip' to continue without it."),
    ]);
    setConversationFlow(`RUDRAKSH_GEMSTONE_GET_RASHI_${concern}`);
    setIsLoading(false);
    return;
  }
  await getRudrakshaGemstoneRecommendations(concern, null, setMessages, setIsLoading);
};

export const handleRashiInput = async (rashiInput, concern, setMessages, setConversationFlow, setIsLoading) => {
  if (rashiInput.toLowerCase().trim() === "skip") {
    await getRudrakshaGemstoneRecommendations(concern, null, setMessages, setIsLoading);
    return;
  }
  await getRudrakshaGemstoneRecommendations(concern, rashiInput, setMessages, setIsLoading);
};

const getRudrakshaGemstoneRecommendations = async (concern, rashi, setMessages, setIsLoading) => {
  try {
    const response = await rudrakshaGemstoneAPI.getRecommendations(concern, rashi);
    const recommendations = response.recommendations || "Thank you for sharing. Based on your concern, I can help you find the right Rudraksha or gemstone products.";
    
    setMessages((prev) => [
      ...prev,
      createBotMessage(recommendations),
    ]);
  } catch (err) {
    console.error("Error getting Rudraksha/Gemstone recommendations:", err);
    setMessages((prev) => [
      ...prev,
      createBotMessage("I apologize, but I couldn't retrieve recommendations right now. Please try again or explore our collections directly."),
    ]);
  } finally {
    setIsLoading(false);
  }
};

