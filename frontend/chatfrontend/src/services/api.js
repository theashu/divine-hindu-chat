const API_BASE_URL = "http://localhost:8000/api/chat";

// Helper function to make API calls
async function apiCall(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const config = {
    ...options,
    credentials: "include", // Include cookies for session auth
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);

    // Check if response is JSON
    const contentType = response.headers.get("content-type");
    let data;

    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      throw new Error(
        `Server returned non-JSON response: ${text.substring(0, 100)}`
      );
    }

    if (!response.ok) {
      const errorMsg =
        data.detail ||
        data.message ||
        data.error ||
        `HTTP ${response.status}: ${response.statusText}`;
      console.error("API Error Response:", {
        status: response.status,
        statusText: response.statusText,
        data: data,
      });
      throw new Error(errorMsg);
    }

    return data;
  } catch (error) {
    if (error.name === "TypeError" && error.message.includes("fetch")) {
      console.error("Network Error - Is the backend server running?", error);
      throw new Error(
        "Cannot connect to server. Make sure the backend is running on http://localhost:8000"
      );
    }
    console.error("API Error:", error);
    throw error;
  }
}

// Authentication APIs
export const authAPI = {
  login: async (username, password) => {
    return apiCall("/login/", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },

  register: async (username, password, email = "") => {
    return apiCall("/register/", {
      method: "POST",
      body: JSON.stringify({ username, password, email }),
    });
  },
};

// Chat APIs
export const chatAPI = {
  sendMessage: async (message) => {
    return apiCall("/chat/", {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  },

  getMessages: async () => {
    return apiCall("/messages/");
  },

  deleteMessages: async () => {
    return apiCall("/messages/clear/", {
      method: "DELETE",
    });
  },

  getRoom: async () => {
    return apiCall("/room/");
  },
};

export const userInfoAPI = {
  getDetails: async () => {
    return apiCall("/user-info/");
  },
  resetDetails: async () => {
    return apiCall("/user-info/", {
      method: "DELETE",
    });
  },
  saveIdentity: async ({ fullName, phoneNumber }) => {
    const payload = { stage: "identity" };
    if (fullName) {
      payload.full_name = fullName;
    }
    if (phoneNumber) {
      payload.phone_number = phoneNumber;
    }
    return apiCall("/user-info/", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  saveBirthDetails: async ({
    dateOfBirth,
    timeOfBirth,
    birthPlace,
    gender,
  }) => {
    return apiCall("/user-info/", {
      method: "POST",
      body: JSON.stringify({
        stage: "birth",
        date_of_birth: dateOfBirth,
        time_of_birth: timeOfBirth,
        birth_place: birthPlace,
        gender: gender,
      }),
    });
  },
};

export const rudrakshaGemstoneAPI = {
  getRecommendations: async (concern, rashi = null) => {
    return apiCall("/rudraksha-gemstone-recommendation/", {
      method: "POST",
      body: JSON.stringify({ concern, rashi }),
    });
  },
};

export const productGraphQLAPI = {
  getProducts: async ({
    handle,
    first = 100,
    country = "US",
    language = "EN",
    filters = null,
  }) => {
    const query = `
      query Collection(
        $handle: String!
        $country: CountryCode
        $language: LanguageCode
        $first: Int
        $filters: [ProductFilter!]
      ) @inContext(country: $country, language: $language) {
        collection(handle: $handle) {
          id
          handle
          title
          products(first: $first, filters: $filters) {
            nodes {
              id
              handle
              title
              availableForSale
              priceRange {
                minVariantPrice {
                  amount
                  currencyCode
                }
                maxVariantPrice {
                  amount
                  currencyCode
                }
              }
              featuredImage {
                url
                altText
              }
            }
          }
        }
      }
    `;

    return apiCall("/product-graphql/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query,
        variables: {
          handle,
          first,
          country,
          language,
          filters, 
        },
      }),
    });
  },
};


export const supportAPI = {
  submitSupportRequest: async (name , phoneNumber , issueSummary) => {
    return await apiCall("/support-request/" ,{
      method : "POST",
      body: JSON.stringify({
        name : name,
        phone_number: phoneNumber,
        issue_summary: issueSummary,
      }),
    });
  },
};