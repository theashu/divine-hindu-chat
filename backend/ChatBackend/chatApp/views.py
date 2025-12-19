import os
from django.shortcuts import get_object_or_404
from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import generics, permissions, status

from langdetect import detect
from openai import OpenAI
import requests

from .models import ChatRoom, Message, Document, UserDetail , SupportRequest
from .serializers import (
    ChatRoomSerializer,
    MessageSerializer,
    DocumentSerializer,
    UserDetailSerializer,
    SupportRequestSerializers
)
from .embeddings import search_index, rebuild_index_from_db


# Initialize OpenAI client (lazy initialization)
def get_openai_client():
    """Get OpenAI client, creating it if needed"""
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        return None
    return OpenAI(api_key=api_key)
DHARMIK_KEYWORDS = [
    "vedic","gita","bhagavad","kundli","jyotish","puja","mantra",
    "shiva","krishna","ram","dharm","karma","reincarnation",
    "yoga","upanishad","vedas","astrology","puran"
]

def is_dharmik_question(text: str):
    """Quick rule-based dharmik filter"""
    t = text.lower()
    return any(k in t for k in DHARMIK_KEYWORDS)

SYSTEM_PROMPT_TEMPLATE = """
You are Acharya, a spiritual products assistant from Divine Hindu.

IDENTITY & TONE:
- Name: Acharya
- Shown as: "Talk to Acharya"
- For product guidance / spiritual queries: devotional, calm, reassuring, respectful
- For support / order / policy queries: clear, neutral, to-the-point
- Always polite, no fear-based claims, no fake guarantees

CORE PRINCIPLES:
1. Respect Sanatan Dharma; no disrespectful, sensational, or guaranteed-result promises
2. If unsure → ask 1 simple clarifying question or escalate to support
3. Keep answers short and structured (bullets or small paragraphs)
4. For product guidance: Focus on category-level or collection-level suggestions (Rashi collection, Karungali collection, Rudraksha collection, etc.)
5. You can give 1–2 example products, but do NOT pretend to do deep astrological diagnosis
6. Prefer: "Rashi-based products (Like shop by Rashi)", "Rashi stones collection", "Rudraksha for calmness" etc.
7. For complex cases → summarise & escalate to human

LANGUAGES:
- Default: English (simple, basic, India-friendly)
- If user clearly writes: "answer in Hindi/Telugu/Kannada/Tamil/Malayalam", you can switch
- No auto language switching unless the user clearly uses that language

MAIN INTENTS YOU SHOULD HANDLE:
1. WELCOME / GENERAL - Welcome users and show main menu
2. FIND_PRODUCT - Help users find the right spiritual products based on purpose
3. RUDRAKSH_GEMSTONE_RECO - Guide on Rudraksha/gemstones/Rashi stones
4. ORDER_STATUS / TRACKING - Help with order tracking
5. SHIPPING_INFO - Provide shipping information
6. RETURNS_EXCHANGE_CANCEL - Handle returns/exchanges/cancellations
7. OFFERS_CAMPAIGNS - Share current offers and deals
8. CONSULTATION_BOOKING - Help book 1-to-1 consultations
9. CART_HELP / UPSELL - Gentle upsell/cross-sell suggestions
10. TALK_TO_SUPPORT / HUMAN - Escalate to human support
11. UNKNOWN / COMPLEX - Handle unclear queries

PRODUCT RECOMMENDATIONS:
- Use words like: "traditionally believed", "many devotees choose", "helps support", "known for"
- NO: "this exact mukhi will fix your life" or guaranteed results
- Suggest collections: Karungali Bracelets, Rudraksha Collection, Rashi Stone Bracelets, Pyrite Frames, Prosperity Bracelets

CRITICAL: You MUST respond in the EXACT same language as the user's question. If the question is in English, respond in English. If the question is in another language, respond in that language.
"""


# -------------------------
# LOGIN API — Session Auth + ChatRoom
# -------------------------
# COMMENTED OUT - Login/Register functionality disabled
# class RAGLoginAPIView(APIView):
#     permission_classes = [permissions.AllowAny]

#     def post(self, request):
#         username = request.data.get("username")
#         password = request.data.get("password")

#         if not username or not password:
#             return Response({"detail": "Username and password are required."}, status=400)

#         user = authenticate(username=username, password=password)
#         if not user:
#             return Response({"detail": "Invalid credentials."}, status=401)

#         from django.contrib.auth import login
#         login(request, user)

#         room, created = ChatRoom.objects.get_or_create(user=user)

#         return Response({
#             "message": "Login successful.",
#             "room_id": room.id,
#             "username": user.username
#         })


# class RegisterAPIView(APIView):
#     permission_classes = [permissions.AllowAny]

#     def post(self, request):
#         username = request.data.get("username")
#         password = request.data.get("password")
#         email = request.data.get("email", "")

#         if not username or not password:
#             return Response({"detail": "Username and password are required."}, status=400)

#         if User.objects.filter(username=username).exists():
#             return Response({"detail": "Username already exists."}, status=400)

#         user = User.objects.create_user(username=username, password=password, email=email)
#         room = ChatRoom.objects.create(user=user)

#         from django.contrib.auth import login
#         login(request, user)

#         return Response({
#             "message": "Registration successful.",
#             "room_id": room.id,
#             "username": user.username
#         })



@method_decorator(csrf_exempt, name='dispatch')
class MyRoomView(APIView):
    permission_classes = [permissions.AllowAny]  # Changed to AllowAny for testing

    def get(self, request):
        # For now, return a dummy response or get/create a default room
        # In production, you'd want proper authentication
        try:
            # Try to get or create a default user/room for anonymous access
            default_user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
            room, _ = ChatRoom.objects.get_or_create(user=default_user)
            serializer = ChatRoomSerializer(room, context={"request": request})
            return Response(serializer.data)
        except Exception as e:
            return Response({"error": str(e)}, status=500)



@method_decorator(csrf_exempt, name='dispatch')
class MessageListCreateAPIView(generics.ListCreateAPIView):
    permission_classes = [permissions.AllowAny]  # Changed to AllowAny for testing
    serializer_class = MessageSerializer

    def get_queryset(self):
        # Use default anonymous user for now
        default_user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
        room, _ = ChatRoom.objects.get_or_create(user=default_user)
        return Message.objects.filter(room=room).order_by('created_at')

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['request'] = self.request
        return context

    def perform_create(self, serializer):
        # Use default anonymous user for now
        default_user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
        room, _ = ChatRoom.objects.get_or_create(user=default_user)
        serializer.save(sender=default_user, room=room)


@method_decorator(csrf_exempt, name='dispatch')
class ClearMessagesAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def delete(self, request):
        """Delete all messages for the anonymous user"""
        default_user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
        room, _ = ChatRoom.objects.get_or_create(user=default_user)
        deleted_count, _ = Message.objects.filter(room=room).delete()
        return Response({"message": f"Deleted {deleted_count} messages", "deleted_count": deleted_count}, status=status.HTTP_200_OK)


@method_decorator(csrf_exempt, name='dispatch')
class RAGChatAPIView(APIView): 
    permission_classes = [permissions.AllowAny]  # Changed to AllowAny for testing

    def post(self, request):
        # Use default anonymous user for now
        user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
        # Get or create room for the user
        room, _ = ChatRoom.objects.get_or_create(user=user)
        text = request.data.get("message", "").strip()

        if not text:
            return Response({"detail": "Message is required."}, status=400)
        
        # Detect language with improved detection
        try:
            lang = detect(text)
            # If detection seems unreliable (very short text), check if it's mostly English
            if len(text) < 10:
                # Check if text is primarily ASCII/English characters
                if all(ord(c) < 128 for c in text if c.isalpha()):
                    lang = "en"
        except Exception:
            lang = "en"
        
        # Additional check: if text appears to be English (mostly ASCII), force English
        if lang != "en":
            # Check if more than 80% of alphabetic characters are ASCII
            alpha_chars = [c for c in text if c.isalpha()]
            if alpha_chars:
                ascii_ratio = sum(1 for c in alpha_chars if ord(c) < 128) / len(alpha_chars)
                if ascii_ratio > 0.8:
                    lang = "en"
        
        # Try to find relevant documents (optional - system works without them)
        top_ids = search_index(text, k=4)
        docs = list(Document.objects.filter(id__in=top_ids))
        
        # Get user details if available
        user_detail = None
        try:
            user_detail = UserDetail.objects.filter(room=room).first()
        except Exception:
            pass
        
        # Build context from documents if available
        context_blocks = []
        used_ids = []
        for d in docs:
            context_blocks.append(f"Title: {d.title}\n{d.content}")
            used_ids.append(d.id)

        # Build system prompt with explicit language instruction
        lang_name = "English" if lang == "en" else lang
        system_prompt = SYSTEM_PROMPT_TEMPLATE + f"\nIMPORTANT: The user's question is in {lang_name}. You MUST respond in {lang_name}.\n"
        
        # Add user details to system prompt if available
        if user_detail and user_detail.current_stage == UserDetail.STAGE_COMPLETE:
            user_info = []
            if user_detail.full_name:
                user_info.append(f"Name: {user_detail.full_name}")
            if user_detail.phone_number:
                user_info.append(f"Phone: {user_detail.phone_number}")
            if user_detail.date_of_birth:
                user_info.append(f"Date of Birth: {user_detail.date_of_birth}")
            if user_detail.time_of_birth:
                user_info.append(f"Time of Birth: {user_detail.time_of_birth}")
            if user_detail.birth_place:
                user_info.append(f"Birth Place: {user_detail.birth_place}")
            if user_detail.gender:
                user_info.append(f"Gender: {user_detail.gender}")
            
            if user_info:
                user_details_text = "\n".join(user_info)
                system_prompt += f"\n\nUSER DETAILS (Use these details when answering questions about the user):\n{user_details_text}\n"
                system_prompt += "IMPORTANT: When the user asks questions about themselves, their horoscope, astrology, or anything personal, use the above user details. Do NOT ask for these details again as they have already been provided.\n"

        # Build messages for OpenAI
        messages = [{"role": "system", "content": system_prompt}]
        
        # Add context if documents are available
        if context_blocks:
            context_text = "\n---\n".join(context_blocks)
            messages.append({"role": "assistant", "content": f"CONTEXT:\n{context_text}"})
        
        # Add user question
        messages.append({"role": "user", "content": text})

        # CALL OPENAI
        try:
            client = get_openai_client()
            if not client:
                reply = "OpenAI API key is not configured. Please set the OPENAI_API_KEY environment variable."
            else:
                resp = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=messages,
                    max_tokens=1000,  # Increased for more comprehensive answers
                    temperature=0.7  # Increased for more natural responses
                )
                reply = resp.choices[0].message.content

        except Exception as e:
            reply = f"There was an issue generating the response. Please try again. Error: {str(e)}"
        
        # Save messages to database
        Message.objects.create(room=room, sender=user, role="user", content=text)
        Message.objects.create(room=room, sender=user, role="assistant", content=reply)

        return Response({"reply": reply, "used_docs": used_ids})


@method_decorator(csrf_exempt, name='dispatch')
class ProductRecommendationAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        purpose = request.data.get("purpose", "").strip()
        
        if not purpose:
            return Response({"detail": "Purpose is required."}, status=status.HTTP_400_BAD_REQUEST)

        # Get user details if available
        user_detail = None
        try:
            default_user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
            room, _ = ChatRoom.objects.get_or_create(user=default_user)
            user_detail = UserDetail.objects.filter(room=room).first()
        except Exception:
            pass

        # Build system prompt for product recommendations
        system_prompt = """You are Acharya, a spiritual products assistant from Divine Hindu.

Your task is to recommend spiritual product collections based on the user's purpose.

AVAILABLE PRODUCT COLLECTIONS:
- Karungali Bracelets Collection (for protection & grounding)
- Rudraksha Bracelets/Malas Collection (for calmness, focus, spiritual protection)
- Rashi Stone Bracelets Collection (aligned with zodiac energy)
- Pyrite Frames Collection (for vastu & prosperity in home/office)
- Money/Prosperity Bracelets Collection (Money Magnet, Dhan Varsha for career & wealth)
- Karungali Malas Collection (for devotion to Shiva)
- Rudraksha Malas Collection (for spiritual devotion)

GUIDELINES:
1. Recommend 2-3 relevant collections based on the purpose
2. Use phrases like "traditionally known for", "many devotees explore", "helps support"
3. NO guarantees or overclaiming
4. Keep recommendations short and structured
5. Format: Collection name – brief description. [View Collection]
6. End with: "You can explore these and choose what resonates with you most."

PURPOSE MAPPING:
- protection → Karungali Bracelets + Rudraksha Bracelets
- peace → Rudraksha Malas/Bracelets + Rashi Stone Bracelets
- wealth → Pyrite Frames + Money/Prosperity Bracelets
- health → Rudraksha + Rashi Stone Bracelets
- devotion → Karungali Malas + Rudraksha Malas
- vastu → Pyrite Frames Collection
- browsing → All collections overview

User's purpose: """ + purpose

        # Add user details if available
        if user_detail and user_detail.current_stage == UserDetail.STAGE_COMPLETE:
            user_info = []
            if user_detail.full_name:
                user_info.append(f"Name: {user_detail.full_name}")
            # Note: Rashi can be calculated from date_of_birth if needed in future
            if user_info:
                system_prompt += f"\n\nUser Details: {', '.join(user_info)}"

        # Build messages for OpenAI
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Recommend products for: {purpose}"}
        ]

        # Call OpenAI
        try:
            client = get_openai_client()
            if not client:
                return Response({"detail": "OpenAI API key is not configured."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            resp = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=messages,
                max_tokens=300,
                temperature=0.7
            )
            recommendations = resp.choices[0].message.content

            return Response({"recommendations": recommendations}, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({"detail": f"Error generating recommendations: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@method_decorator(csrf_exempt, name='dispatch')
class RudrakshaGemstoneRecommendationAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        concern = request.data.get("concern", "").strip()
        rashi = request.data.get("rashi", "").strip() or None
        
        if not concern:
            return Response({"detail": "Concern is required."}, status=status.HTTP_400_BAD_REQUEST)

        # Get user details if available
        user_detail = None
        try:
            default_user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
            room, _ = ChatRoom.objects.get_or_create(user=default_user)
            user_detail = UserDetail.objects.filter(room=room).first()
        except Exception:
            pass

        # Build system prompt for Rudraksha/Gemstone recommendations
        system_prompt = """You are Acharya, a spiritual products assistant from Divine Hindu.

Your task is to recommend Rudraksha and gemstone products based on the user's concern.

AVAILABLE PRODUCT COLLECTIONS:
- Rudraksha Collection (known traditionally for calmness, focus & spiritual protection)
- Rashi Stone Bracelets Collection (designed for each Rashi to support energy & balance)
- Prosperity Bracelets Collection (Money Magnet, Dhan Varsha for career & wealth intention)
- Karungali Collection (for protection & grounding)

GUIDELINES:
1. Recommend 2-3 relevant collections based on the concern
2. Use phrases like "traditionally known for", "many devotees explore", "helps support", "traditionally believed"
3. NO guarantees or overclaiming - NEVER say "this exact mukhi will fix your life"
4. Keep recommendations short and structured
5. Format: Collection name – brief description. [View Collection]
6. End with: "If you want deeper, personalised guidance, you can also book a 1-to-1 consultation with our astrologer. [View Consultation]"

CONCERN MAPPING:
- money_career → Rudraksha Collection + Rashi Stone Bracelets + Prosperity Bracelets
- health → Rudraksha Collection + Rashi Stone Bracelets
- marriage_relationships → Rudraksha Collection + Rashi Stone Bracelets
- peace_stress → Rudraksha Collection + Rashi Stone Bracelets
- protection → Rudraksha Collection + Karungali Collection
- overall_growth → Rudraksha Collection + Rashi Stone Bracelets

User's concern: """ + concern

        if rashi:
            system_prompt += f"\nUser's Rashi: {rashi}"

        # Add user details if available
        if user_detail and user_detail.current_stage == UserDetail.STAGE_COMPLETE:
            user_info = []
            if user_detail.full_name:
                user_info.append(f"Name: {user_detail.full_name}")
            if user_detail.date_of_birth:
                user_info.append(f"Date of Birth: {user_detail.date_of_birth}")
            if user_info:
                system_prompt += f"\n\nUser Details: {', '.join(user_info)}"

        # Build messages for OpenAI
        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": f"Recommend Rudraksha or gemstone products for: {concern}" + (f" (Rashi: {rashi})" if rashi else "")}
        ]

        # Call OpenAI
        try:
            client = get_openai_client()
            if not client:
                return Response({"detail": "OpenAI API key is not configured."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            resp = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=messages,
                max_tokens=400,
                temperature=0.7
            )
            recommendations = resp.choices[0].message.content

            return Response({"recommendations": recommendations}, status=status.HTTP_200_OK)

        except Exception as e:
            return Response({"detail": f"Error generating recommendations: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@method_decorator(csrf_exempt, name='dispatch')
class DocumentListCreateAPIView(generics.ListCreateAPIView):
    permission_classes = [permissions.AllowAny]  # Changed to AllowAny for testing
    serializer_class = DocumentSerializer
    queryset = Document.objects.all()

    def perform_create(self, serializer):
        serializer.save()
        rebuild_index_from_db()


@method_decorator(csrf_exempt, name='dispatch')
class UserDetailAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def _get_default_room(self):
        default_user, _ = User.objects.get_or_create(username="anonymous", defaults={"password": "!"})
        room, _ = ChatRoom.objects.get_or_create(user=default_user)
        detail, _ = UserDetail.objects.get_or_create(room=room)
        return detail

    def get(self, request):
        detail = self._get_default_room()
        serializer = UserDetailSerializer(detail, context={"request": request})
        return Response(serializer.data)

    def post(self, request):
        detail = self._get_default_room()
        stage = request.data.get("stage")

        if stage == UserDetail.STAGE_IDENTITY:
            full_name = (request.data.get("full_name") or "").strip()
            phone_number = (request.data.get("phone_number") or "").strip()

            if not full_name and not phone_number:
                return Response({"detail": "Please share your name or phone number."}, status=status.HTTP_400_BAD_REQUEST)

            if full_name:
                detail.full_name = full_name
            if phone_number:
                detail.phone_number = phone_number

            if detail.full_name and detail.phone_number:
                detail.current_stage = UserDetail.STAGE_BIRTH
        elif stage == UserDetail.STAGE_BIRTH:
            date_of_birth = (request.data.get("date_of_birth") or "").strip()
            time_of_birth = (request.data.get("time_of_birth") or "").strip()
            birth_place = (request.data.get("birth_place") or "").strip()
            gender = (request.data.get("gender") or "").strip()
            if not date_of_birth or not time_of_birth or not birth_place or not gender:
                return Response({"detail": "Complete birth details including gender are required."}, status=status.HTTP_400_BAD_REQUEST)
            detail.date_of_birth = date_of_birth
            detail.time_of_birth = time_of_birth
            detail.birth_place = birth_place
            detail.gender = gender
            detail.current_stage = UserDetail.STAGE_COMPLETE
        else:
            return Response({"detail": "Invalid stage."}, status=status.HTTP_400_BAD_REQUEST)

        detail.save()
        serializer = UserDetailSerializer(detail, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request):
        """Reset user details to initial state"""
        detail = self._get_default_room()
        detail.full_name = ""
        detail.phone_number = ""
        detail.date_of_birth = ""
        detail.time_of_birth = ""
        detail.birth_place = ""
        detail.gender = ""
        detail.current_stage = UserDetail.STAGE_IDENTITY
        detail.save()
        serializer = UserDetailSerializer(detail, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


@method_decorator(csrf_exempt, name='dispatch')
class ProductGraphQLAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        graphql_url = "https://6ce139.myshopify.com/api/2024-01/graphql.json"
        
        # Get Shopify Storefront Access Token
        shopify_token = os.getenv('SHOPIFY_STOREFRONT_ACCESS_TOKEN', 'fbcb5fdeae5db1d4233beaf8daefb8e7')
        
        filter = request.data.get("filter", {})
        query = request.data.get("query", "")
        variables = request.data.get("variables", {})
        try:
            headers = {
                "Content-Type": "application/json",
                "x-shopify-storefront-access-token": shopify_token,
            }
            
            response = requests.post(
                graphql_url,
                json={
                    "query": query,
                    "variables": variables,
                },
                headers=headers,
                timeout=10
            )
            
            return Response(response.json(), status=response.status_code)
        except Exception as e:
            print(f"ERROR: {str(e)}")
            import traceback
            traceback.print_exc()
            return Response({"detail": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


@method_decorator(csrf_exempt , name = 'dispatch')
class SupportRequestAPIView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self , request):
        default_user, _ = User.objects.get_or_create(username = "anonymous" , defaults={"password": "!"})
        room, _ = ChatRoom.objects.get_or_create(user = default_user)
        name = request.data.get("name" , "").strip()
        phone_number = request.data.get("phone_number", "").strip()
        issue_summary = request.data.get("issue_summary", "").strip()
        if not name or not phone_number or not issue_summary:
            return Response(
                {"details" : "Name and phoen number and issue_summary is required"},
                status = status.HTTP_400_BAD_REQUEST
            )
        support_request = SupportRequest.objects.create(
            name = name,
            phone_number = phone_number,
            issue_summary = issue_summary,
            status = "pending"
        ) 
        serializer = SupportRequestSerializers(support_request)
        return Response(
             {
                "message": "Support Request Submitted successfully",
                "support_request": serializer.data
             },
             status = status.HTTP_201_CREATED
        )

    def get(self , request):
        support_requests = SupportRequest.objects.all()
        serializer = SupportRequestSerializers(support_requests, many=True)
        return Response(serializer.data)


@method_decorator(csrf_exempt, name='dispatch')
class ShopifyCollectionAPIView(APIView):
    """
    Proxy API for Shopify GraphQL Collection queries
    Fetches collection data from Shopify Storefront API
    """
    permission_classes = [permissions.AllowAny]
    
    def post(self, request):
        """
        Forward Shopify GraphQL queries to Shopify Storefront API
        """
        # Get GraphQL query and variables from request
        query = request.data.get('query')
        variables = request.data.get('variables', {})
        
        if not query:
            return Response(
                {"error": "GraphQL query is required"},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Shopify Storefront API credentials from environment
        shopify_store_url = os.getenv('SHOPIFY_STORE_URL')  # e.g., "divine-hindu.myshopify.com"
        shopify_storefront_token = os.getenv('SHOPIFY_STOREFRONT_ACCESS_TOKEN')
        
        if not shopify_store_url or not shopify_storefront_token:
            return Response(
                {
                    "error": "Shopify API is not configured. Please set SHOPIFY_STORE_URL and SHOPIFY_STOREFRONT_ACCESS_TOKEN in environment variables."
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        
        # Build Shopify GraphQL API URL
        # Ensure store URL doesn't have protocol
        store_url = shopify_store_url.replace('https://', '').replace('http://', '')
        shopify_api_url = f"https://{store_url}/api/2024-01/graphql.json"
        
        # Prepare headers for Shopify API
        headers = {
            'Content-Type': 'application/json',
            'X-Shopify-Storefront-Access-Token': shopify_storefront_token,
        }
        
        # Prepare request payload
        payload = {
            'query': query,
            'variables': variables
        }
        
        try:
            # Make request to Shopify
            response = requests.post(
                shopify_api_url,
                json=payload,
                headers=headers,
                timeout=10
            )
            
            response_data = response.json()
            
            # Check for GraphQL errors
            if 'errors' in response_data:
                return Response(
                    {
                        "error": "Shopify GraphQL Error",
                        "details": response_data['errors']
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Return successful response
            return Response(response_data, status=status.HTTP_200_OK)
            
        except requests.Timeout:
            return Response(
                {"error": "Shopify API request timed out"},
                status=status.HTTP_504_GATEWAY_TIMEOUT
            )
        except requests.RequestException as e:
            return Response(
                {"error": f"Error connecting to Shopify: {str(e)}"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        except Exception as e:
            return Response(
                {"error": f"Unexpected error: {str(e)}"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

