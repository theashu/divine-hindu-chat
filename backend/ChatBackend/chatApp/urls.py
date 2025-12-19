from django.urls import path
from .views import (
    # RAGLoginAPIView,  # COMMENTED OUT
    # RegisterAPIView,  # COMMENTED OUT
    MyRoomView,
    MessageListCreateAPIView,
    RAGChatAPIView,
    DocumentListCreateAPIView,
    ClearMessagesAPIView,
    UserDetailAPIView,
    ProductRecommendationAPIView,
    RudrakshaGemstoneRecommendationAPIView,
    ProductGraphQLAPIView,
    SupportRequestAPIView,
)

urlpatterns = [
    # path("login/", RAGLoginAPIView.as_view(), name="rag-login"),  # COMMENTED OUT
    # path("register/", RegisterAPIView.as_view(), name="register"),  # COMMENTED OUT
    path("room/", MyRoomView.as_view(), name="my-room"),
    path("messages/", MessageListCreateAPIView.as_view(), name="messages"),
    path("messages/clear/", ClearMessagesAPIView.as_view(), name="clear-messages"),
    path("chat/", RAGChatAPIView.as_view(), name="rag-chat"),
    path("documents/", DocumentListCreateAPIView.as_view(), name="documents"),
    path("user-info/", UserDetailAPIView.as_view(), name="user-info"),
    path("product-recommendation/", ProductRecommendationAPIView.as_view(), name="product-recommendation"),
    path("rudraksha-gemstone-recommendation/", RudrakshaGemstoneRecommendationAPIView.as_view(), name="rudraksha-gemstone-recommendation"),
    path("product-graphql/", ProductGraphQLAPIView.as_view(), name="product-graphql"),
    path("support-request/", SupportRequestAPIView.as_view(), name="support-request"),
]
