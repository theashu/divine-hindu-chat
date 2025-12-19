import { productGraphQLAPI } from "../../services/api";
import { createBotMessage } from "../ChatUI";

export const handleFindProductFlow = async (
  setMessages,
  setConversationFlow,
  setIsLoading
) => {
  setIsLoading(true);

  try {
    const filters = {
      category: "spiritual",
    };

    const productsResponse = await productGraphQLAPI.getProducts(filters);

    // Process products and show purpose selection
    setConversationFlow("FIND_PRODUCT_PURPOSE");

    const purposeOptions = [
      { text: "Protection from negativity", purpose: "protection" },
      { text: "Peace & stress relief", purpose: "peace" },
      { text: "Wealth & prosperity", purpose: "wealth" },
      { text: "Health & healing support", purpose: "health" },
      { text: "Devotion (Shiva / Vishnu / Lakshmi)", purpose: "devotion" },
      { text: "Vastu for home/office", purpose: "vastu" },
      { text: "Just browsing", purpose: "browsing" },
    ];

    setMessages((prev) => [
      ...prev,
      createBotMessage(
        "What are you mainly looking for today?",
        null,
        purposeOptions
      ),
    ]);
  } catch (err) {
    console.error("Error fetching products:", err);
    setConversationFlow("FIND_PRODUCT_PURPOSE");
  } finally {
    setIsLoading(false);
  }
};

// Update handlePurposeSelection to filter products
export const handlePurposeSelection = async (
  purposeText,
  setMessages,
  setConversationFlow,
  setIsLoading
) => {
  setIsLoading(true);
  setConversationFlow(null);

  const purposeMap = {
    "protection from negativity": "protection",
    "peace & stress relief": "peace",
    "wealth & prosperity": "wealth",
    "health & healing support": "health",
    "devotion (shiva / vishnu / lakshmi)": "devotion",
    "vastu for home/office": "vastu",
    "just browsing": "browsing",
  };

  const purpose = purposeMap[purposeText.toLowerCase()] || "browsing";

  try {
    // Map purpose to filter type
    const filterMap = {
      protection: { category: "karungali", collection: "protection" },
      peace: { category: "rudraksha", collection: "peace" },
      wealth: { category: "pyrite", collection: "wealth" },
    };

    const filters = filterMap[purpose] || {};

    // Call GraphQL API with filters
    const productsResponse = await productGraphQLAPI.getProducts(filters);

    // Extract products from GraphQL response
    const products =
      productsResponse?.data?.products?.edges?.map((edge) => edge.node) || [];

    // Format products with collection data
    const formattedData = formatProducts(products);

    // Create message with collection data
    const messageWithCollections = {
      ...createBotMessage(formattedData.message),
      collections: formattedData.collections,
    };

    setMessages((prev) => [...prev, messageWithCollections]);
  } catch (err) {
    console.error("Error fetching products:", err);
    setMessages((prev) => [
      ...prev,
      createBotMessage(
        "Sorry, I couldn't fetch the products. Please try again."
      ),
    ]);
  } finally {
    setIsLoading(false);
  }
};

// Helper function to format products with collection data
const formatProducts = (products) => {
  if (!products || products.length === 0) {
    return {
      message:
        "I couldn't find any products matching your criteria. Would you like to try a different search?",
      collections: [],
    };
  }

  // Define variables
  const totalProducts = products.length;
  const totalCollections = 0; // Will be calculated if you add collection grouping

  let message = `I found ${totalProducts} product${
    totalProducts !== 1 ? "s" : ""
  } that match your needs!\n\n`;

  return {
    message: message,
    collections: [],
  };
};
