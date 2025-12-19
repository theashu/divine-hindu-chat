from rest_framework import serializers
from django.contrib.auth.models import User
from .models import ChatRoom, Message, Document, UserDetail , SupportRequest
 

class MessageSerializer(serializers.ModelSerializer):
    sender_username = serializers.CharField(source="sender.username", read_only=True)

    class Meta:
        model = Message
        fields = (
            "id",
            "room",
            "sender",
            "sender_username",
            "role",
            "content",
            "created_at",
            "metadata",
        )
        read_only_fields = ("sender", "created_at", "room")


class ChatRoomSerializer(serializers.ModelSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta:
        model = ChatRoom
        fields = ("id", "user", "name", "created_at", "messages")
        read_only_fields = ("user", "created_at", "messages")


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ("id", "title", "content", "attachment_url", "created_at")


class UserDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserDetail
        fields = (
            "id",
            "room",
            "full_name",
            "phone_number",
            "date_of_birth",
            "time_of_birth",
            "birth_place",
            "gender",
            "current_stage",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("room", "created_at", "updated_at")


class SupportRequestSerializers(serializers.ModelSerializer):
    class Meta:
        model = SupportRequest
        fields = (
            "id",
            "name",
            "phone_number",
            "issue_summary",
            "status",
            "created_at",
            "updated_at"
        )
        read_only_fileds = ("created_at" , "updated_at")


