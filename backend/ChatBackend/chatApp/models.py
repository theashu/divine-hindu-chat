from django.db import models
from django.contrib.auth.models import User


class ChatRoom(models.Model):
    user = models.OneToOneField(User, related_name="chat_room", on_delete=models.CASCADE)
    name = models.CharField(max_length=150, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.name:
            self.name = f"{self.user.username}'s room"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"Room({self.user.username})"


class Message(models.Model):
    ROLE_CHOICES = (
        ("user", "user"),
        ("assistant", "assistant"),
        ("system", "system"),
    )

    room = models.ForeignKey(ChatRoom, related_name="messages", on_delete=models.CASCADE)
    sender = models.ForeignKey(User, related_name="messages", on_delete=models.CASCADE)
    role = models.CharField(max_length=16, choices=ROLE_CHOICES, default="user")
    content = models.TextField(blank=True)
    attachment = models.FileField(upload_to="message_attachments/", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    metadata = models.JSONField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.room.user.username} - {self.role}: {self.content[:30]}"


class Document(models.Model):
    title = models.CharField(max_length=255)
    content = models.TextField()
    attachment_url = models.CharField(max_length=1024, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class UserDetail(models.Model):
    STAGE_IDENTITY = "identity"
    STAGE_BIRTH = "birth"
    STAGE_COMPLETE = "complete"

    STAGE_CHOICES = (
        (STAGE_IDENTITY, "Awaiting identity"),
        (STAGE_BIRTH, "Awaiting birth details"),
        (STAGE_COMPLETE, "Complete"),
    )

    GENDER_CHOICES = (
        ("male", "Male"),
        ("female", "Female"),
    )

    room = models.OneToOneField(ChatRoom, related_name="user_detail", on_delete=models.CASCADE)
    full_name = models.CharField(max_length=255, blank=True)
    phone_number = models.CharField(max_length=32, blank=True)
    date_of_birth = models.CharField(max_length=64, blank=True)
    time_of_birth = models.CharField(max_length=64, blank=True)
    birth_place = models.CharField(max_length=255, blank=True)
    gender = models.CharField(max_length=16, choices=GENDER_CHOICES, blank=True)
    current_stage = models.CharField(max_length=16, choices=STAGE_CHOICES, default=STAGE_IDENTITY)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"UserDetail({self.room.user.username})"



class SupportRequest(models.Model):
    STATUS_CHOICES = (
        ("pending" , "Pending"),("contected" , "Contected"),("resolved" , "Resolved")
    )
    name = models.CharField(max_length = 255)
    phone_number = models.CharField(max_length = 32)
    issue_summary = models.TextField()
    status = models.CharField(max_length = 16 , choices = STATUS_CHOICES , default = "pending")
    created_at = models.DateTimeField(auto_now_add = True)
    updated_at = models.DateTimeField(auto_now = True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Support request from {self.name} - {self.status}"

