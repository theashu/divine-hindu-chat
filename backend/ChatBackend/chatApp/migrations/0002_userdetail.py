from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('chatApp', '0001_initial'),
    ]

    operations = [
        migrations.CreateModel(
            name='UserDetail',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('full_name', models.CharField(blank=True, max_length=255)),
                ('phone_number', models.CharField(blank=True, max_length=32)),
                ('date_of_birth', models.CharField(blank=True, max_length=64)),
                ('time_of_birth', models.CharField(blank=True, max_length=64)),
                ('birth_place', models.CharField(blank=True, max_length=255)),
                ('current_stage', models.CharField(choices=[('identity', 'Awaiting identity'), ('birth', 'Awaiting birth details'), ('complete', 'Complete')], default='identity', max_length=16)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('room', models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name='user_detail', to='chatApp.chatroom')),
            ],
        ),
    ]

